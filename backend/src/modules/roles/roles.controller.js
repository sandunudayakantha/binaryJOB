import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './roles.service.js';

export const listRoles = asyncHandler(async (req, res) => {
  const data = await service.listRoles(req.company._id);
  res.json(new ApiResponse({ data }));
});
export const createRole = asyncHandler(async (req, res) => {
  const data = await service.createRole(req.company._id, req.body);
  res.status(201).json(new ApiResponse({ message: 'Role created', data }));
});
export const updateRole = asyncHandler(async (req, res) => {
  const data = await service.updateRole(req.company._id, req.params.roleId, req.body);
  res.json(new ApiResponse({ message: 'Role updated', data }));
});
export const deleteRole = asyncHandler(async (req, res) => {
  const data = await service.deleteRole(req.company._id, req.params.roleId);
  res.json(new ApiResponse({ message: 'Role deleted', data }));
});
