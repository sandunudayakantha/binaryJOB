import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../../models/User.js';
import { Role } from '../../models/Role.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Company } from '../../models/Company.js';
import { PasswordResetRequest } from '../../models/PasswordResetRequest.js';
import { RefreshToken } from '../../models/RefreshToken.js';
import { isKnownPermission, isPermissionSubset, isWildcard, normalizePermissions } from '../../utils/permissions.js';

const memberPopulate = [
  { path: 'userId', select: 'name email platformRole isActive avatarUrl lastLoginAt' },
  { path: 'roleId', select: 'name slug permissions isSystem' },
];

const isActorPrivileged = (actorUser, actorMembership) =>
  actorUser?.platformRole === 'SUPER_ADMIN' || !!actorMembership?.isOwner;

// The effective permission set for a membership, used to decide what the actor
// may grant to others. Owners/super admins resolve to the wildcard.
const actorPermissions = (actorUser, actorMembership) => {
  if (actorUser?.platformRole === 'SUPER_ADMIN' || actorMembership?.isOwner) return ['*'];
  const base = actorMembership?.roleId?.permissions || [];
  const grants = actorMembership?.permissionOverrides?.grant || [];
  const revokes = new Set(actorMembership?.permissionOverrides?.revoke || []);
  return Array.from(new Set([...base, ...grants])).filter((p) => !revokes.has(p));
};

const assertValidPermissions = (permissions = []) => {
  for (const permission of permissions) {
    if (isWildcard(permission) || !isKnownPermission(permission)) {
      throw new ApiError(400, `Unknown permission: ${permission}`, 'INVALID_PERMISSION');
    }
  }
};

export const listMembers = async (companyId) => {
  return CompanyMember.find({ companyId })
    // Only expose the profile fields the members UI needs. Role/permission
    // details live on the membership itself.
    .populate('userId', 'name email avatarUrl')
    .populate('roleId', 'name slug permissions isSystem')
    .sort({ createdAt: -1 })
    .limit(500);
};

