import fs from 'fs/promises';
import { ApiError } from '../utils/ApiError.js';

// Magic-byte signatures for the image types we accept. Client MIME types can be
// spoofed, so the actual file header is verified before anything is persisted.
const matchesSignature = (buffer, mimetype) => {
  if (!buffer || buffer.length < 12) return false;
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimetype === 'image/gif') return ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'));
  if (mimetype === 'image/webp') return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return false;
};

const readHeader = async (file) => {
  if (file.buffer) return file.buffer.subarray(0, 16);
  // multer diskStorage exposes the destination/filename rather than the bytes.
  const handle = await fs.open(file.path, 'r');
  try {
    const buf = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buf, 0, 16, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

const removeFile = async (file) => {
  if (!file?.path) return;
  await fs.unlink(file.path).catch(() => {});
};

// Run after multer. Rejects the whole request if any uploaded file does not match
// its declared image type, and removes already-written temporary files.
export const validateUploadedImages = async (req, res, next) => {
  const files = [];
  if (Array.isArray(req.files)) files.push(...req.files);
  if (req.file) files.push(req.file);
  if (!files.length) return next();

  for (const file of files) {
    try {
      const header = await readHeader(file);
      if (!matchesSignature(header, file.mimetype)) {
        await Promise.all(files.map(removeFile));
        return next(new ApiError(400, 'Uploaded file content does not match an allowed image type', 'INVALID_FILE_CONTENT'));
      }
    } catch {
      await Promise.all(files.map(removeFile));
      return next(new ApiError(400, 'Could not validate uploaded file', 'INVALID_FILE_CONTENT'));
    }
  }
  return next();
};

export const removeUploadedFiles = async (files = []) => {
  await Promise.all(files.map(removeFile));
};
