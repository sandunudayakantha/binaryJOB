import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../../models/User.js';
import { Role } from '../../models/Role.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Company } from '../../models/Company.js';
import { PasswordResetRequest } from '../../models/PasswordResetRequest.js';

export const listMembers = async (companyId) => {
  return CompanyMember.find({ companyId })
    .populate('userId', 'name email platformRole isActive avatarUrl lastLoginAt')
    .populate('roleId', 'name slug permissions isSystem')
    .sort({ createdAt: -1 });
};

export const addMember = async (company, payload, actorUserId) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const role = await Role.findOne({ _id: payload.roleId, companyId: company._id }).session(session);
    if (!role) throw new ApiError(400, 'Invalid role for this company', 'INVALID_ROLE');

    const activeCount = await CompanyMember.countDocuments({ companyId: company._id, status: 'ACTIVE' }).session(session);
    if (activeCount >= company.limits.maxUsers) {
      throw new ApiError(409, 'Company user limit reached', 'COMPANY_USER_LIMIT_REACHED');
    }

    const email = payload.email.toLowerCase().trim();
    let user = await User.findOne({ email }).session(session);
    if (!user) {
      if (!payload.password) throw new ApiError(400, 'Password is required for a new user', 'PASSWORD_REQUIRED');
      const passwordHash = await bcrypt.hash(payload.password, 10);
      [user] = await User.create([{ name: payload.name.trim(), email, passwordHash, platformRole: 'USER', isActive: true }], { session });
    } else {
      // Update name if provided? keep existing; ensure active
      if (!user.isActive) {
        // don't auto-reactivate global user; but allow membership creation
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
      invitedBy: actorUserId,
      joinedAt: new Date(),
    }], { session });

    await session.commitTransaction();
    return CompanyMember.findById(member._id).populate('userId', 'name email platformRole isActive').populate('roleId', 'name slug permissions isSystem');
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

export const updateMember = async (company, memberId, payload) => {
  const member = await CompanyMember.findOne({ _id: memberId, companyId: company._id });
  if (!member) throw new ApiError(404, 'Member not found', 'MEMBER_NOT_FOUND');

  if (payload.roleId) {
    const role = await Role.findOne({ _id: payload.roleId, companyId: company._id });
    if (!role) throw new ApiError(400, 'Invalid role for this company', 'INVALID_ROLE');
    member.roleId = role._id;
    // keep isOwner in sync for owner role, but allow explicit override only carefully
    if (role.slug === 'owner') member.isOwner = true;
    if (role.slug !== 'owner' && member.isOwner && payload.isOwner === undefined) {
      // if demoting owner role, require explicit isOwner false? keep simple
    }
  }

  if (payload.status) {
    if (payload.status === 'ACTIVE' && member.status !== 'ACTIVE') {
      const activeCount = await CompanyMember.countDocuments({ companyId: company._id, status: 'ACTIVE' });
      if (activeCount >= company.limits.maxUsers) {
        throw new ApiError(409, 'Company user limit reached', 'COMPANY_USER_LIMIT_REACHED');
      }
    }
    // prevent deactivating last owner
    if (payload.status !== 'ACTIVE' && member.isOwner) {
      const otherOwners = await CompanyMember.countDocuments({ companyId: company._id, isOwner: true, status: 'ACTIVE', _id: { $ne: member._id } });
      if (otherOwners === 0) throw new ApiError(400, 'Company must have at least one active owner', 'LAST_OWNER');
    }
    member.status = payload.status;
  }

  if (payload.isOwner !== undefined) {
    if (member.isOwner && payload.isOwner === false) {
      const otherOwners = await CompanyMember.countDocuments({ companyId: company._id, isOwner: true, status: 'ACTIVE', _id: { $ne: member._id } });
      if (otherOwners === 0) throw new ApiError(400, 'Company must have at least one active owner', 'LAST_OWNER');
    }
    member.isOwner = payload.isOwner;
  }

  if (payload.permissionOverrides) {
    member.permissionOverrides = {
      grant: Array.from(new Set(payload.permissionOverrides.grant || [])),
      revoke: Array.from(new Set(payload.permissionOverrides.revoke || [])),
    };
  }

  await member.save();
  return CompanyMember.findById(member._id).populate('userId', 'name email platformRole isActive').populate('roleId', 'name slug permissions isSystem');
};

export const resetMemberPassword = async (company, memberId, actorUser, newPassword) => {
  const member = await CompanyMember.findOne({ _id: memberId, companyId: company._id }).populate('roleId', 'slug name');
  if (!member) throw new ApiError(404, 'Member not found', 'MEMBER_NOT_FOUND');

  const targetIsAdminLike = !!member.isOwner || ['owner', 'admin'].includes(member.roleId?.slug);
  if (targetIsAdminLike) {
    throw new ApiError(403, 'Admin/owner passwords can only be reset by a super admin', 'ADMIN_PASSWORD_RESET_REQUIRES_SUPER_ADMIN');
  }

  const user = await User.findById(member.userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  // Resolve any pending company-admin reset request for this user for this company.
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

export const handlePasswordResetRequest = async (company, requestId, actorUser, { action, note }) => {
  const reqDoc = await PasswordResetRequest.findOne({ _id: requestId, targetType: 'COMPANY_ADMIN', companyIds: company._id });
  if (!reqDoc) throw new ApiError(404, 'Password reset request not found', 'RESET_REQUEST_NOT_FOUND');
  if (reqDoc.status !== 'PENDING') return reqDoc;

  if (action === 'reject') {
    reqDoc.status = 'REJECTED';
    reqDoc.resolvedBy = actorUser?._id;
    reqDoc.resolvedAt = new Date();
    reqDoc.resolutionNote = note || 'Rejected by company admin';
    await reqDoc.save();
    return reqDoc;
  }

  // "resolve" without password change is not enough; admins should use reset endpoint.
  reqDoc.status = 'RESOLVED';
  reqDoc.resolvedBy = actorUser?._id;
  reqDoc.resolvedAt = new Date();
  reqDoc.resolutionNote = note || 'Marked resolved by company admin';
  await reqDoc.save();
  return reqDoc;
};

export const listCompanyRoles = async (companyId) => Role.find({ companyId }).sort({ isSystem: -1, name: 1 });
