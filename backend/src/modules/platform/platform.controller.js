import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './platform.service.js';

export const createCompany = asyncHandler(async (req, res) => {
  const data = await service.createCompany(req.body, req.user._id);
  res.status(201).json(new ApiResponse({ message: 'Company created', data }));
});

export const listCompanies = asyncHandler(async (req, res) => {
  const data = await service.listCompanies();
  res.json(new ApiResponse({ data }));
});

export const getCompany = asyncHandler(async (req, res) => {
  const data = await service.getCompany(req.params.id);
  res.json(new ApiResponse({ data }));
});

export const updateCompany = asyncHandler(async (req, res) => {
  const data = await service.updateCompany(req.params.id, req.body);
  res.json(new ApiResponse({ message: 'Company updated', data }));
});

export const setCompanyStatus = asyncHandler(async (req, res) => {
  const data = await service.setCompanyStatus(req.params.id, req.body.status);
  res.json(new ApiResponse({ message: `Company ${data.status.toLowerCase()}`, data }));
});

export const getStats = asyncHandler(async (req, res) => {
  const data = await service.getPlatformStats();
  res.json(new ApiResponse({ data }));
});

export const listPasswordResetRequests = asyncHandler(async (req, res) => {
  const data = await service.listPasswordResetRequests(req.query?.status || 'PENDING');
  res.json(new ApiResponse({ data }));
});

export const handlePasswordResetRequest = asyncHandler(async (req, res) => {
  const data = await service.handlePasswordResetRequest(req.params.requestId, req.user, req.body);
  res.json(new ApiResponse({ message: 'Password reset request updated', data }));
});

export const resetUserPassword = asyncHandler(async (req, res) => {
  const data = await service.resetUserPassword(req.params.userId, req.user, req.body.newPassword);
  res.json(new ApiResponse({ message: 'User password reset', data }));
});
