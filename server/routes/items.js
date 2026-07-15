import express from 'express';
import mongoose from 'mongoose';
import Item from '../models/Item.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { runAiMatching } from '../services/ai.js';

const router = express.Router();

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toBoolean = (value) => value === true || value === 'true' || value === '1';

const getImages = (body) => {
  const images = Array.isArray(body.images)
    ? body.images.map((image) => String(image).trim()).filter(Boolean)
    : [];
  if (body.image && !images.includes(body.image)) {
    images.unshift(String(body.image).trim());
  }
  return images.slice(0, 6);
};

const getItemUrl = (itemId) => {
  const baseUrl = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || '';
  const target = baseUrl ? `${baseUrl}/item/${itemId}` : `findit-ai-item:${itemId}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(target)}`;
};

const addRecoveryEvent = (item, key, label, detail = '') => {
  if (!item.recoveryEvents?.some((event) => event.key === key)) {
    item.recoveryEvents.push({ key, label, detail, completedAt: new Date() });
  }
};

// @desc    Get all items with filtering/searching
// @route   GET /api/items
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { type, category, search, location, status } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 60);
    const skip = (page - 1) * limit;
    let query = { status: status || 'active' };

    if (type && ['lost', 'found'].includes(type)) {
      query.type = type;
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (location) {
      query.location = { $regex: escapeRegex(String(location).trim()), $options: 'i' };
    }
    if (search) {
      const safeSearch = escapeRegex(String(search).trim());
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Item.find(query)
        .populate('reporter', 'username avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Item.countDocuments(query),
    ]);

    res.json({ success: true, count: items.length, total, page, pages: Math.ceil(total / limit), data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get items reported by current logged-in user
// @route   GET /api/items/my
// @access  Private
router.get('/my', protect, async (req, res) => {
  try {
    const items = await Item.find({ reporter: req.user._id })
      .populate('reporter', 'username avatar')
      .populate('aiMatches.itemId', 'title description category location date image images status type reporter')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get recovered item history visible to current user
// @route   GET /api/items/recovered/history
// @access  Private
router.get('/recovered/history', protect, async (req, res) => {
  try {
    const items = await Item.find({
      status: 'resolved',
      $or: [{ reporter: req.user._id }, { recoveredBy: req.user._id }, { 'claims.claimer': req.user._id }],
    })
      .populate('reporter', 'username avatar trustScore')
      .populate('recoveredBy', 'username avatar trustScore')
      .populate('claims.claimer', 'username avatar trustScore')
      .sort({ resolvedAt: -1, updatedAt: -1 });

    res.json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get single item details
// @route   GET /api/items/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.id)
      .populate('reporter', 'username email avatar phone')
      .populate('claims.claimer', 'username avatar phone')
      .populate('aiMatches.itemId', 'title description category location date image status type reporter');

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Create a new item & run AI matching
// @route   POST /api/items
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, category, type, date, location, verificationQuestion } = req.body;
    const images = getImages(req.body);

    if (!title?.trim() || !description?.trim() || !location?.trim() || !['lost', 'found'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Title, description, location, and valid type are required' });
    }

    const item = await Item.create({
      title: title.trim(),
      description: description.trim(),
      category,
      type,
      date,
      location: location.trim(),
      image: images[0] || '',
      images,
      reward: Number(req.body.reward) || 0,
      emergency: toBoolean(req.body.emergency),
      verificationQuestion: type === 'found' ? (verificationQuestion || '').trim() : '',
      reporter: req.user._id,
    });

    item.qrCode = getItemUrl(item._id);
    addRecoveryEvent(
      item,
      type === 'lost' ? 'report_lost' : 'report_found',
      type === 'lost' ? 'Report Lost Item' : 'Report Found Item',
      `${req.user.username} submitted the initial ${type} report.`
    );
    await item.save();

    // Run AI Matching asynchronously
    try {
      // Find candidate items of opposite type
      const candidates = await Item.find({
        type: type === 'lost' ? 'found' : 'lost',
        status: 'active',
      }).limit(100);

      if (candidates.length > 0) {
        const matches = await runAiMatching(item, candidates);
        
        // Save matching scores on the new item
        item.aiMatches = matches;
        if (matches.length > 0) {
          addRecoveryEvent(item, 'ai_match_found', 'AI Match Found', `${matches.length} likely match${matches.length === 1 ? '' : 'es'} detected.`);
        }
        await item.save();

        // Also update matching lists on the candidates in reverse
        for (const match of matches) {
          const candidateItem = await Item.findById(match.itemId);
          if (candidateItem) {
            // Check if this item is already in candidate's aiMatches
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
            addRecoveryEvent(candidateItem, 'ai_match_found', 'AI Match Found', `Matched with "${item.title}".`);
            // Sort matches descending
            candidateItem.aiMatches.sort((a, b) => b.score - a.score);
            await candidateItem.save();

            await Notification.create({
              user: candidateItem.reporter,
              type: 'match',
              title: 'New AI match suggestion',
              message: `"${item.title}" may match your "${candidateItem.title}" report.`,
              item: item._id,
            });
          }
        }
      }
    } catch (aiErr) {
      console.error('AI Matching computation error:', aiErr.message);
    }

    if (item.emergency) {
      const users = await User.find({ _id: { $ne: req.user._id } }).select('_id').limit(100);
      await Notification.insertMany(
        users.map((user) => ({
          user: user._id,
          type: 'emergency',
          title: 'Emergency lost item alert',
          message: `"${item.title}" was marked urgent near ${item.location}.`,
          item: item._id,
        }))
      );
    }

    const populatedItem = await Item.findById(item._id).populate('reporter', 'username avatar');

    res.status(201).json({ success: true, data: populatedItem });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update an item
// @route   PUT /api/items/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    let item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    // Check ownership
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this item' });
    }

    const updateFields = {
      title: req.body.title?.trim() || item.title,
      description: req.body.description?.trim() || item.description,
      category: req.body.category || item.category,
      type: req.body.type || item.type,
      date: req.body.date || item.date,
      location: req.body.location?.trim() || item.location,
      images: req.body.images !== undefined || req.body.image !== undefined ? getImages(req.body) : item.images,
      image: req.body.images !== undefined || req.body.image !== undefined ? getImages(req.body)[0] || '' : item.image,
      reward: req.body.reward !== undefined ? Number(req.body.reward) || 0 : item.reward,
      emergency: req.body.emergency !== undefined ? toBoolean(req.body.emergency) : item.emergency,
      status: req.body.status || item.status,
      verificationQuestion: (req.body.type || item.type) === 'found'
        ? (req.body.verificationQuestion?.trim() || item.verificationQuestion)
        : '',
    };

    item = await Item.findByIdAndUpdate(req.params.id, updateFields, {
      new: true,
      runValidators: true,
    }).populate('reporter', 'username avatar');

    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Delete an item
// @route   DELETE /api/items/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    // Check ownership
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this item' });
    }

    await item.deleteOne();

    res.json({ success: true, message: 'Item removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Submit a verification claim for a found item
// @route   POST /api/items/:id/claim
// @access  Private
router.post('/:id/claim', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.status === 'resolved' || item.resolved) {
      return res.status(400).json({ success: false, message: 'This item has already been recovered. Claims are closed.' });
    }

    if (item.type !== 'found') {
      return res.status(400).json({ success: false, message: 'You can only claim found items' });
    }

    if (item.reporter.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot claim your own reported item' });
    }

    // Check if user already claimed this item
    const alreadyClaimed = item.claims.some(
      c => c.claimer.toString() === req.user._id.toString()
    );

    if (alreadyClaimed) {
      return res.status(400).json({ success: false, message: 'You have already submitted a claim for this item' });
    }

    const verificationAnswer = req.body.verificationAnswer?.trim();

    if (!verificationAnswer) {
      return res.status(400).json({ success: false, message: 'Verification answer is required' });
    }

    item.claims.push({
      claimer: req.user._id,
      verificationAnswer,
      status: 'pending',
    });
    addRecoveryEvent(item, 'claim_submitted', 'Claim Submitted', `${req.user.username} submitted an ownership claim.`);

    await item.save();

    await Notification.create({
      user: item.reporter,
      type: 'claim',
      title: 'New claim request',
      message: `${req.user.username} submitted a claim for "${item.title}".`,
      item: item._id,
    });

    res.status(201).json({ success: true, message: 'Claim submitted successfully', data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Process a claim (Accept/Reject)
// @route   PUT /api/items/:id/claim/:claimId
// @access  Private
router.put('/:id/claim/:claimId', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.claimId)) {
      return res.status(400).json({ success: false, message: 'Invalid item or claim id' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.status === 'resolved' || item.resolved) {
      return res.status(400).json({ success: false, message: 'This item has already been recovered. Claim review is closed.' });
    }

    // Check ownership (must be the one who found the item)
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to process claims for this item' });
    }

    const claim = item.claims.id(req.params.claimId);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const { status } = req.body; // 'approved' or 'rejected'
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid claim status' });
    }

    claim.status = status;

    if (status === 'approved') {
      addRecoveryEvent(item, 'claim_approved', 'Claim Approved', `${req.user.username} approved the verified claim.`);
      addRecoveryEvent(item, 'secure_chat', 'Secure Chat', 'Secure chat opened for collection coordination.');
      // Reject all other pending claims, but keep the item active
      item.claims.forEach(c => {
        if (c._id.toString() !== req.params.claimId && c.status === 'pending') {
          c.status = 'rejected';
        }
      });
    }

    await item.save();

    await Notification.create({
      user: claim.claimer,
      type: 'claim',
      title: `Claim ${status}`,
      message: `Your claim for "${item.title}" was ${status}.`,
      item: item._id,
    });

    res.json({ success: true, message: `Claim ${status} successfully`, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Mark item as resolved (handover completed)
// @route   PUT /api/items/:id/resolve
// @access  Private
router.put('/:id/resolve', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.status === 'resolved' || item.resolved) {
      return res.status(400).json({ success: false, message: 'Item is already resolved' });
    }

    const approvedClaim = item.claims.find(c => c.status === 'approved');
    const isReporter = item.reporter.toString() === req.user._id.toString();
    const isApprovedOwner = approvedClaim?.claimer?.toString() === req.user._id.toString();

    if (!isReporter && !isApprovedOwner) {
      return res.status(403).json({ success: false, message: 'Only the reporter or approved owner can confirm recovery' });
    }

    item.status = 'resolved';
    item.resolved = true;
    item.resolvedAt = new Date();
    item.recoveredBy = approvedClaim?.claimer || req.user._id;
    item.aiMatches = [];
    item.claims.forEach((claim) => {
      if (claim.status === 'pending') {
        claim.status = 'rejected';
      }
    });
    addRecoveryEvent(item, 'item_handed_over', 'Item Handed Over', 'The finder and owner completed the handover.');
    addRecoveryEvent(item, 'owner_recovered', 'Successfully Recovered', `${req.user.username} confirmed successful recovery.`);
    addRecoveryEvent(item, 'trust_updated', 'Trust Scores Updated', 'Participant trust scores were updated.');
    addRecoveryEvent(item, 'reward_updated', 'Reward Updated', 'Reward analytics and user rewards were updated.');
    addRecoveryEvent(item, 'history_created', 'Recovered Item History Created', 'The item was added to recovered history.');
    addRecoveryEvent(item, 'analytics_updated', 'Dashboard Analytics Updated', 'Recovery metrics now include this case.');

    if (item.type === 'found') {
      // Reporter is Finder (+10 trust, and reward if set)
      await User.findByIdAndUpdate(item.reporter, {
        $inc: { trustScore: 10, rewardsEarned: item.reward || 0 },
      });
      if (approvedClaim) {
        // Claimant is Owner (+5 trust)
        await User.findByIdAndUpdate(approvedClaim.claimer, {
          $inc: { trustScore: 5 },
        });
      }
    } else {
      // Reporter is Owner (+5 trust)
      await User.findByIdAndUpdate(item.reporter, {
        $inc: { trustScore: 5 },
      });
      if (approvedClaim) {
        // Claimant is Finder (+10 trust, and reward if set)
        await User.findByIdAndUpdate(approvedClaim.claimer, {
          $inc: { trustScore: 10, rewardsEarned: item.reward || 0 },
        });
      }
    }

    await item.save();
    await Item.updateMany(
      { 'aiMatches.itemId': item._id },
      { $pull: { aiMatches: { itemId: item._id } } }
    );

    // Create notifications for both users
    await Notification.create({
      user: item.reporter,
      type: 'resolved',
      title: 'Item successfully returned',
      message: `Your item "${item.title}" has been marked as successfully returned.`,
      item: item._id,
    });

    if (approvedClaim) {
      await Notification.create({
        user: approvedClaim.claimer,
        type: 'resolved',
        title: 'Item successfully returned',
        message: `The item "${item.title}" has been marked as successfully returned.`,
        item: item._id,
      });
    }

    res.json({ success: true, message: 'Item successfully resolved', data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
