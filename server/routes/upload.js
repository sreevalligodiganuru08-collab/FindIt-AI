import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 6,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

const cloudinaryReady = () =>
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET;

const uploadBuffer = (file) =>
  new Promise((resolve, reject) => {
    if (!cloudinaryReady()) {
      if (process.env.NODE_ENV === 'production') {
        return reject(new Error('Cloudinary credentials are required in production.'));
      }
      return resolve({
        url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
        publicId: null,
      });
    }

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: process.env.CLOUDINARY_FOLDER || 'findit_ai_items',
        resource_type: 'image',
        transformation: [{ width: 1400, crop: 'limit' }, { quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );

    stream.end(file.buffer);
  });

router.post('/', protect, upload.array('images', 6), async (req, res) => {
  try {
    const files = req.files?.length ? req.files : req.file ? [req.file] : [];

    if (!files.length) {
      return res.status(400).json({ success: false, message: 'Please upload at least one image.' });
    }

    const uploaded = await Promise.all(files.map(uploadBuffer));

    res.json({
      success: true,
      data: uploaded,
      urls: uploaded.map((image) => image.url),
      message: cloudinaryReady()
        ? 'Images uploaded successfully.'
        : 'Images processed locally because Cloudinary credentials are missing.',
    });
  } catch (error) {
    const status = error.message?.includes('Only image') || error.message?.includes('File too large') ? 400 : 500;
    res.status(status).json({ success: false, message: error.message || 'Image upload failed' });
  }
});

export default router;
