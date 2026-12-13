import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import { slugify } from '../../utils/slug.js';
import { Company } from '../../models/Company.js';
import { User } from '../../models/User.js';
import { Role } from '../../models/Role.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { TaskState } from '../../models/TaskState.js';
import { Project } from '../../models/Project.js';
import { Task } from '../../models/Task.js';
import { RefreshToken } from '../../models/RefreshToken.js';
import { DEFAULT_ROLE_PERMISSIONS } from '../../utils/permissions.js';
import { PasswordResetRequest } from '../../models/PasswordResetRequest.js';

const ensureUniqueSlug = async (base, excludeId = null) => {
  let slug = slugify(base);
  if (!slug) slug = 'company';
  let candidate = slug;
  let i = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await Company.findOne({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }).select('_id');
    if (!existing) return candidate;
    i += 1;
    candidate = `${slug}-${i}`;
  }
};

const defaultStates = (companyId) => [
  { companyId, name: 'To Do', key: 'todo', color: '#64748b', order: 0, isDefault: true, isTerminal: false },
  { companyId, name: 'In Progress', key: 'in_progress', color: '#3b82f6', order: 1, isDefault: false, isTerminal: false },
  { companyId, name: 'In Review', key: 'in_review', color: '#f59e0b', order: 2, isDefault: false, isTerminal: false },
  { companyId, name: 'Done', key: 'done', color: '#10b981', order: 3, isDefault: false, isTerminal: true },
];

export const createCompany = async (payload, actorUserId) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const slug = await ensureUniqueSlug(payload.slug || payload.name);
    const [company] = await Company.create([
      {
        name: payload.name.trim(),
        slug,
        contactEmail: payload.contactEmail || '',
        limits: payload.limits,
        createdBy: actorUserId,
        status: 'ACTIVE',
      },
    ], { session });

    const roles = await Role.create([
      { companyId: company._id, name: 'Owner', slug: 'owner', permissions: DEFAULT_ROLE_PERMISSIONS.owner, isSystem: true },
      { companyId: company._id, name: 'Admin', slug: 'admin', permissions: DEFAULT_ROLE_PERMISSIONS.admin, isSystem: true },
      { companyId: company._id, name: 'Member', slug: 'member', permissions: DEFAULT_ROLE_PERMISSIONS.member, isSystem: true },
    ], { session, ordered: true });
    const ownerRole = roles.find((r) => r.slug === 'owner');

    await TaskState.create(defaultStates(company._id), { session, ordered: true });

    const email = payload.owner.email.toLowerCase().trim();
    let ownerUser = await User.findOne({ email }).session(session);
    if (!ownerUser) {
      const passwordHash = await bcrypt.hash(payload.owner.password, 10);
      [ownerUser] = await User.create([
        {
          name: payload.owner.name.trim(),
          email,
          passwordHash,
          platformRole: 'USER',
          isActive: true,
          mustChangePassword: true,
        },
      ], { session });
    } else {
      // Never silently overwrite the password of an existing global identity:
      // that would let company creation act as an account takeover primitive.
      if (ownerUser.platformRole === 'SUPER_ADMIN') {
        throw new ApiError(400, 'The platform super admin cannot be a company owner', 'SUPER_ADMIN_PROTECTED');
      }
      const alreadyMember = await CompanyMember.findOne({ companyId: company._id, userId: ownerUser._id }).session(session);
      if (alreadyMember) throw new ApiError(409, 'Owner is already a member of this company', 'USER_ALREADY_COMPANY_MEMBER');
    }

    await CompanyMember.create([
      { companyId: company._id, userId: ownerUser._id, roleId: ownerRole._id, status: 'ACTIVE', isOwner: true, invitedBy: actorUserId, joinedAt: new Date() },
    ], { session });

    await session.commitTransaction();
    return { company, owner: ownerUser.toSafeJSON() };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

