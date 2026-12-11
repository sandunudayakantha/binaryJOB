import { ApiError } from '../../utils/ApiError.js';
import { Role } from '../../models/Role.js';
import { slugify } from '../../utils/slug.js';

export const listRoles = async (companyId) => Role.find({ companyId }).sort({ isSystem: -1, name: 1 });

export const createRole = async (companyId, payload) => {
  const slug = slugify(payload.name);
  const existing = await Role.findOne({ companyId, slug });
  if (existing) throw new ApiError(409, 'Role with this name already exists', 'ROLE_EXISTS');
  return Role.create({ companyId, name: payload.name.trim(), slug, description: payload.description || '', permissions: payload.permissions || [], isSystem: false });
};

export const updateRole = async (companyId, roleId, payload) => {
  const role = await Role.findOne({ _id: roleId, companyId });
  if (!role) throw new ApiError(404, 'Role not found', 'ROLE_NOT_FOUND');
  if (role.isSystem && payload.permissions) {
    // allow updating permissions for system roles except owner? keep flexible but safe
  }
  if (payload.name) {
    role.name = payload.name.trim();
    if (!role.isSystem) role.slug = slugify(payload.name);
  }
  if (payload.description !== undefined) role.description = payload.description;
  if (payload.permissions) role.permissions = payload.permissions;
  await role.save();
  return role;
};

export const deleteRole = async (companyId, roleId) => {
  const role = await Role.findOne({ _id: roleId, companyId });
  if (!role) throw new ApiError(404, 'Role not found', 'ROLE_NOT_FOUND');
  if (role.isSystem) throw new ApiError(400, 'System roles cannot be deleted', 'SYSTEM_ROLE');
  await role.deleteOne();
  return { deleted: true };
};
