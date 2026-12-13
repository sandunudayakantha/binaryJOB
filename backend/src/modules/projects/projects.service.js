import { ApiError } from '../../utils/ApiError.js';
import { Project } from '../../models/Project.js';
import { ProjectMember } from '../../models/ProjectMember.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { Task } from '../../models/Task.js';
import { TaskActivity } from '../../models/TaskActivity.js';
import { deleteTaskAttachments } from '../../utils/cloudinaryUpload.js';

export const createProject = async (company, payload, actorUserId) => {
  const activeCount = await Project.countDocuments({ companyId: company._id, status: 'ACTIVE' });
  if (activeCount >= company.limits.maxProjects) {
    throw new ApiError(409, 'Company project limit reached', 'COMPANY_PROJECT_LIMIT_REACHED');
  }
  const key = payload.key.toUpperCase().trim();
  const exists = await Project.findOne({ companyId: company._id, key });
  if (exists) throw new ApiError(409, 'Project key already exists in this company', 'PROJECT_KEY_EXISTS');

  const project = await Project.create({
    companyId: company._id,
    name: payload.name.trim(),
    key,
    description: payload.description || '',
    status: 'ACTIVE',
    createdBy: actorUserId,
    startDate: payload.startDate ? new Date(payload.startDate) : undefined,
    endDate: payload.endDate ? new Date(payload.endDate) : undefined,
  });

  // add creator as project owner member when creator is a company user
  await ProjectMember.create({
    companyId: company._id,
    projectId: project._id,
    userId: actorUserId,
    projectRole: 'OWNER',
    addedBy: actorUserId,
  }).catch(() => { /* super admin may not be company member; ignore */ });

  return project;
};

export const listProjects = async (company, user, membership, permissions) => {
  const isPrivileged = user.platformRole === 'SUPER_ADMIN' || membership?.isOwner || (permissions || []).includes('*') || (permissions || []).includes('projects:create') || (permissions || []).includes('projects:update');
  let filter = { companyId: company._id };
  if (!isPrivileged) {
    const memberships = await ProjectMember.find({ companyId: company._id, userId: user._id }).select('projectId');
    filter._id = { $in: memberships.map((m) => m.projectId) };
  }
  const projects = await Project.find(filter).sort({ createdAt: -1 }).lean();
  const ids = projects.map((p) => p._id);
  const [memberCounts, taskCounts] = await Promise.all([
    ProjectMember.aggregate([{ $match: { projectId: { $in: ids } } }, { $group: { _id: '$projectId', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { projectId: { $in: ids } } }, { $group: { _id: '$projectId', count: { $sum: 1 } } }]),
  ]);
  const mMap = new Map(memberCounts.map((x) => [String(x._id), x.count]));
  const tMap = new Map(taskCounts.map((x) => [String(x._id), x.count]));
  return projects.map((p) => ({ ...p, stats: { members: mMap.get(String(p._id)) || 0, tasks: tMap.get(String(p._id)) || 0 } }));
};

export const getProject = async (companyId, projectId) => {
  const project = await Project.findOne({ _id: projectId, companyId });
  if (!project) throw new ApiError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  return project;
};

export const updateProject = async (companyId, projectId, payload) => {
  const project = await getProject(companyId, projectId);
  if (payload.name) project.name = payload.name.trim();
  if (payload.key) project.key = payload.key.toUpperCase().trim();
  if (payload.description !== undefined) project.description = payload.description;
  if (payload.status) project.status = payload.status;
  if (payload.startDate !== undefined) project.startDate = payload.startDate ? new Date(payload.startDate) : undefined;
  if (payload.endDate !== undefined) project.endDate = payload.endDate ? new Date(payload.endDate) : undefined;
  await project.save();
  return project;
};

export const listProjectMembers = async (companyId, projectId) => {
  await getProject(companyId, projectId);
  return ProjectMember.find({ companyId, projectId })
    .populate('userId', 'name email avatarUrl')
    .sort({ createdAt: -1 });
};

export const addProjectMember = async (company, project, payload, actorUserId) => {
  const companyMember = await CompanyMember.findOne({ companyId: company._id, userId: payload.userId, status: 'ACTIVE' });
  if (!companyMember) throw new ApiError(400, 'User is not an active member of this company', 'USER_NOT_COMPANY_MEMBER');
  const existing = await ProjectMember.findOne({ projectId: project._id, userId: payload.userId });
  if (existing) throw new ApiError(409, 'User is already a project member', 'ALREADY_PROJECT_MEMBER');
  const pm = await ProjectMember.create({
    companyId: company._id,
    projectId: project._id,
    userId: payload.userId,
    projectRole: payload.projectRole || 'MEMBER',
    addedBy: actorUserId,
  });
  return ProjectMember.findById(pm._id).populate('userId', 'name email avatarUrl');
};

export const updateProjectMember = async (companyId, projectId, userId, payload) => {
  const pm = await ProjectMember.findOne({ companyId, projectId, userId });
  if (!pm) throw new ApiError(404, 'Project member not found', 'PROJECT_MEMBER_NOT_FOUND');
  pm.projectRole = payload.projectRole;
  await pm.save();
  return ProjectMember.findById(pm._id).populate('userId', 'name email avatarUrl');
};

export const removeProjectMember = async (companyId, projectId, userId) => {
  const pm = await ProjectMember.findOne({ companyId, projectId, userId });
  if (!pm) throw new ApiError(404, 'Project member not found', 'PROJECT_MEMBER_NOT_FOUND');
  await pm.deleteOne();
  return { removed: true };
};


export const deleteProject = async (companyId, projectId) => {
  const project = await getProject(companyId, projectId);

  const tasks = await Task.find({ companyId, projectId }).select('_id attachments').lean();
  const taskIds = tasks.map((t) => t._id);
  const attachments = tasks.flatMap((t) => t.attachments || []);

  if (taskIds.length) {
    await TaskActivity.deleteMany({ companyId, projectId, taskId: { $in: taskIds } });
  } else {
    await TaskActivity.deleteMany({ companyId, projectId });
  }
  await Task.deleteMany({ companyId, projectId });
  // Best-effort cleanup of stored attachment files for the deleted tasks.
  await deleteTaskAttachments(attachments);
  await ProjectMember.deleteMany({ companyId, projectId });
  await project.deleteOne();

  return { deleted: true, deletedTasksCount: taskIds.length };
};
