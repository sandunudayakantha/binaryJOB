import { ApiError } from '../../utils/ApiError.js';
import { Task } from '../../models/Task.js';
import { TaskState } from '../../models/TaskState.js';
import { TaskActivity } from '../../models/TaskActivity.js';
import { ProjectMember } from '../../models/ProjectMember.js';
import { Project } from '../../models/Project.js';
import { uploadTaskImages, deleteTaskAttachments } from '../../utils/cloudinaryUpload.js';
import { notifyTaskAssigned, notifyAdminsOfTaskChange } from '../notifications/notifications.service.js';
import { escapeRegex, MAX_SEARCH_LENGTH } from '../../utils/escapeRegex.js';
import { getPagination } from '../../utils/pagination.js';

const ensureProjectInCompany = async (companyId, projectId) => {
  const project = await Project.findOne({ _id: projectId, companyId });
  if (!project) throw new ApiError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  return project;
};

const ensureAssigneesAreProjectMembers = async (companyId, projectId, assignees = []) => {
  if (!assignees.length) return;
  const count = await ProjectMember.countDocuments({ companyId, projectId, userId: { $in: assignees } });
  if (count !== new Set(assignees.map(String)).size) {
    throw new ApiError(400, 'All assignees must be members of the project', 'INVALID_ASSIGNEES');
  }
};

export const createTask = async (companyId, projectId, actorUser, payload, files = [], { permissions = [], isOwner = false } = {}) => {
  const actorUserId = actorUser._id;
  const project = await ensureProjectInCompany(companyId, projectId);
  const hasWildcard = isOwner || permissions.includes('*');
  const canAssign = hasWildcard || permissions.includes('tasks:assign');
  const canAttach = hasWildcard || permissions.includes('tasks:attach');

  if ((payload.assignees || []).length && !canAssign) {
    throw new ApiError(403, 'You do not have permission to assign members to tasks', 'FORBIDDEN_TASK_ASSIGN');
  }
  if ((files || []).length && !canAttach) {
    throw new ApiError(403, 'You do not have permission to attach images to tasks', 'FORBIDDEN_TASK_ATTACH');
  }

  let stateId = payload.stateId;
  if (!stateId) {
    const def = await TaskState.findOne({ companyId, isDefault: true }) || await TaskState.findOne({ companyId }).sort({ order: 1 });
    if (!def) throw new ApiError(400, 'Company has no task states configured', 'NO_TASK_STATES');
    stateId = def._id;
  } else {
    const state = await TaskState.findOne({ _id: stateId, companyId });
    if (!state) throw new ApiError(400, 'Invalid task state', 'INVALID_STATE');
  }

  const assignees = payload.assignees || [];
  await ensureAssigneesAreProjectMembers(companyId, projectId, assignees);

  const uploaded = await uploadTaskImages(files || [], { companyId, projectId });
  const attachments = uploaded.map((f) => ({
    url: f.url,
    filename: f.filename,
    mimeType: f.mimeType,
    size: f.size,
    uploadedBy: actorUserId,
    uploadedAt: new Date(),
    provider: f.provider,
    publicId: f.publicId,
  }));

  const task = await Task.create({
    companyId,
    projectId,
    title: payload.title.trim(),
    description: payload.description || '',
    stateId,
    priority: payload.priority || 'MEDIUM',
    assignees,
    plannedDate: payload.plannedDate ? new Date(payload.plannedDate) : undefined,
    dueDate: payload.dueDate ? new Date(payload.dueDate) : undefined,
    attachments,
    createdBy: actorUserId,
    tags: payload.tags || [],
  });

  await TaskActivity.create({
    companyId, projectId, taskId: task._id, actorId: actorUserId, type: 'CREATED',
    note: 'Task created', meta: { title: task.title },
  });

  await notifyTaskAssigned({
    companyId,
    task,
    actor: actorUser,
    assigneeIds: task.assignees,
    projectName: project.name,
  });
  await notifyAdminsOfTaskChange({
    companyId,
    task,
    actor: actorUser,
    action: 'created',
    projectName: project.name,
  });

  return Task.findById(task._id).populate('stateId').populate('assignees', 'name email avatarUrl');
};

