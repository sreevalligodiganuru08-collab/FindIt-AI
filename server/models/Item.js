import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true,
  },
  score: {
    type: Number,
    required: true,
  },
  reason: {
    type: String,
    default: '',
  },
});

const claimSchema = new mongoose.Schema({
  claimer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  verificationAnswer: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const recoveryEventSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
    },
    label: {
      type: String,
      required: true,
    },
    detail: {
      type: String,
      default: '',
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title must be under 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1500, 'Description must be under 1500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Electronics', 'Documents', 'Pets', 'Keys', 'Clothing', 'Bags & Backpacks', 'Jewelry & Watches', 'Others'],
      default: 'Others',
    },
    type: {
      type: String,
      required: [true, 'Type (lost or found) is required'],
      enum: ['lost', 'found'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [160, 'Location must be under 160 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (value) => value.length <= 6,
        message: 'You can upload up to 6 images per item',
      },
    },
    qrCode: {
      type: String,
      default: '',
    },
    emergency: {
      type: Boolean,
      default: false,
    },
    reward: {
      type: Number,
      default: 0,
      min: 0,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'resolved'],
      default: 'active',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolvedAt: {
      type: Date,
    },
    recoveredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    recoveryEvents: {
      type: [recoveryEventSchema],
      default: [],
    },
    verificationQuestion: {
      type: String,
      default: '', // Used for found items to verify claimers
    },
    claims: [claimSchema],
    aiMatches: [matchSchema], // Cache matches here
  },
  {
    timestamps: true,
  }
);

itemSchema.index({ status: 1, type: 1, category: 1, createdAt: -1 });
itemSchema.index({ reporter: 1, createdAt: -1 });
itemSchema.index({ emergency: 1, createdAt: -1 });
itemSchema.index({ title: 'text', description: 'text', location: 'text' });

const Item = mongoose.model('Item', itemSchema);
export default Item;