export const addMember = async (company, payload, actorUser, actorMembership) => {
  const actorPerms = actorPermissions(actorUser, actorMembership);
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const role = await Role.findOne({ _id: payload.roleId, companyId: company._id }).session(session);
    if (!role) throw new ApiError(400, 'Invalid role for this company', 'INVALID_ROLE');

    // Never allow an actor to assign a role that is stronger than their own.
    assertValidPermissions(role.permissions || []);
    if (!isPermissionSubset(role.permissions || [], actorPerms)) {
      throw new ApiError(403, 'You cannot assign a role with permissions you do not have', 'ROLE_ESCALATION');
    }
    if (['owner', 'admin'].includes(role.slug) && !(actorUser?.platformRole === 'SUPER_ADMIN' || actorMembership?.isOwner)) {
      throw new ApiError(403, 'Only company owners can assign owner/admin roles', 'ROLE_ESCALATION');
    }

    const activeCount = await CompanyMember.countDocuments({ companyId: company._id, status: 'ACTIVE' }).session(session);
    if (activeCount >= company.limits.maxUsers) {
      throw new ApiError(409, 'Company user limit reached', 'COMPANY_USER_LIMIT_REACHED');
    }

    const email = payload.email.toLowerCase().trim();
    let user = await User.findOne({ email }).session(session);
    if (!user) {
      if (!payload.password) throw new ApiError(400, 'Password is required for a new user', 'PASSWORD_REQUIRED');
      const passwordHash = await bcrypt.hash(payload.password, 10);
      [user] = await User.create([{
        name: payload.name.trim(),
        email,
        passwordHash,
        platformRole: 'USER',
        isActive: true,
        // The password was chosen by an admin, so require the user to replace it.
        mustChangePassword: true,
      }], { session });
    } else {
      // Platform super admins must never be pulled into tenant membership:
      // doing so would expose them to tenant-scoped password reset flows.
      if (user.platformRole === 'SUPER_ADMIN') {
        throw new ApiError(403, 'The platform super admin cannot be added to a company', 'SUPER_ADMIN_NOT_INVITABLE');
      }
      if (!user.isActive) {
        throw new ApiError(400, 'This user account is inactive. Contact a platform administrator.', 'USER_INACTIVE');
      }
    }

    const existing = await CompanyMember.findOne({ companyId: company._id, userId: user._id }).session(session);
    if (existing) throw new ApiError(409, 'User is already a member of this company', 'USER_ALREADY_COMPANY_MEMBER');

    const [member] = await CompanyMember.create([{
      companyId: company._id,
      userId: user._id,
      roleId: role._id,
      status: 'ACTIVE',
      isOwner: role.slug === 'owner',
      invitedBy: actorUser?._id,
      joinedAt: new Date(),
    }], { session });

    await session.commitTransaction();
    return CompanyMember.findById(member._id).populate(memberPopulate);
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

export const updateMember = async (company, memberId, payload, actorUser, actorMembership) => {
  const actorPrivileged = isActorPrivileged(actorUser, actorMembership);
  if (String(actorMembership?._id) === String(memberId)) {
    throw new ApiError(400, 'You cannot change your own membership', 'CANNOT_EDIT_SELF');
  }

  const member = await CompanyMember.findOne({ _id: memberId, companyId: company._id }).populate('roleId', 'name slug permissions');
  if (!member) throw new ApiError(404, 'Member not found', 'MEMBER_NOT_FOUND');

  const targetIsOwner = !!member.isOwner || member.roleId?.slug === 'owner';
  const wasOwner = !!member.isOwner;
  if (targetIsOwner && !actorPrivileged) {
    throw new ApiError(403, 'Only company owners can modify an owner', 'INSUFFICIENT_RANK');
  }
  if (['owner', 'admin'].includes(member.roleId?.slug) && !actorPrivileged) {
    throw new ApiError(403, 'Only company owners can modify an owner or admin', 'INSUFFICIENT_RANK');
  }

  const actorPerms = actorPermissions(actorUser, actorMembership);

  if (payload.roleId) {
    const role = await Role.findOne({ _id: payload.roleId, companyId: company._id });
    if (!role) throw new ApiError(400, 'Invalid role for this company', 'INVALID_ROLE');
    assertValidPermissions(role.permissions || []);
    if (!isPermissionSubset(role.permissions || [], actorPerms)) {
      throw new ApiError(403, 'You cannot assign a role with permissions you do not have', 'ROLE_ESCALATION');
    }
    if (['owner', 'admin'].includes(role.slug) && !actorPrivileged) {
      throw new ApiError(403, 'Only company owners can assign owner/admin roles', 'ROLE_ESCALATION');
    }
    member.roleId = role._id;
    // Owner status follows the owner role, and only a privileged actor may grant it.
    if (role.slug === 'owner') member.isOwner = true;
    else if (member.isOwner) member.isOwner = false;
  }

  if (payload.status) {
    if (payload.status === 'ACTIVE' && member.status !== 'ACTIVE') {
      const activeCount = await CompanyMember.countDocuments({ companyId: company._id, status: 'ACTIVE' });
      if (activeCount >= company.limits.maxUsers) {
        throw new ApiError(409, 'Company user limit reached', 'COMPANY_USER_LIMIT_REACHED');
      }
    }
    if (payload.status !== 'ACTIVE' && member.isOwner) {
      const otherOwners = await CompanyMember.countDocuments({ companyId: company._id, isOwner: true, status: 'ACTIVE', _id: { $ne: member._id } });
      if (otherOwners === 0) throw new ApiError(400, 'Company must have at least one active owner', 'LAST_OWNER');
    }
    member.status = payload.status;
  }

  if (payload.isOwner !== undefined) {
    if (!actorPrivileged) {
      throw new ApiError(403, 'Only company owners can change owner status', 'ROLE_ESCALATION');
    }
    if (member.isOwner && payload.isOwner === false) {
      const otherOwners = await CompanyMember.countDocuments({ companyId: company._id, isOwner: true, status: 'ACTIVE', _id: { $ne: member._id } });
      if (otherOwners === 0) throw new ApiError(400, 'Company must have at least one active owner', 'LAST_OWNER');
    }
    member.isOwner = payload.isOwner;
  }

  // Changing role away from Owner (or clearing isOwner) must never leave the
  // company without an active owner.
  if (wasOwner && !member.isOwner) {
    const otherOwners = await CompanyMember.countDocuments({
      companyId: company._id,
      isOwner: true,
      status: 'ACTIVE',
      _id: { $ne: member._id },
    });
    if (otherOwners === 0) throw new ApiError(400, 'Company must have at least one active owner', 'LAST_OWNER');
  }

  if (payload.permissionOverrides) {
    const grant = normalizePermissions(payload.permissionOverrides.grant || []);
    const revoke = normalizePermissions(payload.permissionOverrides.revoke || []);
    assertValidPermissions(payload.permissionOverrides.grant || []);
    assertValidPermissions(payload.permissionOverrides.revoke || []);
    // An actor may only grant permissions they hold themselves.
    if (!isPermissionSubset(grant, actorPerms)) {
      throw new ApiError(403, 'You cannot grant permissions you do not have', 'PERMISSION_ESCALATION');
    }
    member.permissionOverrides = { grant, revoke };
  }

  await member.save();
  return CompanyMember.findById(member._id).populate(memberPopulate);
};

export const resetMemberPassword = async (company, memberId, actorUser, newPassword) => {
  const member = await CompanyMember.findOne({ _id: memberId, companyId: company._id }).populate('roleId', 'slug name');
  if (!member) throw new ApiError(404, 'Member not found', 'MEMBER_NOT_FOUND');

  if (String(member.userId) === String(actorUser?._id)) {
    throw new ApiError(400, 'Use your profile page to change your own password', 'CANNOT_RESET_SELF');
  }

  const targetIsAdminLike = !!member.isOwner || ['owner', 'admin'].includes(member.roleId?.slug);
  if (targetIsAdminLike) {
    throw new ApiError(403, 'Admin/owner passwords can only be reset by a super admin', 'ADMIN_PASSWORD_RESET_REQUIRES_SUPER_ADMIN');
  }

  const user = await User.findById(member.userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  if (user.platformRole === 'SUPER_ADMIN') {
    throw new ApiError(403, 'The platform super admin password cannot be reset from a company', 'SUPER_ADMIN_PROTECTED');
  }

  // Cross-tenant protection: a company admin may only set the password for a
  // user whose global identity is scoped to this company. Otherwise they could
  // take over the same account in another company (or the platform).
  const memberships = await CompanyMember.find({ userId: user._id }).select('companyId');
  const otherCompanies = memberships.filter((m) => String(m.companyId) !== String(company._id));
  if (otherCompanies.length > 0) {
    throw new ApiError(
      403,
      'This user belongs to other companies. Ask them to request a reset; it can be approved by a platform administrator.',
      'CROSS_TENANT_PASSWORD_RESET'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = true;
  // Invalidate every existing session for this user.
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  await PasswordResetRequest.updateMany(
    { userId: user._id, targetType: 'COMPANY_ADMIN', status: 'PENDING', companyIds: company._id },
    { $set: { status: 'RESOLVED', resolvedBy: actorUser?._id, resolvedAt: new Date(), resolutionNote: 'Password reset by company admin' } }
  );

  return { reset: true, userId: String(user._id) };
};

export const listPasswordResetRequests = async (companyId, status = 'PENDING') => {
  const filter = { targetType: 'COMPANY_ADMIN', companyIds: companyId };
  if (status) filter.status = status;
  return PasswordResetRequest.find(filter)
    .populate('userId', 'name email platformRole isActive')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
};

const RESET_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;

export const handlePasswordResetRequest = async (company, requestId, actorUser, { action, note }) => {
  const reqDoc = await PasswordResetRequest.findOne({ _id: requestId, targetType: 'COMPANY_ADMIN', companyIds: company._id });
  if (!reqDoc) throw new ApiError(404, 'Password reset request not found', 'RESET_REQUEST_NOT_FOUND');
  if (reqDoc.status !== 'PENDING') return reqDoc;

  // Reset requests expire after 24 hours to avoid indefinite takeover windows.
  if (Date.now() - new Date(reqDoc.createdAt).getTime() > RESET_REQUEST_TTL_MS) {
    reqDoc.status = 'REJECTED';
    reqDoc.resolvedBy = actorUser?._id;
    reqDoc.resolvedAt = new Date();
    reqDoc.resolutionNote = 'Expired';
    await reqDoc.save();
    throw new ApiError(400, 'This reset request has expired. Ask the user to submit a new request.', 'RESET_REQUEST_EXPIRED');
  }

  if (action === 'reject') {
    reqDoc.status = 'REJECTED';
    reqDoc.resolvedBy = actorUser?._id;
    reqDoc.resolvedAt = new Date();
    reqDoc.resolutionNote = note || 'Rejected by company admin';
    await reqDoc.save();
    return reqDoc;
  }

  reqDoc.status = 'RESOLVED';
  reqDoc.resolvedBy = actorUser?._id;
  reqDoc.resolvedAt = new Date();
  reqDoc.resolutionNote = note || 'Marked resolved by company admin';
  await reqDoc.save();
  return reqDoc;
};

export const listCompanyRoles = async (companyId) => Role.find({ companyId }).sort({ isSystem: -1, name: 1 });
