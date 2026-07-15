

// Simple text normalization helper for fallback matcher
const tokenize = (text) => {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 2);
};

// Fallback matching algorithm (Jaccard Similarity + category + location weights)
const calculateLocalSimilarity = (itemA, itemB) => {
  // 1. Category check
  let categoryScore = 0;
  if (itemA.category.toLowerCase() === itemB.category.toLowerCase()) {
    categoryScore = 40; // High weight for same category
  }

  // 2. Token overlap on Title & Description
  const tokensA = new Set([...tokenize(itemA.title), ...tokenize(itemA.description)]);
  const tokensB = new Set([...tokenize(itemB.title), ...tokenize(itemB.description)]);
  
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  
  const intersection = new Set([...tokensA].filter(x => tokensB.has(x)));
  const union = new Set([...tokensA, ...tokensB]);
  const textScore = (intersection.size / union.size) * 45; // Max 45 points

  // 3. Location matching
  let locationScore = 0;
  const locA = itemA.location.toLowerCase();
  const locB = itemB.location.toLowerCase();
  if (locA === locB) {
    locationScore = 15;
  } else if (locA.includes(locB) || locB.includes(locA)) {
    locationScore = 10;
  }

  const finalScore = Math.min(100, Math.round(categoryScore + textScore + locationScore));
  
  // Build reasoning text
  let reason = '';
  if (finalScore > 60) {
    reason = `Matches category '${itemA.category}' with high text similarity (${intersection.size} matching terms: ${Array.from(intersection).join(', ')}).`;
  } else if (finalScore > 30) {
    reason = `Partial match in category '${itemA.category}' with moderate text overlap.`;
  } else {
    reason = `Low overlap. Unlikely match.`;
  }

  return {
    itemId: itemB._id,
    score: finalScore,
    reason,
  };
};

/**
 * Perform semantic matching between a source item and a list of candidates
 * @param {Object} sourceItem The newly created or updated item
 * @param {Array} candidates Candidates of the opposite type (lost vs found)
 * @returns {Promise<Array>} Array of matches { itemId, score, reason }
 */
export const runAiMatching = async (sourceItem, candidates) => {
  if (!candidates || candidates.length === 0) {
    return [];
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('No GEMINI_API_KEY found, running local fallback matching engine.');
    return candidates
      .map(candidate => calculateLocalSimilarity(sourceItem, candidate))
      .filter(match => match.score >= 20) // Only return meaningful matches
      .sort((a, b) => b.score - a.score);
  }

  try {
    console.log(`Running Gemini AI Matching for Item: "${sourceItem.title}" against ${candidates.length} candidates...`);
    
    // Initialize Gemini SDK. Note: GoogleGenAI or GoogleGenerativeAI from @google/generative-ai
    // For @google/generative-ai, standard initialization is:
    // import { GoogleGenAI } from '@google/generative-ai' (or GoogleGenerativeAI)
    // Let's use direct HTTP fetch to Google's API endpoint, as it is 100% robust and doesn't depend on subtle SDK version differences.
    // That is a much safer approach in hackathons to avoid SDK signature mismatch!
    
    // Let's write the HTTP fetch version to the API. It is incredibly clean.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const candidateData = candidates.map(c => ({
      id: c._id.toString(),
      title: c.title,
      description: c.description,
      category: c.category,
      location: c.location,
      date: c.date,
    }));

    const systemPrompt = `You are an AI Lost and Found Matching Assistant.
Your task is to compare a newly reported '${sourceItem.type}' item against a list of candidates of the opposite type ('${sourceItem.type === 'lost' ? 'found' : 'lost'}') and evaluate if they are the same physical item.

Source Item (Reported as ${sourceItem.type}):
- Title: ${sourceItem.title}
- Description: ${sourceItem.description}
- Category: ${sourceItem.category}
- Location: ${sourceItem.location}
- Date: ${sourceItem.date}

Candidates:
${JSON.stringify(candidateData, null, 2)}

Evaluate each candidate and assign:
1. "itemId": The exact ID of the candidate item.
2. "score": A matching score between 0 and 100 (where 100 is absolute certainty it is the same item). Be conservative; text descriptions might vary but look for key clues (color, brand, specific damage/features, exact location matches).
3. "reason": A short 1-2 sentence explanation of why it is or isn't a match.

Return ONLY a valid JSON array of objects, containing "itemId", "score", and "reason". Do not wrap it in markdown code blocks or write conversational text.
Example format:
[
  { "itemId": "candidate_id_1", "score": 85, "reason": "Both items are black iPhones reported lost and found at the Library within the same day." }
]`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: systemPrompt,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errText}`);
    }

    const resData = await response.json();
    const responseText = resData.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
      throw new Error('Empty response from Gemini API');
    }

    const matches = JSON.parse(responseText.trim());
    
    // Sort and map back to schema fields
    return matches
      .map(m => ({
        itemId: m.itemId,
        score: Number(m.score),
        reason: m.reason,
      }))
      .filter(m => m.score >= 20) // Only filter in meaningful matches
      .sort((a, b) => b.score - a.score);
  } catch (error) {
    console.error('Gemini API call failed, falling back to local matching:', error.message);
    return candidates
      .map(candidate => calculateLocalSimilarity(sourceItem, candidate))
      .filter(match => match.score >= 20)
      .sort((a, b) => b.score - a.score);
  }
};
