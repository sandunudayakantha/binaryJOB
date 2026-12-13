import { Notification } from '../../models/Notification.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Role } from '../../models/Role.js';
import { Project } from '../../models/Project.js';

const ACTION_TYPE = {
  created: 'TASK_CREATED',
  updated: 'TASK_UPDATED',
  state: 'TASK_STATE_CHANGED',
  note: 'TASK_NOTE_ADDED',
  attachment: 'TASK_ATTACHMENT_ADDED',
  deleted: 'TASK_DELETED',
};

const ACTION_VERB = {
  created: 'created a task',
  updated: 'updated a task',
  state: 'changed a task status',
  note: 'added a note',
  attachment: 'added attachments',
  deleted: 'deleted a task',
};

const getProjectName = async (projectId) => {
  if (!projectId) return '';
  const project = await Project.findById(projectId).select('name').lean();
  return project?.name || '';
};

const getActorMember = async (companyId, actorId) => {
  if (!actorId) return null;
  return CompanyMember.findOne({ companyId, userId: actorId, status: 'ACTIVE' })
    .populate('roleId', 'slug')
    .lean();
};

const isAdminMember = (member) => (
  !!member && (!!member.isOwner || ['owner', 'admin'].includes(member.roleId?.slug))
);

const getAdminUserIds = async (companyId, excludeUserId) => {
  const adminRoles = await Role.find({ companyId, slug: { $in: ['owner', 'admin'] } }).select('_id').lean();
  const roleIds = adminRoles.map((role) => role._id);
  const filter = {
    companyId,
    status: 'ACTIVE',
    $or: [
      { isOwner: true },
      ...(roleIds.length ? [{ roleId: { $in: roleIds } }] : []),
    ],
  };
  if (excludeUserId) filter.userId = { $ne: excludeUserId };

  const members = await CompanyMember.find(filter).select('userId').lean();
  return [...new Set(members.map((member) => String(member.userId)))];
};

const insertNotifications = async (docs) => {
  if (!docs.length) return;
  try {
    await Notification.insertMany(docs, { ordered: false });
  } catch (error) {
    // Notifications are secondary; never let them break the task operation.
    console.error('Failed to create notifications:', error.message);
  }
};

/**
 * Notify members who were newly assigned to a task.
 */
export const notifyTaskAssigned = async ({ companyId, task, actor, assigneeIds, projectName }) => {
  try {
    const actorId = actor?._id || actor;
    const recipients = [...new Set((assigneeIds || []).map(String))]
      .filter((id) => id && id !== String(actorId));
    if (!recipients.length) return;

    const project = projectName || await getProjectName(task.projectId);
    const actorName = actor?.name || 'A teammate';
    const docs = recipients.map((userId) => ({
      companyId,
      userId,
      actorId,
      type: 'TASK_ASSIGNED',
      title: 'New task assigned to you',
      message: `${actorName} assigned you "${task.title}"${project ? ` in ${project}` : ''}.`,
      taskId: task._id,
      taskTitle: task.title,
      projectId: task.projectId,
      projectName: project,
    }));

    await insertNotifications(docs);
  } catch (error) {
    console.error('Failed to create assignment notifications:', error.message);
  }
};

/**
 * Notify company owners/admins when a regular member changes a task.
 * Changes made by owners/admins (or super admins) do not notify admins.
 */
export const notifyAdminsOfTaskChange = async ({ companyId, task, actor, action, detail, projectName }) => {
  try {
    const actorId = actor?._id || actor;
    if (!actorId) return;

    const actorMember = await getActorMember(companyId, actorId);
    // Super admins are not company members; their changes shouldn't ping admins.
    if (!actorMember || isAdminMember(actorMember)) return;

    const recipientIds = await getAdminUserIds(companyId, actorId);
    if (!recipientIds.length) return;

    const project = projectName || (detail ? '' : await getProjectName(task.projectId));
    const actorName = actor?.name || 'A team member';
    const message = detail || `"${task.title}"${project ? ` in ${project}` : ''}`;

    const docs = recipientIds.map((userId) => ({
      companyId,
      userId,
      actorId,
      type: ACTION_TYPE[action] || 'TASK_UPDATED',
      title: `${actorName} ${ACTION_VERB[action] || 'updated a task'}`,
      message,
      taskId: task._id,
      taskTitle: task.title,
      projectId: task.projectId,
      projectName: project,
    }));

    await insertNotifications(docs);
  } catch (error) {
    console.error('Failed to create admin notifications:', error.message);
  }
};
