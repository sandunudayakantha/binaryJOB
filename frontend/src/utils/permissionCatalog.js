// Central permission catalog: labels and plain-language descriptions used by
// the Roles and Members screens so admins know exactly what each toggle
// shows or hides in the product.
export const PERMISSION_GROUPS = [
  {
    title: 'Company',
    description: 'Company-level visibility and settings.',
    items: [
      { key: 'company:read', label: 'View company', description: 'Shows company details. Turning this off hides company summary/profile information.' },
      { key: 'company:update', label: 'Edit company', description: 'Allows editing company settings. Turning this off hides company update actions.' },
      { key: 'company:switch', label: 'Switch companies', description: 'Shows the company switcher in the top bar. Turning this off keeps the user in their active company.' },
    ],
  },
  {
    title: 'Members',
    description: 'People who belong to the company.',
    items: [
      { key: 'members:read', label: 'View members', description: 'Shows the Members page and member list. Turning this off hides the Members sidebar item.' },
      { key: 'members:invite', label: 'Add members', description: 'Shows the Add member button. Turning this off prevents inviting new people.' },
      { key: 'members:update', label: 'Manage members', description: 'Shows Edit access, role changes, activate/deactivate, and password reset actions.' },
      { key: 'members:remove', label: 'Remove members', description: 'Shows remove-member actions. Turning this off keeps members in the company.' },
    ],
  },
  {
    title: 'Roles',
    description: 'Role definitions and permission toggles.',
    items: [
      { key: 'roles:read', label: 'View roles', description: 'Shows the Roles page. Turning this off hides the Roles sidebar item.' },
      { key: 'roles:write', label: 'Manage roles', description: 'Shows Create role and Edit actions, including every permission checkbox.' },
    ],
  },
  {
    title: 'Workflow',
    description: 'Task states that make up the board columns.',
    items: [
      { key: 'workflow:read', label: 'View workflow', description: 'Shows workflow states/columns. Turning this off hides the Workflow page.' },
      { key: 'workflow:write', label: 'Manage workflow', description: 'Shows create, edit, reorder, default/terminal, and delete controls for states.' },
    ],
  },
  {
    title: 'Projects',
    description: 'Projects and the people working on them.',
    items: [
      { key: 'projects:read', label: 'View projects', description: 'Shows the Projects page and project boards. Turning this off hides project access.' },
      { key: 'projects:create', label: 'Create projects', description: 'Shows the Create project button. Turning this off prevents creating new projects.' },
      { key: 'projects:update', label: 'Edit project details', description: 'Shows the Edit project button (name, key, description, status, dates).' },
      { key: 'projects:members', label: 'Manage project members', description: 'Shows Add project member and member management actions on a project.' },
      { key: 'projects:delete', label: 'Delete projects', description: 'Shows the Delete project button. Deletion also removes every task in the project.' },
    ],
  },
  {
    title: 'Tasks',
    description: 'Task actions inside a project board.',
    items: [
      { key: 'tasks:read', label: 'View tasks', description: 'Shows task cards and task details. Turning this off hides the board/task data.' },
      { key: 'tasks:create', label: 'Create tasks', description: 'Shows each column + button and Bulk create tasks. Turning this off blocks task creation.' },
      { key: 'tasks:update', label: 'Edit any task', description: 'Shows the task Edit button and allows changing title, description, priority, tags and dates on any task. Turning this off hides Edit for tasks the user does not manage.' },
      { key: 'tasks:assign', label: 'Assign members', description: 'Shows the assignee checklist in the task form. Without it, users cannot add or remove assignees.' },
      { key: 'tasks:change_state', label: 'Change status', description: 'Shows drag/drop and the status selector. Without "Manage any task", status can only be changed on tasks assigned to the member.' },
      { key: 'tasks:comment', label: 'Add notes', description: 'Shows the Add note action. Without "Manage any task", notes can only be added to tasks assigned to the member.' },
      { key: 'tasks:manage', label: 'Manage any task', description: 'Used together with Change status / Add notes: lets the role act on tasks that are not assigned to them. Without it, those actions only work on assigned tasks.' },
      { key: 'tasks:attach', label: 'Attach images', description: 'Shows Attach buttons and drag-drop image upload on task cards.' },
      { key: 'tasks:delete', label: 'Delete tasks', description: 'Shows the task delete button and confirmation dialog.' },
    ],
  },
];

export const ALL_PERMISSION_KEYS = PERMISSION_GROUPS.flatMap((group) => group.items.map((item) => item.key));

export const PERMISSION_META = PERMISSION_GROUPS.reduce((acc, group) => {
  group.items.forEach((item) => {
    acc[item.key] = { ...item, group: group.title };
  });
  return acc;
}, {});

export const permissionLabel = (key) => PERMISSION_META[key]?.label || key;
export const permissionDescription = (key) => PERMISSION_META[key]?.description || '';
