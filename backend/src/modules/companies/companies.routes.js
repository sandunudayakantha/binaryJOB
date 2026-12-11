import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { Project } from '../../models/Project.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Task } from '../../models/Task.js';
import { PERMISSIONS } from '../../utils/permissions.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

router.get('/', asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ data: { company: req.company, membership: req.membership, permissions: req.permissions } }));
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
