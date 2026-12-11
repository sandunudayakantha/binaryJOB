import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { ProjectMember } from '../models/ProjectMember.js';

export const requireTaskAccess = ({ allowCompanyAdmin = true } = {}) => asyncHandler(async (req, res, next) => {
  const taskId = req.params.taskId;
  if (!taskId) throw new ApiError(400, 'Task ID is required', 'TASK_ID_REQUIRED');
  const task = await Task.findOne({ _id: taskId, companyId: req.company._id });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');

  const project = await Project.findOne({ _id: task.projectId, companyId: req.company._id });
  if (!project) throw new ApiError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  if (req.user.platformRole === 'SUPER_ADMIN') {
    req.task = task; req.project = project; return next();
  }
  if (allowCompanyAdmin && (req.membership?.isOwner || (req.permissions || []).includes('*'))) {
    req.task = task; req.project = project; return next();
  }

  const pm = await ProjectMember.findOne({ projectId: project._id, userId: req.user._id, companyId: req.company._id });
  if (!pm) throw new ApiError(403, 'You do not have access to this project', 'NO_PROJECT_ACCESS');
  req.task = task; req.project = project; req.projectMembership = pm;
  next();
});
