import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import * as service from './roles.service.js';

export const listRoles = asyncHandler(async (req, res) => {
  const data = await service.listRoles(req.company._id);
  res.json(new ApiResponse({ data }));
});

export const createRole = asyncHandler(async (req, res) => {
  const data = await service.createRole(req.company._id, req.body, req.user, req.membership);
  await audit({ req, action: 'ROLE_CREATED', targetType: 'Role', targetId: data._id, meta: { name: data.name, permissions: data.permissions } });
  res.status(201).json(new ApiResponse({ message: 'Role created', data }));
});

export const updateRole = asyncHandler(async (req, res) => {
  const data = await service.updateRole(req.company._id, req.params.roleId, req.body, req.user, req.membership);
  await audit({ req, action: 'ROLE_UPDATED', targetType: 'Role', targetId: data._id, meta: { fields: Object.keys(req.body) } });
  res.json(new ApiResponse({ message: 'Role updated', data }));
});

export const deleteRole = asyncHandler(async (req, res) => {
  const data = await service.deleteRole(req.company._id, req.params.roleId);
  await audit({ req, action: 'ROLE_DELETED', targetType: 'Role', targetId: req.params.roleId });
  res.json(new ApiResponse({ message: 'Role deleted', data }));
});
