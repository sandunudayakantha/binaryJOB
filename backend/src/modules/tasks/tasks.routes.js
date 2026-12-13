import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { resolveCompanyContext, requirePermission } from '../../middleware/companyContext.js';
import { requireProjectAccess } from '../../middleware/projectAccess.js';
import { requireTaskAccess } from '../../middleware/taskAccess.js';
import { validate } from '../../middleware/validate.js';
import { uploadImages } from '../../middleware/upload.js';
import { validateUploadedImages } from '../../middleware/validateUpload.js';
import { PERMISSIONS } from '../../utils/permissions.js';
import * as controller from './tasks.controller.js';
import { createTaskSchema, listTasksSchema, taskParamSchema, updateTaskSchema, changeStateSchema, addNoteSchema } from './tasks.validators.js';

const router = Router({ mergeParams: true });
router.use(authenticate, resolveCompanyContext);

router.get('/tasks/my', requirePermission(PERMISSIONS.TASKS_READ), controller.listMyTasks);

router.post('/projects/:projectId/tasks', requireProjectAccess(), requirePermission(PERMISSIONS.TASKS_CREATE), uploadImages.array('attachments', 5), validateUploadedImages, controller.createTask);
router.get('/projects/:projectId/tasks', validate(listTasksSchema), requireProjectAccess(), requirePermission(PERMISSIONS.TASKS_READ), controller.listTasks);

router.get('/tasks/:taskId', validate(taskParamSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_READ), controller.getTask);
router.patch('/tasks/:taskId', validate(updateTaskSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_ASSIGN), controller.updateTask);
router.patch('/tasks/:taskId/state', validate(changeStateSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_CHANGE_STATE), controller.changeTaskState);
router.post('/tasks/:taskId/notes', validate(addNoteSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_COMMENT), controller.addNote);
router.post('/tasks/:taskId/attachments', validate(taskParamSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_ATTACH), uploadImages.array('attachments', 5), validateUploadedImages, controller.addAttachments);
router.delete('/tasks/:taskId', validate(taskParamSchema), requireTaskAccess(), requirePermission(PERMISSIONS.TASKS_DELETE), controller.deleteTask);

export default router;