export const listCompanies = async () => {
  const companies = await Company.find().sort({ createdAt: -1 }).lean();
  const companyIds = companies.map((c) => c._id);
  const [memberCounts, projectCounts] = await Promise.all([
    CompanyMember.aggregate([
      { $match: { companyId: { $in: companyIds }, status: 'ACTIVE' } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]),
    Project.aggregate([
      { $match: { companyId: { $in: companyIds }, status: 'ACTIVE' } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]),
  ]);
  const membersMap = new Map(memberCounts.map((m) => [String(m._id), m.count]));
  const projectsMap = new Map(projectCounts.map((p) => [String(p._id), p.count]));
  return companies.map((c) => ({
    ...c,
    usage: {
      users: membersMap.get(String(c._id)) || 0,
      projects: projectsMap.get(String(c._id)) || 0,
    },
  }));
};

export const getCompany = async (id) => {
  const company = await Company.findById(id);
  if (!company) throw new ApiError(404, 'Company not found', 'COMPANY_NOT_FOUND');
  const [users, projects] = await Promise.all([
    CompanyMember.countDocuments({ companyId: id, status: 'ACTIVE' }),
    Project.countDocuments({ companyId: id, status: 'ACTIVE' }),
  ]);
  return { ...company.toObject(), usage: { users, projects } };
};

export const updateCompany = async (id, payload) => {
  const company = await Company.findById(id);
  if (!company) throw new ApiError(404, 'Company not found', 'COMPANY_NOT_FOUND');
  if (payload.name) company.name = payload.name.trim();
  if (payload.slug) company.slug = await ensureUniqueSlug(payload.slug, company._id);
  if (payload.contactEmail !== undefined) company.contactEmail = payload.contactEmail;
  if (payload.limits) {
    company.limits = { ...company.limits.toObject(), ...payload.limits };
  }
  await company.save();
  return company;
};

export const setCompanyStatus = async (id, status) => {
  const company = await Company.findById(id);
  if (!company) throw new ApiError(404, 'Company not found', 'COMPANY_NOT_FOUND');
  company.status = status;
  await company.save();
  return company;
};

export const getPlatformStats = async () => {
  const [companiesTotal, companiesActive, companiesInactive, usersTotal, activeMembers, projectsTotal, tasksTotal] = await Promise.all([
    Company.countDocuments(),
    Company.countDocuments({ status: 'ACTIVE' }),
    Company.countDocuments({ status: 'INACTIVE' }),
    User.countDocuments({ platformRole: 'USER' }),
    CompanyMember.countDocuments({ status: 'ACTIVE' }),
    Project.countDocuments(),
    Task.countDocuments(),
  ]);
  const recentCompanies = await Company.find().sort({ createdAt: -1 }).limit(5).select('name slug status createdAt limits');
  return {
    companies: { total: companiesTotal, active: companiesActive, inactive: companiesInactive },
    users: { total: usersTotal, activeMemberships: activeMembers },
    projects: { total: projectsTotal },
    tasks: { total: tasksTotal },
    recentCompanies,
  };
};

export const listPasswordResetRequests = async (status = 'PENDING') => {
  const filter = { targetType: 'SUPER_ADMIN' };
  if (status) filter.status = status;
  return PasswordResetRequest.find(filter)
    .populate('userId', 'name email platformRole isActive')
    .populate('companyIds', 'name slug')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
};

const RESET_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;

export const handlePasswordResetRequest = async (requestId, actorUser, { action, note }) => {
  const reqDoc = await PasswordResetRequest.findOne({ _id: requestId, targetType: 'SUPER_ADMIN' });
  if (!reqDoc) throw new ApiError(404, 'Password reset request not found', 'RESET_REQUEST_NOT_FOUND');
  if (reqDoc.status !== 'PENDING') return reqDoc;

  if (Date.now() - new Date(reqDoc.createdAt).getTime() > RESET_REQUEST_TTL_MS) {
    reqDoc.status = 'REJECTED';
    reqDoc.resolvedBy = actorUser?._id;
    reqDoc.resolvedAt = new Date();
    reqDoc.resolutionNote = 'Expired';
    await reqDoc.save();
    throw new ApiError(400, 'This reset request has expired. Ask the user to submit a new request.', 'RESET_REQUEST_EXPIRED');
  }

  reqDoc.status = action === 'reject' ? 'REJECTED' : 'RESOLVED';
  reqDoc.resolvedBy = actorUser?._id;
  reqDoc.resolvedAt = new Date();
  reqDoc.resolutionNote = note || (action === 'reject' ? 'Rejected by super admin' : 'Marked resolved by super admin');
  await reqDoc.save();
  return reqDoc;
};

export const resetUserPassword = async (userId, actorUser, newPassword) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = true;
  // Invalidate every existing session for the user (all devices/companies).
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  await PasswordResetRequest.updateMany(
    { userId: user._id, targetType: 'SUPER_ADMIN', status: 'PENDING' },
    { $set: { status: 'RESOLVED', resolvedBy: actorUser?._id, resolvedAt: new Date(), resolutionNote: 'Password reset by super admin' } }
  );

  return { reset: true, userId: String(user._id) };
};
