import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './projects.service.js';

export const createProject = asyncHandler(async (req, res) => {
  const data = await service.createProject(req.company, req.body, req.user._id);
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
  res.json(new ApiResponse({ message: 'Project updated', data }));
});

export const listProjectMembers = asyncHandler(async (req, res) => {
  const data = await service.listProjectMembers(req.company._id, req.params.projectId);
  res.json(new ApiResponse({ data }));
});

export const addProjectMember = asyncHandler(async (req, res) => {
  const data = await service.addProjectMember(req.company, req.project, req.body, req.user._id);
  res.status(201).json(new ApiResponse({ message: 'Project member added', data }));
});

export const updateProjectMember = asyncHandler(async (req, res) => {
  const data = await service.updateProjectMember(req.company._id, req.params.projectId, req.params.userId, req.body);
  res.json(new ApiResponse({ message: 'Project member updated', data }));
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const data = await service.removeProjectMember(req.company._id, req.params.projectId, req.params.userId);
  res.json(new ApiResponse({ message: 'Project member removed', data }));
});

export const deleteProject = asyncHandler(async (req, res) => {
  const data = await service.deleteProject(req.company._id, req.params.projectId);
  res.json(new ApiResponse({ message: 'Project deleted', data }));
});
