import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ApiError } from '../utils/ApiError.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

// Fallback local storage is used only when Cloudinary is not configured (e.g. local dev without creds).
const uploadDir = path.resolve('uploads');
if (!isCloudinaryConfigured && !fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// The stored extension is derived from the validated MIME type, never from the
// client-supplied filename. This prevents uploading `evil.html` declared as an image.
const EXTENSION_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = EXTENSION_BY_MIME[file.mimetype] || '.bin';
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, name);
  },
});

const memoryStorage = multer.memoryStorage();
const allowed = new Set(Object.keys(EXTENSION_BY_MIME));

export const uploadImages = multer({
  storage: isCloudinaryConfigured ? memoryStorage : diskStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (!allowed.has(file.mimetype)) return cb(new ApiError(400, 'Only image files are allowed', 'INVALID_FILE_TYPE'));
    // Ignore a misleading client extension; the stored filename is derived from MIME.
    if (file.originalname) file.originalname = path.basename(file.originalname);
    cb(null, true);
  },
});
