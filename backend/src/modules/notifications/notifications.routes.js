import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext } from '../../middleware/companyContext.js';
import * as controller from './notifications.controller.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

router.get('/', controller.listNotifications);
router.get('/unread-count', controller.unreadCount);
router.patch('/:notificationId/read', controller.markNotificationRead);
router.post('/read-all', controller.markAllNotificationsRead);

export default router;
