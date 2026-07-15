import express from 'express';
import mongoose from 'mongoose';
import Item from '../models/Item.js';
import { protect } from '../middleware/auth.js';
import { runAiMatching } from '../services/ai.js';

const router = express.Router();

// @desc    Manually trigger AI matching scan for a specific item
// @route   GET /api/matches/:itemId/refresh
// @access  Private
router.get('/:itemId/refresh', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.itemId);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.status === 'resolved' || item.resolved) {
      return res.status(400).json({ success: false, message: 'This item has been successfully recovered. AI matching is closed.' });
    }

    // Check ownership
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to refresh matches for this item' });
    }

    // Fetch active candidates of opposite type
    const candidates = await Item.find({
      type: item.type === 'lost' ? 'found' : 'lost',
      status: 'active',
    }).limit(100);

    if (candidates.length === 0) {
      item.aiMatches = [];
      await item.save();
      return res.json({ success: true, message: 'No candidate items found for matching.', data: [] });
    }

    const matches = await runAiMatching(item, candidates);
    
    // Cache the matches on current item
    item.aiMatches = matches;
    await item.save();

    // Sync candidate matches as well in reverse
    for (const match of matches) {
      const candidateItem = await Item.findById(match.itemId);
      if (candidateItem) {
        const alreadyMatchedIndex = candidateItem.aiMatches.findIndex(
          m => m.itemId.toString() === item._id.toString()
        );

        if (alreadyMatchedIndex > -1) {
          candidateItem.aiMatches[alreadyMatchedIndex].score = match.score;
          candidateItem.aiMatches[alreadyMatchedIndex].reason = match.reason;
        } else {
          candidateItem.aiMatches.push({
            itemId: item._id,
            score: match.score,
            reason: match.reason,
          });
        }
        candidateItem.aiMatches.sort((a, b) => b.score - a.score);
        await candidateItem.save();
      }
    }

    // Populate and return full details
    const updatedItem = await Item.findById(item._id)
      .populate('aiMatches.itemId', 'title description category location date image status type reporter');

    res.json({ success: true, message: 'AI Matches refreshed successfully', data: updatedItem.aiMatches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
