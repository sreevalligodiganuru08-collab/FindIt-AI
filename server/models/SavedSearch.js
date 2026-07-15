import mongoose from 'mongoose';

const savedSearchSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    filters: {
      search: { type: String, default: '' },
      type: { type: String, enum: ['', 'lost', 'found'], default: '' },
      category: { type: String, default: 'All' },
      location: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

savedSearchSchema.index({ user: 1, name: 1 });

const SavedSearch = mongoose.model('SavedSearch', savedSearchSchema);
export default SavedSearch;
