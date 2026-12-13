import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { requireProjectAccess } from '../../middleware/projectAccess.js';
import { requireProjectManager } from '../../middleware/projectRole.js';
import { validate } from '../../middleware/validate.js';
import { PERMISSIONS } from '../../utils/permissions.js';
import * as controller from './projects.controller.js';
import { createProjectSchema, updateProjectSchema, projectParamSchema, addProjectMemberSchema, updateProjectMemberSchema } from './projects.validators.js';
import { z } from 'zod';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

router.get('/', requirePermission(PERMISSIONS.PROJECTS_READ), controller.listProjects);
router.post('/', validate(createProjectSchema), requirePermission(PERMISSIONS.PROJECTS_CREATE), controller.createProject);
router.get('/:projectId', validate(projectParamSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_READ), controller.getProject);
router.patch('/:projectId', validate(updateProjectSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_UPDATE), controller.updateProject);
router.delete('/:projectId', validate(projectParamSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_DELETE), controller.deleteProject);

router.get('/:projectId/members', validate(projectParamSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_READ), controller.listProjectMembers);
router.post('/:projectId/members', validate(addProjectMemberSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_MEMBERS), requireProjectManager(), controller.addProjectMember);
router.patch('/:projectId/members/:userId', validate(updateProjectMemberSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_MEMBERS), requireProjectManager(), controller.updateProjectMember);
const removeMemberSchema = z.object({ params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1), userId: z.string().min(1) }) });
router.delete('/:projectId/members/:userId', validate(removeMemberSchema), requireProjectAccess(), requirePermission(PERMISSIONS.PROJECTS_MEMBERS), requireProjectManager(), controller.removeProjectMember);

export default router;
