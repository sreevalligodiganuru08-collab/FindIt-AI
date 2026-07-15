import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production');
  }
  return 'dev_only_findit_ai_secret';
};

const publicUser = (user, token) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  avatar: user.avatar,
  phone: user.phone,
  bio: user.bio,
  role: user.role,
  trustScore: user.trustScore,
  rewardsEarned: user.rewardsEarned,
  notificationPreferences: user.notificationPreferences,
  ...(token ? { token } : {}),
});

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const username = req.body.username?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;
    const avatar = req.body.avatar?.trim() || 'U';
    const phone = req.body.phone?.trim() || '';

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Username, email, and password are required' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User or email already exists' });
    }

    const user = await User.create({
      username,
      email,
      password,
      avatar,
      phone,
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: publicUser(user, generateToken(user._id)),
      });
    } else {
      res.status(400).json({ success: false, message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const email = req.body.email?.trim();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email/username and password are required' });
    }

    // Admin login auto-provisioning check
    if (email && email.toLowerCase() === 'admin@findit.ai') {
      const adminSecretPassword = process.env.ADMIN_PASSWORD;
      if (!adminSecretPassword) {
        return res.status(500).json({ success: false, message: 'ADMIN_PASSWORD must be configured in server/.env' });
      }
      if (password === adminSecretPassword) {
        let adminUser = await User.findOne({ email: 'admin@findit.ai' });
        if (!adminUser) {
          adminUser = await User.create({
            username: 'Admin',
            email: 'admin@findit.ai',
            password: password,
            role: 'admin',
            trustScore: 100,
          });
        } else if (adminUser.role !== 'admin') {
          adminUser.role = 'admin';
          await adminUser.save();
        }
        
        return res.json({
          success: true,
          data: publicUser(adminUser, generateToken(adminUser._id)),
        });
      }
    }

    // Support logging in via email or username
    const user = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: email }],
    });

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        data: publicUser(user, generateToken(user._id)),
      });
    } else {
      res.status(401).json({ success: false, message: 'Invalid email/username or password' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      res.json({
        success: true,
        data: publicUser(user),
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.username = req.body.username?.trim() || user.username;
      user.email = req.body.email?.trim().toLowerCase() || user.email;
      user.avatar = req.body.avatar?.trim() || user.avatar;
      user.phone = req.body.phone !== undefined ? req.body.phone.trim() : user.phone;
      user.bio = req.body.bio !== undefined ? req.body.bio.trim() : user.bio;
      if (req.body.notificationPreferences) {
        user.notificationPreferences = {
          ...user.notificationPreferences,
          ...req.body.notificationPreferences,
        };
      }

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        success: true,
        data: publicUser(updatedUser, generateToken(updatedUser._id)),
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
