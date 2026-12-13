import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Company } from '../models/Company.js';
import { CompanyMember } from '../models/CompanyMember.js';
import { Role } from '../models/Role.js';
import { normalizePermissions } from '../utils/permissions.js';

export const resolveCompanyContext = asyncHandler(async (req, res, next) => {
  if (req.user?.mustChangePassword) {
    throw new ApiError(403, 'You must change your password before continuing', 'PASSWORD_CHANGE_REQUIRED');
  }
  const companyId = req.params.companyId || req.body.companyId || req.query.companyId;
  if (!companyId) throw new ApiError(400, 'Company context is required', 'COMPANY_CONTEXT_REQUIRED');

  const company = await Company.findById(companyId);
  if (!company) throw new ApiError(404, 'Company not found', 'COMPANY_NOT_FOUND');

  // Super admin can access company context for platform operations, but tenant routes usually require membership.
  if (req.user.platformRole === 'SUPER_ADMIN') {
    req.company = company;
    req.membership = null;
    req.permissions = ['*'];
    return next();
  }

  const membership = await CompanyMember.findOne({ companyId: company._id, userId: req.user._id, status: 'ACTIVE' }).populate('roleId');
  if (!membership) throw new ApiError(403, 'You are not a member of this company', 'NOT_COMPANY_MEMBER');
  if (company.status !== 'ACTIVE') throw new ApiError(403, 'Company is inactive', 'COMPANY_INACTIVE');

  const role = membership.roleId;
  const basePermissions = membership.isOwner ? ['*'] : normalizePermissions(role?.permissions || []);
  // Overrides are validated at write time; normalize again so legacy/unknown values
  // (including the internal wildcard sentinel) can never widen access.
  const grants = normalizePermissions(membership.permissionOverrides?.grant || []);
  const revokes = new Set(normalizePermissions(membership.permissionOverrides?.revoke || []));
  const merged = Array.from(new Set([...basePermissions, ...grants])).filter((p) => !revokes.has(p));
  const permissions = basePermissions.includes('*') ? ['*'] : merged;

  req.company = company;
  req.membership = membership;
  req.rolePermissions = basePermissions;
  req.permissions = permissions;
  next();
});

export const requireCompanyActive = (req, res, next) => {
  if (!req.company) return next(new ApiError(500, 'Company context missing', 'COMPANY_CONTEXT_MISSING'));
  if (req.company.status !== 'ACTIVE' && req.user?.platformRole !== 'SUPER_ADMIN') {
    return next(new ApiError(403, 'Company is inactive', 'COMPANY_INACTIVE'));
  }
  next();
};

export const requirePermission = (...required) => (req, res, next) => {
  if (req.user?.platformRole === 'SUPER_ADMIN') return next();
  const perms = req.permissions || [];
  if (perms.includes('*')) return next();
  const ok = required.some((p) => perms.includes(p));
  if (!ok) return next(new ApiError(403, 'Insufficient permissions', 'FORBIDDEN'));
  next();
};
