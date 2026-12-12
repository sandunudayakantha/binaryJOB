import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ApiError } from '../utils/ApiError.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

// Fallback local storage is used only when Cloudinary is not configured (e.g. local dev without creds).
const uploadDir = path.resolve('uploads');
if (!isCloudinaryConfigured && !fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, name);
  },
});

const memoryStorage = multer.memoryStorage();
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export const uploadImages = multer({
  storage: isCloudinaryConfigured ? memoryStorage : diskStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (!allowed.has(file.mimetype)) return cb(new ApiError(400, 'Only image files are allowed', 'INVALID_FILE_TYPE'));
    cb(null, true);
  },
});
