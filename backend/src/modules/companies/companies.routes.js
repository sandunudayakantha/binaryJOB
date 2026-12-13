import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { Project } from '../../models/Project.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Task } from '../../models/Task.js';
import { TaskActivity } from '../../models/TaskActivity.js';
import { PERMISSIONS } from '../../utils/permissions.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

const canViewCompanyActivity = (req) => (
  req.user?.platformRole === 'SUPER_ADMIN'
  || !!req.membership?.isOwner
  || (req.permissions || []).includes('*')
  || ['owner', 'admin'].includes(req.membership?.roleId?.slug)
);

router.get('/', asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ data: { company: req.company, membership: req.membership, permissions: req.permissions } }));
}));

router.get('/activity', requirePermission(PERMISSIONS.COMPANY_READ), asyncHandler(async (req, res) => {
  if (!canViewCompanyActivity(req)) {
    throw new ApiError(403, 'Only company owners and admins can view company activity', 'FORBIDDEN_COMPANY_ACTIVITY');
  }

  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 20;

  const activity = await TaskActivity.find({ companyId: req.company._id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('actorId', 'name email avatarUrl')
    .populate('projectId', 'name key')
    .populate('taskId', 'title')
    .populate('fromStateId', 'name color')
    .populate('toStateId', 'name color')
    .lean();

  res.json(new ApiResponse({ data: activity }));
}));

router.get('/stats', requirePermission(PERMISSIONS.COMPANY_READ), asyncHandler(async (req, res) => {
  const companyId = req.company._id;
  const [members, projects, tasks, tasksByState] = await Promise.all([
    CompanyMember.countDocuments({ companyId, status: 'ACTIVE' }),
    Project.countDocuments({ companyId, status: 'ACTIVE' }),
    Task.countDocuments({ companyId }),
    Task.aggregate([
      { $match: { companyId } },
      { $group: { _id: '$stateId', count: { $sum: 1 } } },
    ]),
  ]);
  res.json(new ApiResponse({ data: { members, projects, tasks, tasksByState } }));
}));

export default router;
