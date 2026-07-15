import express from 'express';
import Item from '../models/Item.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/me', protect, async (req, res) => {
  try {
    const [items, messageCount, unreadNotifications] = await Promise.all([
      Item.find({ reporter: req.user._id }),
      Message.countDocuments({ $or: [{ sender: req.user._id }, { receiver: req.user._id }] }),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);

    const active = items.filter((item) => item.status === 'active').length;
    const resolved = items.filter((item) => item.status === 'resolved').length;
    const matches = items.reduce((total, item) => total + (item.aiMatches?.length || 0), 0);
    const recoveryRate = items.length ? Math.round((resolved / items.length) * 100) : 0;
    const categories = items.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        totalReports: items.length,
        activeReports: active,
        resolvedReports: resolved,
        matchSuggestions: matches,
        messageCount,
        unreadNotifications,
        trustScore: req.user.trustScore,
        rewardsEarned: req.user.rewardsEarned,
        recoveryRate,
        categories: Object.entries(categories).map(([category, total]) => ({ category, total })),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
