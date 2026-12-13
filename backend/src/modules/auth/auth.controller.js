import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { cookieOptions } from '../../utils/tokens.js';
import { audit } from '../../utils/audit.js';
import * as authService from './auth.service.js';

const requestContext = (req) => ({
  ip: req.ip || '',
  userAgent: req.headers['user-agent'] || '',
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, requestContext(req));
  res.cookie('refreshToken', result.refreshToken, cookieOptions);
  await audit({ req, actorId: result.user.id, action: 'AUTH_LOGIN', targetType: 'User', targetId: result.user.id });
  res.json(new ApiResponse({
    message: 'Logged in successfully',
    data: { user: result.user, memberships: result.memberships, accessToken: result.accessToken },
  }));
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  const tokens = await authService.refresh(token, requestContext(req));
  res.cookie('refreshToken', tokens.refreshToken, cookieOptions);
  res.json(new ApiResponse({ message: 'Token refreshed', data: { accessToken: tokens.accessToken } }));
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.refreshToken);
  res.clearCookie('refreshToken', { ...cookieOptions, maxAge: 0 });
  res.json(new ApiResponse({ message: 'Logged out' }));
});

export const me = asyncHandler(async (req, res) => {
  const data = await authService.me(req.user._id);
  res.json(new ApiResponse({ data }));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = await authService.updateProfile(req.user._id, req.body);
  res.json(new ApiResponse({ message: 'Profile updated', data }));
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user._id, req.body);
  await audit({ req, action: 'AUTH_PASSWORD_CHANGED', targetType: 'User', targetId: req.user._id });
  // End the current session too: the client will be prompted to sign in again.
  res.clearCookie('refreshToken', { ...cookieOptions, maxAge: 0 });
  res.json(new ApiResponse({ message: 'Password updated. Please sign in again on your other devices.', data }));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  // Generic response for every input, including unknown accounts.
  await authService.requestPasswordReset(req.body);
  res.json(new ApiResponse({
    message: 'If the account exists, a password reset request was sent to the administrator.',
    data: { requested: true },
  }));
});
