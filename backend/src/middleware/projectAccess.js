import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Project } from '../models/Project.js';
import { ProjectMember } from '../models/ProjectMember.js';

export const requireProjectAccess = ({ allowCompanyAdmin = true } = {}) => asyncHandler(async (req, res, next) => {
  const projectId = req.params.projectId || req.params.id;
  if (!projectId) throw new ApiError(400, 'Project ID is required', 'PROJECT_ID_REQUIRED');

  const project = await Project.findOne({ _id: projectId, companyId: req.company._id });
  if (!project) throw new ApiError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  // Super admin or company owner/admin can access
  if (req.user.platformRole === 'SUPER_ADMIN') {
    req.project = project;
    req.projectMembership = null;
    return next();
  }

  if (allowCompanyAdmin && (req.membership?.isOwner || (req.permissions || []).includes('*'))) {
    req.project = project;
    req.projectMembership = null;
    return next();
  }

  const pm = await ProjectMember.findOne({ projectId: project._id, userId: req.user._id, companyId: req.company._id });
  if (!pm) throw new ApiError(403, 'You do not have access to this project', 'NO_PROJECT_ACCESS');
  req.project = project;
  req.projectMembership = pm;
  next();
});
