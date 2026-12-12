import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

const uploadBuffer = (file, folder) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    {
      folder,
      resource_type: 'image',
      // keep original format/quality reasonable; Cloudinary will serve optimized versions
    },
    (error, result) => {
      if (error) return reject(error);
      resolve(result);
    }
  );
  stream.end(file.buffer);
});

export const uploadTaskImages = async (files = [], { companyId, projectId, taskId } = {}) => {
  if (!files.length) return [];

  // Local-disk fallback (when Cloudinary is not configured)
  if (!isCloudinaryConfigured) {
    return files.map((f) => ({
      url: `/uploads/${f.filename}`,
      filename: f.originalname,
      mimeType: f.mimetype,
      size: f.size,
      provider: 'local',
    }));
  }

  const folderBase = env.cloudinary.folder || 'binaryjob/tasks';
  const folder = [folderBase, companyId && String(companyId), projectId && String(projectId), taskId && String(taskId)].filter(Boolean).join('/');

  try {
    const results = await Promise.all(files.map((f) => uploadBuffer(f, folder)));
    return results.map((r, i) => ({
      url: r.secure_url,
      filename: files[i]?.originalname || r.original_filename || 'image',
      mimeType: files[i]?.mimetype || (r.format ? `image/${r.format}` : 'image/*'),
      size: r.bytes ?? files[i]?.size ?? 0,
      provider: 'cloudinary',
      publicId: r.public_id,
    }));
  } catch (err) {
    throw new ApiError(502, 'Failed to upload image to Cloudinary', 'CLOUDINARY_UPLOAD_FAILED', err?.message || err);
  }
};
