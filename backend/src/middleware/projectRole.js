import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Enforce ProjectMember.projectRole for project-management actions. Company
// owners/super admins bypass this (they can manage every project). Regular
// members must hold OWNER or MANAGER on the project to manage its membership.
export const requireProjectManager = ({ allowCompanyAdmin = true } = {}) => asyncHandler(async (req, res, next) => {
  if (req.user?.platformRole === 'SUPER_ADMIN') return next();
  if (allowCompanyAdmin && req.membership?.isOwner) return next();

  const projectMembership = req.projectMembership;
  if (!projectMembership) {
    // Company admins who are not explicit project members still manage projects.
    if ((req.permissions || []).includes('*')) return next();
    throw new ApiError(403, 'You do not have access to this project', 'NO_PROJECT_ACCESS');
  }

  if (!['OWNER', 'MANAGER'].includes(projectMembership.projectRole)) {
    throw new ApiError(403, 'Only project owners or managers can manage project membership', 'PROJECT_MANAGER_REQUIRED');
  }
  next();
});
