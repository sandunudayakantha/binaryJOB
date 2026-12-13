import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import * as service from './members.service.js';

export const listMembers = asyncHandler(async (req, res) => {
  const data = await service.listMembers(req.company._id);
  res.json(new ApiResponse({ data }));
});

export const addMember = asyncHandler(async (req, res) => {
  const data = await service.addMember(req.company, req.body, req.user, req.membership);
  await audit({
    req,
    action: 'MEMBER_ADDED',
    targetType: 'CompanyMember',
    targetId: data._id,
    meta: { email: data.userId?.email, role: data.roleId?.slug, isOwner: data.isOwner },
  });
  res.status(201).json(new ApiResponse({ message: 'Member added', data }));
});

export const updateMember = asyncHandler(async (req, res) => {
  const data = await service.updateMember(req.company, req.params.memberId, req.body, req.user, req.membership);
  await audit({
    req,
    action: 'MEMBER_UPDATED',
    targetType: 'CompanyMember',
    targetId: data._id,
    meta: { fields: Object.keys(req.body), role: data.roleId?.slug, isOwner: data.isOwner, status: data.status },
  });
  res.json(new ApiResponse({ message: 'Member updated', data }));
});

export const resetMemberPassword = asyncHandler(async (req, res) => {
  const data = await service.resetMemberPassword(req.company, req.params.memberId, req.user, req.body.newPassword);
  await audit({
    req,
    action: 'MEMBER_PASSWORD_RESET',
    targetType: 'User',
    targetId: data.userId,
  });
  res.json(new ApiResponse({ message: 'Member password reset', data }));
});

export const listPasswordResetRequests = asyncHandler(async (req, res) => {
  const data = await service.listPasswordResetRequests(req.company._id, req.query?.status || 'PENDING');
  res.json(new ApiResponse({ data }));
});

export const handlePasswordResetRequest = asyncHandler(async (req, res) => {
  const data = await service.handlePasswordResetRequest(req.company, req.params.requestId, req.user, req.body);
  await audit({
    req,
    action: req.body.action === 'reject' ? 'PASSWORD_RESET_REJECTED' : 'PASSWORD_RESET_RESOLVED',
    targetType: 'PasswordResetRequest',
    targetId: data._id,
  });
  res.json(new ApiResponse({ message: 'Password reset request updated', data }));
});
