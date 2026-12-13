import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import * as service from './platform.service.js';

export const createCompany = asyncHandler(async (req, res) => {
  const data = await service.createCompany(req.body, req.user._id);
  await audit({ req, companyId: data.company._id, action: 'PLATFORM_COMPANY_CREATED', targetType: 'Company', targetId: data.company._id, meta: { name: data.company.name } });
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
  await audit({ req, companyId: data._id, action: 'PLATFORM_COMPANY_UPDATED', targetType: 'Company', targetId: data._id, meta: { fields: Object.keys(req.body) } });
  res.json(new ApiResponse({ message: 'Company updated', data }));
});

export const setCompanyStatus = asyncHandler(async (req, res) => {
  const data = await service.setCompanyStatus(req.params.id, req.body.status);
  await audit({ req, companyId: data._id, action: 'PLATFORM_COMPANY_STATUS', targetType: 'Company', targetId: data._id, meta: { status: data.status } });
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
  await audit({
    req,
    action: req.body.action === 'reject' ? 'PLATFORM_RESET_REJECTED' : 'PLATFORM_RESET_RESOLVED',
    targetType: 'PasswordResetRequest',
    targetId: data._id,
  });
  res.json(new ApiResponse({ message: 'Password reset request updated', data }));
});

export const resetUserPassword = asyncHandler(async (req, res) => {
  const data = await service.resetUserPassword(req.params.userId, req.user, req.body.newPassword);
  await audit({ req, action: 'PLATFORM_USER_PASSWORD_RESET', targetType: 'User', targetId: data.userId });
  res.json(new ApiResponse({ message: 'User password reset', data }));
});
