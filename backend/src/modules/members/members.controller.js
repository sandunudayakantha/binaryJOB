import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './members.service.js';

export const listMembers = asyncHandler(async (req, res) => {
  const data = await service.listMembers(req.company._id);
  res.json(new ApiResponse({ data }));
});

export const addMember = asyncHandler(async (req, res) => {
  const data = await service.addMember(req.company, req.body, req.user._id);
  res.status(201).json(new ApiResponse({ message: 'Member added', data }));
});

export const updateMember = asyncHandler(async (req, res) => {
  const data = await service.updateMember(req.company, req.params.memberId, req.body);
  res.json(new ApiResponse({ message: 'Member updated', data }));
});

export const resetMemberPassword = asyncHandler(async (req, res) => {
  const data = await service.resetMemberPassword(req.company, req.params.memberId, req.user, req.body.newPassword);
  res.json(new ApiResponse({ message: 'Member password reset', data }));
});

export const listPasswordResetRequests = asyncHandler(async (req, res) => {
  const data = await service.listPasswordResetRequests(req.company._id, req.query?.status || 'PENDING');
  res.json(new ApiResponse({ data }));
});

export const handlePasswordResetRequest = asyncHandler(async (req, res) => {
  const data = await service.handlePasswordResetRequest(req.company, req.params.requestId, req.user, req.body);
  res.json(new ApiResponse({ message: 'Password reset request updated', data }));
});
