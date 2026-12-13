import bcrypt from 'bcryptjs';
import { ApiError } from '../../utils/ApiError.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/tokens.js';
import { User } from '../../models/User.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { PasswordResetRequest } from '../../models/PasswordResetRequest.js';

const buildTokens = (user) => {
  const payload = { sub: user._id.toString(), role: user.platformRole };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
};

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  if (!user.isActive) throw new ApiError(403, 'Account is inactive', 'ACCOUNT_INACTIVE');

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');

  user.lastLoginAt = new Date();
  await user.save();

  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('companyId', 'name slug status logoUrl')
    .populate('roleId', 'name slug permissions isSystem');

  const tokens = buildTokens(user);
  return {
    user: user.toSafeJSON(),
    memberships: memberships
      .filter((m) => m.companyId)
      .map((m) => ({
        id: m._id,
        company: m.companyId,
        role: m.roleId,
        isOwner: m.isOwner,
        status: m.status,
        permissionOverrides: m.permissionOverrides || { grant: [], revoke: [] },
      })),
    ...tokens,
  };
};

export const refresh = async (refreshToken) => {
  if (!refreshToken) throw new ApiError(401, 'Refresh token missing', 'UNAUTHORIZED');
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive', 'UNAUTHORIZED');
  return buildTokens(user);
};

export const me = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('companyId', 'name slug status logoUrl limits')
    .populate('roleId', 'name slug permissions isSystem');
  return {
    user: user.toSafeJSON(),
    memberships: memberships
      .filter((m) => m.companyId)
      .map((m) => ({
        id: m._id,
        company: m.companyId,
        role: m.roleId,
        isOwner: m.isOwner,
        status: m.status,
        permissionOverrides: m.permissionOverrides || { grant: [], revoke: [] },
      })),
  };
};

export const updateProfile = async (userId, { name, avatarUrl }) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  if (typeof name === 'string') user.name = name.trim();
  if (typeof avatarUrl === 'string') user.avatarUrl = avatarUrl.trim();

  await user.save();
  return { user: user.toSafeJSON() };
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new ApiError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { changed: true };
};

const isAdminLikeMembership = (m) => {
  if (!m) return false;
  if (m.isOwner) return true;
  const slug = m.roleId?.slug;
  return slug === 'owner' || slug === 'admin';
};

export const requestPasswordReset = async ({ email }) => {
  const normalized = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalized });

  // Always return generic success to avoid account enumeration.
  if (!user) return { requested: true };

  // Super admins: direct them to platform admin (no one above). We still record a SUPER_ADMIN request.
  if (user.platformRole === 'SUPER_ADMIN') {
    await PasswordResetRequest.findOneAndUpdate(
      { userId: user._id, targetType: 'SUPER_ADMIN', status: 'PENDING' },
      { $set: { email: user.email, name: user.name, targetType: 'SUPER_ADMIN', companyIds: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return { requested: true, target: 'SUPER_ADMIN' };
  }

  const memberships = await CompanyMember.find({ userId: user._id, status: 'ACTIVE' })
    .populate('roleId', 'name slug');

  if (!memberships.length) {
    // No company context; fall back to super admin request.
    await PasswordResetRequest.findOneAndUpdate(
      { userId: user._id, targetType: 'SUPER_ADMIN', status: 'PENDING' },
      { $set: { email: user.email, name: user.name, targetType: 'SUPER_ADMIN', companyIds: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return { requested: true, target: 'SUPER_ADMIN' };
  }

  const adminMemberships = memberships.filter(isAdminLikeMembership);
  const memberMemberships = memberships.filter((m) => !isAdminLikeMembership(m));

  // If user is admin/owner in any company (and request is for forgot password), route to super admin.
  if (adminMemberships.length > 0) {
    const companyIds = adminMemberships.map((m) => m.companyId).filter(Boolean);
    await PasswordResetRequest.findOneAndUpdate(
      { userId: user._id, targetType: 'SUPER_ADMIN', status: 'PENDING' },
      { $set: { email: user.email, name: user.name, targetType: 'SUPER_ADMIN', companyIds } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return { requested: true, target: 'SUPER_ADMIN' };
  }

  // Regular member: request goes to company admin(s) of their companies.
  const companyIds = memberMemberships.map((m) => m.companyId).filter(Boolean);
  await PasswordResetRequest.findOneAndUpdate(
    { userId: user._id, targetType: 'COMPANY_ADMIN', status: 'PENDING' },
    { $set: { email: user.email, name: user.name, targetType: 'COMPANY_ADMIN', companyIds } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return { requested: true, target: 'COMPANY_ADMIN' };
};
