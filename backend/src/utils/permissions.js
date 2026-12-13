export const PERMISSIONS = {
  COMPANY_READ: 'company:read',
  COMPANY_UPDATE: 'company:update',
  COMPANY_SWITCH: 'company:switch',
  MEMBERS_READ: 'members:read',
  MEMBERS_INVITE: 'members:invite',
  MEMBERS_UPDATE: 'members:update',
  MEMBERS_REMOVE: 'members:remove',
  ROLES_READ: 'roles:read',
  ROLES_WRITE: 'roles:write',
  WORKFLOW_READ: 'workflow:read',
  WORKFLOW_WRITE: 'workflow:write',
  PROJECTS_READ: 'projects:read',
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_DELETE: 'projects:delete',
  PROJECTS_MEMBERS: 'projects:members',
  TASKS_READ: 'tasks:read',
  TASKS_CREATE: 'tasks:create',
  TASKS_UPDATE: 'tasks:update',
  TASKS_ASSIGN: 'tasks:assign',
  TASKS_CHANGE_STATE: 'tasks:change_state',
  TASKS_COMMENT: 'tasks:comment',
  TASKS_ATTACH: 'tasks:attach',
  TASKS_DELETE: 'tasks:delete',
  TASKS_MANAGE: 'tasks:manage',
};

// Permissions introduced after the initial release. Used to upgrade existing
// system roles once so admins keep access to the newly split project actions.
export const NEW_PERMISSIONS = [
  PERMISSIONS.PROJECTS_MEMBERS,
  PERMISSIONS.TASKS_ATTACH,
  PERMISSIONS.TASKS_DELETE,
  PERMISSIONS.TASKS_MANAGE,
];

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);
export const PERMISSION_SET = new Set(ALL_PERMISSIONS);

export const isKnownPermission = (permission) => PERMISSION_SET.has(permission);

// The wildcard is an internal sentinel for owners/super admins. It must never be
// accepted from request bodies (role definitions or member overrides).
export const isWildcard = (permission) => permission === '*';

export const normalizePermissions = (permissions = []) =>
  Array.from(new Set(permissions)).filter((p) => isKnownPermission(p) && !isWildcard(p));

export const hasPermission = (permissions = [], required, { wildcard = true } = {}) => {
  if (wildcard && permissions.includes('*')) return true;
  return permissions.includes(required);
};

// True when `subset` contains no permission that is missing from `superset`.
export const isPermissionSubset = (subset = [], superset = []) => {
  if (superset.includes('*')) return true;
  const allowed = new Set(superset);
  return subset.every((p) => allowed.has(p));
};

export const DEFAULT_ROLE_PERMISSIONS = {
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS,
  member: [
    PERMISSIONS.COMPANY_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.ROLES_READ,
    PERMISSIONS.WORKFLOW_READ,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_CHANGE_STATE,
    PERMISSIONS.TASKS_COMMENT,
  ],
};
