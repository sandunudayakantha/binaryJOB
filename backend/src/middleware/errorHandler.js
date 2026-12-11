import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { isProd } from '../config/env.js';

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
};

export const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (error instanceof mongoose.Error.CastError) {
      error = new ApiError(400, `Invalid ${error.path}`, 'INVALID_ID');
    } else if (error instanceof mongoose.Error.ValidationError) {
      error = new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', Object.values(error.errors).map((e) => e.message));
    } else if (error?.code === 11000) {
      const fields = Object.keys(error.keyPattern || {});
      error = new ApiError(409, `Duplicate value for: ${fields.join(', ')}`, 'DUPLICATE');
    } else {
      error = new ApiError(500, isProd ? 'Internal server error' : (err.message || 'Internal server error'), 'INTERNAL_ERROR');
    }
  }

  const payload = {
    success: false,
    message: error.message,
    code: error.code,
  };
  if (error.details) payload.details = error.details;
  if (!isProd && err?.stack) payload.stack = err.stack;

  if (!isProd) console.error(err);
  res.status(error.statusCode || 500).json(payload);
};
