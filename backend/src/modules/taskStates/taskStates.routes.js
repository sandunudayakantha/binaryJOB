import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { validate } from '../../middleware/validate.js';
import { PERMISSIONS } from '../../utils/permissions.js';
import * as controller from './taskStates.controller.js';
import { createStateSchema, updateStateSchema, reorderSchema } from './taskStates.validators.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);
const idSchema = z.object({ params: z.object({ companyId: z.string().min(1), stateId: z.string().min(1) }) });

// Allow task state reads for project/task screens without granting Workflow admin page access
router.get('/', requirePermission(PERMISSIONS.WORKFLOW_READ, PERMISSIONS.WORKFLOW_WRITE, PERMISSIONS.PROJECTS_READ, PERMISSIONS.TASKS_READ), controller.listStates);
router.post('/', validate(createStateSchema), requirePermission(PERMISSIONS.WORKFLOW_WRITE), controller.createState);
router.post('/seed-defaults', requirePermission(PERMISSIONS.WORKFLOW_WRITE), controller.seedDefaultStates);
router.patch('/reorder', validate(reorderSchema), requirePermission(PERMISSIONS.WORKFLOW_WRITE), controller.reorderStates);
router.patch('/:stateId', validate(updateStateSchema), requirePermission(PERMISSIONS.WORKFLOW_WRITE), controller.updateState);
router.delete('/:stateId', validate(idSchema), requirePermission(PERMISSIONS.WORKFLOW_WRITE), controller.deleteState);

export default router;
