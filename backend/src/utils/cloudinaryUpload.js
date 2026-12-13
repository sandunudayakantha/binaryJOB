import fs from 'fs/promises';
import path from 'path';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

const ALLOWED_CLOUDINARY_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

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
      url: `/uploads/${path.basename(f.filename)}`,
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
    return results.map((r, i) => {
      if (!ALLOWED_CLOUDINARY_FORMATS.has(String(r.format || '').toLowerCase())) {
        // Cloudinary can transform/convert on the fly; reject anything that is not
        // a known raster image format even if the uploader accepted it.
        cloudinary.uploader.destroy(r.public_id).catch(() => {});
        throw new ApiError(400, 'Only image files are allowed', 'INVALID_FILE_TYPE');
      }
      return {
        url: r.secure_url,
        filename: files[i]?.originalname || r.original_filename || 'image',
        mimeType: files[i]?.mimetype || (r.format ? `image/${r.format}` : 'image/jpeg'),
        size: r.bytes ?? files[i]?.size ?? 0,
        provider: 'cloudinary',
        publicId: r.public_id,
      };
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, 'Failed to upload image to Cloudinary', 'CLOUDINARY_UPLOAD_FAILED', err?.message || err);
  }
};

// Remove the files behind attachments when a task is deleted. Local files are
// unlinked; Cloudinary assets are destroyed by public id. Failures are logged
// but never block deletion of the task itself.
export const deleteTaskAttachments = async (attachments = []) => {
  for (const attachment of attachments) {
    try {
      if (attachment.provider === 'cloudinary' && attachment.publicId && isCloudinaryConfigured) {
        await cloudinary.uploader.destroy(attachment.publicId, { resource_type: 'image' });
      } else if (attachment.provider === 'local' && attachment.url?.startsWith('/uploads/')) {
        const filename = path.basename(attachment.url);
        await fs.unlink(path.resolve('uploads', filename)).catch(() => {});
      }
    } catch (err) {
      console.error('[uploads] failed to delete attachment', attachment.publicId || attachment.url, err?.message);
    }
  }
};
