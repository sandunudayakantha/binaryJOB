import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/User.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token', 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive', 'UNAUTHORIZED');
  // Reject tokens issued before the most recent password change/reset.
  if ((payload.ver || 0) !== (user.tokenVersion || 0)) {
    throw new ApiError(401, 'Session expired', 'SESSION_EXPIRED');
  }
  req.user = user;
  next();
});

export const requireSuperAdmin = (req, res, next) => {
  if (req.user?.platformRole !== 'SUPER_ADMIN') {
    return next(new ApiError(403, 'Super admin access required', 'FORBIDDEN'));
  }
  if (req.user?.mustChangePassword) {
    return next(new ApiError(403, 'You must change your password before continuing', 'PASSWORD_CHANGE_REQUIRED'));
  }
  next();
};
