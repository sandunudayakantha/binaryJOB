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
