import bcrypt from 'bcryptjs';
import { ApiError } from '../../utils/ApiError.js';
import { hashToken, REFRESH_TOKEN_TTL_MS, signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/tokens.js';
import { User } from '../../models/User.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { PasswordResetRequest } from '../../models/PasswordResetRequest.js';
import { RefreshToken } from '../../models/RefreshToken.js';

const serializeMemberships = (memberships) => memberships
  .filter((m) => m.companyId)
  .map((m) => ({
    id: m._id,
    company: m.companyId,
    role: m.roleId,
    isOwner: m.isOwner,
    status: m.status,
    permissionOverrides: m.permissionOverrides || { grant: [], revoke: [] },
  }));

const issueTokens = async (user, { ip = '', userAgent = '' } = {}) => {
  const payload = { sub: user._id.toString(), role: user.platformRole, ver: user.tokenVersion || 0 };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const decoded = verifyRefreshToken(refreshToken);

  await RefreshToken.create({
    userId: user._id,
    jti: decoded.jti,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    createdByIp: ip,
    userAgent: String(userAgent || '').slice(0, 300),
  });

  return { accessToken, refreshToken };
};

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export const login = async ({ email, password }, context = {}) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    throw new ApiError(429, 'Too many failed sign-in attempts. Try again in a few minutes.', 'ACCOUNT_LOCKED');
  }
  if (!user.isActive) throw new ApiError(403, 'Account is inactive', 'ACCOUNT_INACTIVE');

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
      user.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();

  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('companyId', 'name slug status logoUrl')
    .populate('roleId', 'name slug permissions isSystem');

  const tokens = await issueTokens(user, context);
  return {
    user: user.toSafeJSON(),
    memberships: serializeMemberships(memberships),
    ...tokens,
  };
};

export const refresh = async (refreshToken, context = {}) => {
  if (!refreshToken) throw new ApiError(401, 'Refresh token missing', 'UNAUTHORIZED');
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const stored = await RefreshToken.findOne({ jti: payload.jti });
  if (!stored || stored.tokenHash !== hashToken(refreshToken)) {
    throw new ApiError(401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  if (stored.revokedAt) {
    // Token reuse: the token was already rotated or revoked. Treat this as
    // compromise and revoke every active session for the user.
    await RefreshToken.updateMany(
      { userId: stored.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new ApiError(401, 'Refresh token has been revoked', 'REFRESH_TOKEN_REUSED');
  }

  if (stored.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(401, 'Refresh token expired', 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive', 'UNAUTHORIZED');
  if ((payload.ver || 0) !== (user.tokenVersion || 0)) {
    throw new ApiError(401, 'Session expired', 'SESSION_EXPIRED');
  }

  const tokens = await issueTokens(user, context);
  const rotated = verifyRefreshToken(tokens.refreshToken);
  // Mark the old token as rotated; any later presentation counts as reuse.
  stored.revokedAt = new Date();
  stored.replacedByJti = rotated.jti;
  await stored.save();

  return tokens;
};

export const logout = async (refreshToken) => {
  if (!refreshToken) return { revoked: false };
  try {
    const payload = verifyRefreshToken(refreshToken);
    await RefreshToken.updateOne({ jti: payload.jti, revokedAt: null }, { $set: { revokedAt: new Date() } });
  } catch {
    // Invalid/expired token: nothing to revoke.
  }
  return { revoked: true };
};

export const revokeAllSessions = async (userId) => {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
};

export const me = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('companyId', 'name slug status logoUrl limits')
    .populate('roleId', 'name slug permissions isSystem');
  return {
    user: user.toSafeJSON(),
    memberships: serializeMemberships(memberships),
  };
};

export const updateProfile = async (userId, { name, avatarUrl }) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  if (typeof name === 'string') user.name = name.trim();
  if (typeof avatarUrl === 'string') {
    const trimmed = avatarUrl.trim();
    // Only allow empty values or absolute https URLs to avoid javascript:/data:
    // and tracking pixels over other schemes.
    if (trimmed && !/^https:\/\//i.test(trimmed)) {
      throw new ApiError(400, 'Avatar URL must use https://', 'INVALID_AVATAR_URL');
    }
    user.avatarUrl = trimmed;
  }

  await user.save();
  return { user: user.toSafeJSON() };
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new ApiError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password', 'PASSWORD_REUSED');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = false;
  // Invalidate every existing session, including the current one.
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await revokeAllSessions(user._id);
  return { changed: true };
};

const isAdminLikeMembership = (m) => {
  if (!m) return false;
  if (m.isOwner) return true;
  const slug = m.roleId?.slug;
  return slug === 'owner' || slug === 'admin';
};

const RESET_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;

// Upsert the single pending request for a user/target. Expired requests are
// removed first so a new submission starts a fresh 24-hour window.
const upsertResetRequest = async ({ user, targetType, companyIds = [] }) => {
  await PasswordResetRequest.deleteMany({
    userId: user._id,
    targetType,
    status: 'PENDING',
    createdAt: { $lt: new Date(Date.now() - RESET_REQUEST_TTL_MS) },
  });
  const filter = { userId: user._id, targetType, status: 'PENDING' };
  const update = { $set: { email: user.email, name: user.name, companyIds } };
  try {
    await PasswordResetRequest.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  } catch (err) {
    // Two concurrent submissions can race between the delete and the upsert.
    if (err?.code !== 11000) throw err;
    await PasswordResetRequest.updateOne(filter, update);
  }
};

export const requestPasswordReset = async ({ email }) => {
  const normalized = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalized });

  // Always return an identical generic result. The caller (and therefore an
  // attacker) must not learn whether the account exists or what its role is.
  const generic = { requested: true };
  if (!user) return generic;

  // Super admins can only be reset by a super admin.
  if (user.platformRole === 'SUPER_ADMIN') {
    await upsertResetRequest({ user, targetType: 'SUPER_ADMIN' });
    return generic;
  }

  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('roleId', 'name slug');

  if (!memberships.length) {
    // No company context; fall back to super admin request.
    await upsertResetRequest({ user, targetType: 'SUPER_ADMIN' });
    return generic;
  }

  const adminMemberships = memberships.filter(isAdminLikeMembership);
  const memberMemberships = memberships.filter((m) => !isAdminLikeMembership(m));

  // If the user is admin/owner in any company, the request goes to the super admin.
  if (adminMemberships.length > 0) {
    await upsertResetRequest({
      user,
      targetType: 'SUPER_ADMIN',
      companyIds: adminMemberships.map((m) => m.companyId).filter(Boolean),
    });
    return generic;
  }

  // Regular member: request goes to company admin(s) of their companies.
  await upsertResetRequest({
    user,
    targetType: 'COMPANY_ADMIN',
    companyIds: memberMemberships.map((m) => m.companyId).filter(Boolean),
  });
  return generic;
};
