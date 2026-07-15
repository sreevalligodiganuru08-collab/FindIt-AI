import express from 'express';
import mongoose from 'mongoose';
import Message from '../models/Message.js';
import Item from '../models/Item.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get all conversations/threads for current user
// @route   GET /api/messages/conversations
// @access  Private
router.get('/conversations', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    // Retrieve all messages involving the current user
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
    })
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar')
      .populate('itemId', 'title type status image')
      .sort({ createdAt: -1 });

    // Group by unique conversation key: item_id + other_user_id
    const conversationsMap = {};

    messages.forEach((msg) => {
      if (!msg.itemId) return; // If item deleted

      const otherUser = msg.sender._id.toString() === userId.toString() ? msg.receiver : msg.sender;
      const key = `${msg.itemId._id}_${otherUser._id}`;

      if (!conversationsMap[key]) {
        // Count unread messages received by current user
        const unreadCount = (msg.receiver._id.toString() === userId.toString() && !msg.read) ? 1 : 0;

        conversationsMap[key] = {
          item: msg.itemId,
          otherUser,
          lastMessage: {
            content: msg.content,
            sender: msg.sender._id,
            createdAt: msg.createdAt,
          },
          unreadCount,
        };
      } else {
        // Accumulate unread counts
        if (msg.receiver._id.toString() === userId.toString() && !msg.read) {
          conversationsMap[key].unreadCount += 1;
        }
      }
    });

    const conversations = Object.values(conversationsMap).sort(
      (a, b) => b.lastMessage.createdAt - a.lastMessage.createdAt
    );

    res.json({ success: true, count: conversations.length, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get chat messages between logged-in user and another user regarding an item
// @route   GET /api/messages/thread/:itemId/:otherUserId
// @access  Private
router.get('/thread/:itemId/:otherUserId', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId, otherUserId } = req.params;

    if (!mongoose.isValidObjectId(itemId) || !mongoose.isValidObjectId(otherUserId)) {
      return res.status(400).json({ success: false, message: 'Invalid item or user id' });
    }

    // Fetch messages
    const messages = await Message.find({
      itemId,
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId },
      ],
    })
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar')
      .sort({ createdAt: 1 });

    // Mark messages sent by the other user as read
    await Message.updateMany(
      {
        itemId,
        sender: otherUserId,
        receiver: userId,
        read: false,
      },
      { $set: { read: true } }
    );

    const item = await Item.findById(itemId).select('title status type reporter');
    const otherUser = await User.findById(otherUserId).select('username avatar');

    res.json({
      success: true,
      data: {
        item,
        otherUser,
        messages,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Send a new message
// @route   POST /api/messages
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { itemId, receiverId } = req.body;
    const content = req.body.content?.trim();

    if (!itemId || !receiverId || !content) {
      return res.status(400).json({ success: false, message: 'Please provide itemId, receiverId, and message content' });
    }

    if (!mongoose.isValidObjectId(itemId) || !mongoose.isValidObjectId(receiverId)) {
      return res.status(400).json({ success: false, message: 'Invalid item or receiver id' });
    }

    if (receiverId.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot message yourself' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.status === 'resolved' || item.resolved) {
      return res.status(400).json({ success: false, message: 'This item has been resolved. Messaging is disabled.' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver not found' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      itemId,
      content,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar');

    await Notification.create({
      user: receiverId,
      type: 'message',
      title: 'New message',
      message: `${req.user.username} sent a message about "${item.title}".`,
      item: item._id,
    });

    res.status(201).json({ success: true, data: populatedMessage });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
