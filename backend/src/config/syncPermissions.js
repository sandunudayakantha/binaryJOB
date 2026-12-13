import { Role } from '../models/Role.js';
import { NEW_PERMISSIONS, PERMISSIONS } from '../utils/permissions.js';

// Increment whenever NEW_PERMISSIONS changes so existing roles are upgraded
// exactly once. Later role edits are preserved across restarts.
const CURRENT_PERMISSIONS_VERSION = 3;

export const syncRolePermissions = async () => {
  const legacy = {
    $or: [
      { permissionsVersion: { $exists: false } },
      { permissionsVersion: { $lt: CURRENT_PERMISSIONS_VERSION } },
    ],
  };

  // Preserve pre-split behaviour: roles that could edit a project could also
  // manage project members before projects:members existed.
  await Role.updateMany(
    { ...legacy, permissions: PERMISSIONS.PROJECTS_UPDATE },
    { $addToSet: { permissions: PERMISSIONS.PROJECTS_MEMBERS } }
  );

  // Same for task attachments/deletion, which used to ride on tasks:update.
  await Role.updateMany(
    { ...legacy, permissions: PERMISSIONS.TASKS_UPDATE },
    { $addToSet: { permissions: { $each: [PERMISSIONS.TASKS_ATTACH, PERMISSIONS.TASKS_DELETE] } } }
  );

  // Editor/assigner roles used to be able to move or note any task via
  // tasks:update. Keep that behaviour for roles that clearly manage tasks,
  // while normal members stay limited to tasks assigned to them.
  await Role.updateMany(
    { ...legacy, permissions: { $all: [PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_ASSIGN] } },
    { $addToSet: { permissions: PERMISSIONS.TASKS_MANAGE } }
  );

  // System owner/admin roles always keep access to the newly split actions.
  await Role.updateMany(
    { ...legacy, isSystem: true, slug: { $in: ['owner', 'admin'] } },
    { $addToSet: { permissions: { $each: NEW_PERMISSIONS } } }
  );

  // Mark every legacy role as synced so this migration never runs twice.
  await Role.updateMany(legacy, { $set: { permissionsVersion: CURRENT_PERMISSIONS_VERSION } });
};
