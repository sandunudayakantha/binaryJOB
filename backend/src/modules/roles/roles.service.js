import { ApiError } from '../../utils/ApiError.js';
import { Role } from '../../models/Role.js';
import { CompanyMember } from '../../models/CompanyMember.js';
import { slugify } from '../../utils/slug.js';
import { isKnownPermission, isPermissionSubset, isWildcard, normalizePermissions } from '../../utils/permissions.js';

const effectivePermissions = (actorUser, actorMembership) => {
  if (actorUser?.platformRole === 'SUPER_ADMIN' || actorMembership?.isOwner) return ['*'];
  const base = actorMembership?.roleId?.permissions || [];
  const grants = actorMembership?.permissionOverrides?.grant || [];
  const revokes = new Set(actorMembership?.permissionOverrides?.revoke || []);
  return Array.from(new Set([...base, ...grants])).filter((p) => !revokes.has(p));
};

const assertValidPermissions = (permissions = []) => {
  for (const permission of permissions) {
    if (isWildcard(permission) || !isKnownPermission(permission)) {
      throw new ApiError(400, `Unknown permission: ${permission}`, 'INVALID_PERMISSION');
    }
  }
};

export const listRoles = async (companyId) => Role.find({ companyId }).sort({ isSystem: -1, name: 1 });

export const createRole = async (companyId, payload, actorUser, actorMembership) => {
  assertValidPermissions(payload.permissions || []);
  const permissions = normalizePermissions(payload.permissions || []);
  const actorPerms = effectivePermissions(actorUser, actorMembership);
  if (!isPermissionSubset(permissions, actorPerms)) {
    throw new ApiError(403, 'You cannot create a role with permissions you do not have', 'PERMISSION_ESCALATION');
  }
  const slug = slugify(payload.name);
  const existing = await Role.findOne({ companyId, slug });
  if (existing) throw new ApiError(409, 'Role with this name already exists', 'ROLE_EXISTS');
  return Role.create({ companyId, name: payload.name.trim(), slug, description: payload.description || '', permissions, isSystem: false });
};

export const updateRole = async (companyId, roleId, payload, actorUser, actorMembership) => {
  const role = await Role.findOne({ _id: roleId, companyId });
  if (!role) throw new ApiError(404, 'Role not found', 'ROLE_NOT_FOUND');

  const actorPrivileged = actorUser?.platformRole === 'SUPER_ADMIN' || !!actorMembership?.isOwner;

  if (role.isSystem) {
    // System roles keep their built-in identity (name/slug), but owners may tune
    // their permissions for the company. Non-owner admins must not alter the
    // baseline privilege model.
    if (!actorPrivileged) {
      throw new ApiError(403, 'Only company owners can edit system role permissions', 'SYSTEM_ROLE_OWNER_ONLY');
    }
    if (payload.name && payload.name.trim() !== role.name) {
      throw new ApiError(400, 'System role names cannot be changed', 'SYSTEM_ROLE_NAME_IMMUTABLE');
    }
  }

  if (payload.permissions) {
    assertValidPermissions(payload.permissions);
    const permissions = normalizePermissions(payload.permissions);
    const actorPerms = effectivePermissions(actorUser, actorMembership);
    if (!isPermissionSubset(permissions, actorPerms)) {
      throw new ApiError(403, 'You cannot grant permissions you do not have', 'PERMISSION_ESCALATION');
    }
    role.permissions = permissions;
  }

  if (payload.name) {
    role.name = payload.name.trim();
    role.slug = slugify(payload.name);
    const duplicate = await Role.findOne({ companyId, slug: role.slug, _id: { $ne: role._id } });
    if (duplicate) throw new ApiError(409, 'Role with this name already exists', 'ROLE_EXISTS');
  }
  if (payload.description !== undefined) role.description = payload.description;

  await role.save();
  return role;
};

export const deleteRole = async (companyId, roleId) => {
  const role = await Role.findOne({ _id: roleId, companyId });
  if (!role) throw new ApiError(404, 'Role not found', 'ROLE_NOT_FOUND');
  if (role.isSystem) throw new ApiError(400, 'System roles cannot be deleted', 'SYSTEM_ROLE');
  const assigned = await CompanyMember.countDocuments({ companyId, roleId: role._id });
  if (assigned > 0) {
    throw new ApiError(409, 'Role is assigned to members. Reassign them before deleting it.', 'ROLE_IN_USE');
  }
  await role.deleteOne();
  return { deleted: true };
};