export const listTasks = async (companyId, projectId, query = {}) => {
  await ensureProjectInCompany(companyId, projectId);
  const filter = { companyId, projectId };
  if (query.stateId) filter.stateId = query.stateId;
  if (query.assignee) filter.assignees = query.assignee;
  if (query.plannedDate) {
    const d = new Date(query.plannedDate);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    filter.plannedDate = { $gte: d, $lt: next };
  }
  if (query.search) {
    // Escape user input before building the regex (prevents ReDoS/pattern injection)
    // and cap its length.
    const term = escapeRegex(String(query.search).slice(0, MAX_SEARCH_LENGTH));
    filter.$or = [
      { title: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
    ];
  }
  const { limit, skip } = getPagination(query, { defaultLimit: 500, maxLimit: 1000 });
  return Task.find(filter)
    .populate('stateId')
    .populate('assignees', 'name email avatarUrl')
    .populate('createdBy', 'name email')
    .sort({ plannedDate: 1, order: 1, createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

export const getTask = async (companyId, taskId) => {
  const task = await Task.findOne({ _id: taskId, companyId })
    .populate('stateId')
    .populate('assignees', 'name email avatarUrl')
    .populate('createdBy', 'name email');
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');
  const activity = await TaskActivity.find({ taskId: task._id, companyId })
    .populate('actorId', 'name email')
    .populate('fromStateId', 'name key color')
    .populate('toStateId', 'name key color')
    .sort({ createdAt: -1 })
    .limit(100);
  return { task, activity };
};

export const updateTask = async (companyId, taskId, actorUser, payload, { permissions = [], isOwner = false } = {}) => {
  const task = await Task.findOne({ _id: taskId, companyId });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');

  const isSuper = actorUser?.platformRole === 'SUPER_ADMIN';
  const hasWildcard = isSuper || isOwner || permissions.includes('*');
  const canUpdateFields = hasWildcard || permissions.includes('tasks:update');
  const canAssign = hasWildcard || permissions.includes('tasks:assign');

  if (!canUpdateFields && !canAssign) {
    throw new ApiError(403, 'You do not have permission to update this task', 'FORBIDDEN_TASK_UPDATE');
  }
  if (payload.assignees !== undefined && !canAssign) {
    throw new ApiError(403, 'You do not have permission to assign members to this task', 'FORBIDDEN_TASK_ASSIGN');
  }
  if (!canUpdateFields) {
    const blockedFields = ['title', 'description', 'priority', 'plannedDate', 'dueDate', 'tags'].filter((key) => payload[key] !== undefined);
    if (blockedFields.length) {
      throw new ApiError(403, 'You can only change assignees on this task', 'FORBIDDEN_TASK_UPDATE');
    }
  }

  const previousAssigneeIds = (task.assignees || []).map((id) => String(id));

  if (payload.assignees !== undefined) {
    await ensureAssigneesAreProjectMembers(companyId, task.projectId, payload.assignees);
    task.assignees = payload.assignees;
  }
  if (payload.title) task.title = payload.title.trim();
  if (payload.description !== undefined) task.description = payload.description;
  if (payload.priority) task.priority = payload.priority;
  if (payload.plannedDate !== undefined) task.plannedDate = payload.plannedDate ? new Date(payload.plannedDate) : undefined;
  if (payload.dueDate !== undefined) task.dueDate = payload.dueDate ? new Date(payload.dueDate) : undefined;
  if (payload.tags) task.tags = payload.tags;
  await task.save();

  const changedFields = ['title', 'description', 'priority', 'plannedDate', 'dueDate', 'tags']
    .filter((key) => payload[key] !== undefined);
  const assigneesChanged = payload.assignees !== undefined;
  const onlyAssigneesChanged = assigneesChanged && changedFields.length === 0;

  await TaskActivity.create({
    companyId,
    projectId: task.projectId,
    taskId: task._id,
    actorId: actorUser._id,
    type: onlyAssigneesChanged ? 'ASSIGNED' : 'UPDATED',
    note: onlyAssigneesChanged ? 'Assignees updated' : 'Task updated',
    meta: { changedFields, assigneesChanged },
  });

  const newlyAssigned = (task.assignees || [])
    .filter((id) => !previousAssigneeIds.includes(String(id)));

  await notifyTaskAssigned({ companyId, task, actor: actorUser, assigneeIds: newlyAssigned });
  await notifyAdminsOfTaskChange({ companyId, task, actor: actorUser, action: 'updated' });

  return Task.findById(task._id).populate('stateId').populate('assignees', 'name email avatarUrl');
};

export const changeTaskState = async (companyId, taskId, actorUser, { toStateId, note }, { permissions = [], isOwner = false } = {}) => {
  const task = await Task.findOne({ _id: taskId, companyId });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');

  // Members can only move tasks assigned to them. Roles with "Manage any task"
  // (tasks:manage) can move any task.
  const isPrivileged = actorUser?.platformRole === 'SUPER_ADMIN' || isOwner || permissions.includes('*') || permissions.includes('tasks:manage');
  const isAssignee = (task.assignees || []).some((id) => String(id) === String(actorUser._id));
  if (!isPrivileged && !isAssignee) {
    throw new ApiError(403, 'You can only change status of tasks assigned to you', 'FORBIDDEN_TASK_STATE_CHANGE');
  }

  const toState = await TaskState.findOne({ _id: toStateId, companyId });
  if (!toState) throw new ApiError(400, 'Invalid target state', 'INVALID_STATE');

  const fromStateId = task.stateId;
  task.stateId = toState._id;
  await task.save();

  await TaskActivity.create({
    companyId,
    projectId: task.projectId,
    taskId: task._id,
    actorId: actorUser._id,
    type: 'STATE_CHANGED',
    fromStateId,
    toStateId: toState._id,
    note: note || '',
  });

  await notifyAdminsOfTaskChange({
    companyId,
    task,
    actor: actorUser,
    action: 'state',
    detail: `"${task.title}" moved to "${toState.name}".`,
  });

  return Task.findById(task._id).populate('stateId').populate('assignees', 'name email avatarUrl');
};

export const addNote = async (companyId, taskId, actorUser, note, { permissions = [], isOwner = false } = {}) => {
  const task = await Task.findOne({ _id: taskId, companyId });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');

  const isPrivileged = actorUser?.platformRole === 'SUPER_ADMIN' || isOwner || permissions.includes('*') || permissions.includes('tasks:manage');
  const isAssignee = (task.assignees || []).some((id) => String(id) === String(actorUser._id));
  if (!isPrivileged && !isAssignee) {
    throw new ApiError(403, 'You can only add notes to tasks assigned to you', 'FORBIDDEN_TASK_NOTE');
  }

  const activity = await TaskActivity.create({
    companyId, projectId: task.projectId, taskId: task._id, actorId: actorUser._id, type: 'NOTE_ADDED', note,
  });

  const preview = note.length > 90 ? `${note.slice(0, 90)}…` : note;
  await notifyAdminsOfTaskChange({
    companyId,
    task,
    actor: actorUser,
    action: 'note',
    detail: `${preview} — on "${task.title}"`,
  });

  return activity;
};

export const addAttachments = async (companyId, taskId, actorUser, files = []) => {
  const actorUserId = actorUser._id;
  const task = await Task.findOne({ _id: taskId, companyId });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');
  const uploaded = await uploadTaskImages(files || [], { companyId, projectId: task.projectId, taskId: task._id });
  const attachments = uploaded.map((f) => ({
    url: f.url,
    filename: f.filename,
    mimeType: f.mimeType,
    size: f.size,
    uploadedBy: actorUserId,
    uploadedAt: new Date(),
    provider: f.provider,
    publicId: f.publicId,
  }));
  task.attachments.push(...attachments);
  await task.save();
  if (attachments.length) {
    await TaskActivity.create({
      companyId, projectId: task.projectId, taskId: task._id, actorId: actorUserId,
      type: 'ATTACHMENT_ADDED', note: `${attachments.length} attachment(s) added`,
    });
    await notifyAdminsOfTaskChange({
      companyId,
      task,
      actor: actorUser,
      action: 'attachment',
      detail: `${attachments.length} attachment${attachments.length === 1 ? '' : 's'} added to "${task.title}".`,
    });
  }
  return Task.findById(task._id).populate('stateId').populate('assignees', 'name email avatarUrl');
};

export const deleteTask = async (companyId, taskId, actorUser, { permissions = [], isOwner = false } = {}) => {
  const task = await Task.findOne({ _id: taskId, companyId });
  if (!task) throw new ApiError(404, 'Task not found', 'TASK_NOT_FOUND');

  const isPrivileged = actorUser?.platformRole === 'SUPER_ADMIN' || isOwner || permissions.includes('*') || permissions.includes('tasks:delete');
  if (!isPrivileged) {
    throw new ApiError(403, 'You do not have permission to delete this task', 'FORBIDDEN_TASK_DELETE');
  }

  const snapshot = { _id: task._id, title: task.title, projectId: task.projectId };
  const attachments = [...(task.attachments || [])];
  await TaskActivity.deleteMany({ companyId, taskId: task._id });
  await task.deleteOne();
  // Best-effort cleanup of stored files so deleted tasks do not leave public assets behind.
  await deleteTaskAttachments(attachments);

  await notifyAdminsOfTaskChange({
    companyId,
    task: snapshot,
    actor: actorUser,
    action: 'deleted',
    detail: `Deleted "${snapshot.title}".`,
  });

  return { deleted: true, taskId: String(taskId) };
};

export const listMyTasks = async (companyId, userId, query = {}) => {
  const filter = { companyId, assignees: userId };
  if (query.plannedDate) {
    const d = new Date(query.plannedDate);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    filter.plannedDate = { $gte: d, $lt: next };
  }
  const { limit, skip } = getPagination(query, { defaultLimit: 500, maxLimit: 1000 });
  return Task.find(filter)
    .populate('stateId')
    .populate('projectId', 'name key')
    .populate('assignees', 'name email')
    .sort({ plannedDate: 1, dueDate: 1, createdAt: -1 })
    .skip(skip)
    .limit(limit);
};
