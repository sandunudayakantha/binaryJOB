import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './members.controller.js';
import { addMemberSchema, updateMemberSchema, companyParam } from './members.validators.js';
import { PERMISSIONS } from '../../utils/permissions.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

router.get('/', validate(companyParam), requirePermission(PERMISSIONS.MEMBERS_READ), controller.listMembers);
router.post('/', validate(addMemberSchema), requirePermission(PERMISSIONS.MEMBERS_INVITE), controller.addMember);
router.patch('/:memberId', validate(updateMemberSchema), requirePermission(PERMISSIONS.MEMBERS_UPDATE), controller.updateMember);

export default router;
