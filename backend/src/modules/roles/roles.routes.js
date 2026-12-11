import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { validate } from '../../middleware/validate.js';
import { PERMISSIONS } from '../../utils/permissions.js';
import * as controller from './roles.controller.js';
import { createRoleSchema, updateRoleSchema } from './roles.validators.js';
import { z } from 'zod';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);
const idSchema = z.object({ params: z.object({ companyId: z.string().min(1), roleId: z.string().min(1) }) });

router.get('/', requirePermission(PERMISSIONS.ROLES_READ), controller.listRoles);
router.post('/', validate(createRoleSchema), requirePermission(PERMISSIONS.ROLES_WRITE), controller.createRole);
router.patch('/:roleId', validate(updateRoleSchema), requirePermission(PERMISSIONS.ROLES_WRITE), controller.updateRole);
router.delete('/:roleId', validate(idSchema), requirePermission(PERMISSIONS.ROLES_WRITE), controller.deleteRole);

export default router;
