import express from 'express';
import SavedSearch from '../models/SavedSearch.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const searches = await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: searches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const filters = req.body.filters || {};

    if (!name) {
      return res.status(400).json({ success: false, message: 'Search name is required' });
    }

    const savedSearch = await SavedSearch.create({
      user: req.user._id,
      name,
      filters,
    });

    res.status(201).json({ success: true, data: savedSearch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await SavedSearch.findOneAndDelete({ _id: req.params.id, user: req.user._id });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Saved search not found' });
    }

    res.json({ success: true, message: 'Saved search removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
