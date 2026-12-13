import { Router } from 'express';
import { authenticate, requireSuperAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './platform.controller.js';
import { createCompanySchema, updateCompanySchema, companyStatusSchema, companyIdParamSchema, listPasswordResetRequestsSchema, handlePasswordResetRequestSchema, resetUserPasswordSchema } from './platform.validators.js';

const router = Router();
router.use(authenticate, requireSuperAdmin);

router.get('/stats', controller.getStats);
router.post('/companies', validate(createCompanySchema), controller.createCompany);
router.get('/companies', controller.listCompanies);
router.get('/companies/:id', validate(companyIdParamSchema), controller.getCompany);
router.patch('/companies/:id', validate(updateCompanySchema), controller.updateCompany);
router.patch('/companies/:id/status', validate(companyStatusSchema), controller.setCompanyStatus);

router.get('/password-reset-requests', validate(listPasswordResetRequestsSchema), controller.listPasswordResetRequests);
router.patch('/password-reset-requests/:requestId', validate(handlePasswordResetRequestSchema), controller.handlePasswordResetRequest);
router.post('/users/:userId/reset-password', validate(resetUserPasswordSchema), controller.resetUserPassword);

export default router;
