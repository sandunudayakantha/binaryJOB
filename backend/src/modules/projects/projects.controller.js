import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import * as service from './projects.service.js';

export const createProject = asyncHandler(async (req, res) => {
  const data = await service.createProject(req.company, req.body, req.user._id);
  await audit({ req, action: 'PROJECT_CREATED', targetType: 'Project', targetId: data._id, meta: { name: data.name, key: data.key } });
  res.status(201).json(new ApiResponse({ message: 'Project created', data }));
});

export const listProjects = asyncHandler(async (req, res) => {
  const data = await service.listProjects(req.company, req.user, req.membership, req.permissions);
  res.json(new ApiResponse({ data }));
});

export const getProject = asyncHandler(async (req, res) => {
  const data = await service.getProject(req.company._id, req.params.projectId);
  res.json(new ApiResponse({ data }));
});

export const updateProject = asyncHandler(async (req, res) => {
  const data = await service.updateProject(req.company._id, req.params.projectId, req.body);
  await audit({ req, action: 'PROJECT_UPDATED', targetType: 'Project', targetId: data._id, meta: { fields: Object.keys(req.body) } });
  res.json(new ApiResponse({ message: 'Project updated', data }));
});

export const listProjectMembers = asyncHandler(async (req, res) => {
  const data = await service.listProjectMembers(req.company._id, req.params.projectId);
  res.json(new ApiResponse({ data }));
});

export const addProjectMember = asyncHandler(async (req, res) => {
  const data = await service.addProjectMember(req.company, req.project, req.body, req.user._id);
  await audit({ req, action: 'PROJECT_MEMBER_ADDED', targetType: 'ProjectMember', targetId: data._id, meta: { userId: req.body.userId, projectRole: data.projectRole } });
  res.status(201).json(new ApiResponse({ message: 'Project member added', data }));
});

export const updateProjectMember = asyncHandler(async (req, res) => {
  const data = await service.updateProjectMember(req.company._id, req.params.projectId, req.params.userId, req.body);
  await audit({ req, action: 'PROJECT_MEMBER_UPDATED', targetType: 'ProjectMember', targetId: data._id, meta: { userId: req.params.userId, projectRole: data.projectRole } });
  res.json(new ApiResponse({ message: 'Project member updated', data }));
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const data = await service.removeProjectMember(req.company._id, req.params.projectId, req.params.userId);
  await audit({ req, action: 'PROJECT_MEMBER_REMOVED', targetType: 'ProjectMember', targetId: `${req.params.projectId}:${req.params.userId}` });
  res.json(new ApiResponse({ message: 'Project member removed', data }));
});

export const deleteProject = asyncHandler(async (req, res) => {
  const data = await service.deleteProject(req.company._id, req.params.projectId);
  await audit({ req, action: 'PROJECT_DELETED', targetType: 'Project', targetId: req.params.projectId, meta: { deletedTasksCount: data.deletedTasksCount } });
  res.json(new ApiResponse({ message: 'Project deleted', data }));
});
