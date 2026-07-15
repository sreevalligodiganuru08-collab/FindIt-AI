import express from 'express';
import Item from '../models/Item.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

router.get('/analytics', protect, requireAdmin, async (req, res) => {
  try {
    const since30 = new Date();
    since30.setDate(since30.getDate() - 30);

    const [
      users,
      messages,
      totalReports,
      activeReports,
      resolvedReports,
      lostReports,
      foundReports,
      emergencyReports,
      pendingClaimsAgg,
      pendingVerifications,
      totalAiMatchesAgg,
      recentRecoveries,
      topContributors,
      highestTrustUsers,
      rewardAgg,
      categoryAgg,
      activeUsers,
      recoveryTimeAgg,
      dailyReports,
    ] = await Promise.all([
      User.countDocuments(),
      Message.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ status: 'active' }),
      Item.countDocuments({ status: 'resolved' }),
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Item.countDocuments({ emergency: true }),
      Item.aggregate([
        { $unwind: '$claims' },
        { $match: { 'claims.status': 'pending' } },
        { $count: 'count' },
      ]),
      Item.countDocuments({ type: 'found', status: 'active', verificationQuestion: { $in: ['', null] } }),
      Item.aggregate([
        { $project: { matchCount: { $size: { $ifNull: ['$aiMatches', []] } } } },
        { $group: { _id: null, total: { $sum: '$matchCount' }, average: { $avg: '$matchCount' } } },
      ]),
      Item.find({ status: 'resolved' })
        .populate('reporter', 'username avatar trustScore')
        .populate('recoveredBy', 'username avatar trustScore')
        .sort({ resolvedAt: -1 })
        .limit(8),
      Item.aggregate([
        { $group: { _id: '$reporter', reports: { $sum: 1 }, recovered: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } } } },
        { $sort: { recovered: -1, reports: -1 } },
        { $limit: 8 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { username: '$user.username', avatar: '$user.avatar', trustScore: '$user.trustScore', reports: 1, recovered: 1 } },
      ]),
      User.find().select('username avatar trustScore rewardsEarned').sort({ trustScore: -1, rewardsEarned: -1 }).limit(8),
      User.aggregate([
        { $group: { _id: null, totalRewards: { $sum: '$rewardsEarned' }, averageReward: { $avg: '$rewardsEarned' } } },
      ]),
      Item.aggregate([
        { $group: { _id: '$category', total: { $sum: 1 }, recovered: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } } } },
        { $sort: { total: -1 } },
      ]),
      User.countDocuments({ updatedAt: { $gte: since30 } }),
      Item.aggregate([
        { $match: { status: 'resolved', resolvedAt: { $exists: true }, createdAt: { $exists: true } } },
        { $project: { hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60] } } },
        { $group: { _id: null, avgHours: { $avg: '$hours' }, fastestHours: { $min: '$hours' }, slowestHours: { $max: '$hours' } } },
      ]),
      Item.aggregate([
        { $match: { createdAt: { $gte: since30 } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, reports: { $sum: 1 }, recovered: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const pendingClaims = pendingClaimsAgg[0]?.count || 0;
    const aiMatchStats = totalAiMatchesAgg[0] || { total: 0, average: 0 };
    const rewardStats = rewardAgg[0] || { totalRewards: 0, averageReward: 0 };
    const recoveryStats = recoveryTimeAgg[0] || { avgHours: 0, fastestHours: 0, slowestHours: 0 };
    const recoveryRate = totalReports ? Math.round((resolvedReports / totalReports) * 100) : 0;
    const aiMatchSuccessRate = totalReports ? Math.round((resolvedReports / Math.max(totalReports, 1)) * 100) : 0;
    const itemsRequiringAttention = pendingClaims + pendingVerifications + emergencyReports;

    res.json({
      success: true,
      data: {
        users,
        messages,
        totalReports,
        activeReports,
        resolvedReports,
        lostReports,
        foundReports,
        emergencyReports,
        pendingClaims,
        pendingVerifications,
        activeUsers,
        activeSessionsAnalytics: {
          activeUsers30d: activeUsers,
          messageThreads: messages,
        },
        successfullyRecoveredItems: resolvedReports,
        recoveryRate,
        aiMatchSuccessRate,
        itemsRequiringAttention,
        aiMatchStats: {
          total: aiMatchStats.total || 0,
          averagePerReport: Number((aiMatchStats.average || 0).toFixed(1)),
        },
        recentRecoveries,
        topContributors,
        highestTrustUsers,
        rewardAnalytics: {
          totalRewards: rewardStats.totalRewards || 0,
          averageReward: Number((rewardStats.averageReward || 0).toFixed(1)),
        },
        recoveryTimeAnalytics: {
          averageHours: Number((recoveryStats.avgHours || 0).toFixed(1)),
          fastestHours: Number((recoveryStats.fastestHours || 0).toFixed(1)),
          slowestHours: Number((recoveryStats.slowestHours || 0).toFixed(1)),
        },
        itemCategoriesAnalytics: categoryAgg.map((row) => ({
          category: row._id,
          total: row.total,
          recovered: row.recovered,
        })),
        dailyReports: dailyReports.map((row) => ({
          date: row._id,
          reports: row.reports,
          recovered: row.recovered,
        })),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/reports', protect, requireAdmin, async (req, res) => {
  try {
    const reports = await Item.find()
      .populate('reporter', 'username email avatar trustScore')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/reports/:id/status', protect, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid report status' });
    }

    const report = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
