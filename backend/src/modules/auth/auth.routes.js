import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { loginSchema, changePasswordSchema, forgotPasswordSchema, updateProfileSchema } from './auth.validators.js';
import * as controller from './auth.controller.js';

const router = Router();

router.post('/login', validate(loginSchema), controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.post('/forgot-password', validate(forgotPasswordSchema), controller.forgotPassword);
router.get('/me', authenticate, controller.me);
router.patch('/me', authenticate, validate(updateProfileSchema), controller.updateProfile);
router.patch('/me/password', authenticate, validate(changePasswordSchema), controller.changePassword);

export default router;
