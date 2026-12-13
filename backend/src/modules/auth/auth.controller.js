import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { cookieOptions } from '../../utils/tokens.js';
import * as authService from './auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.cookie('refreshToken', result.refreshToken, cookieOptions);
  res.json(new ApiResponse({
    message: 'Logged in successfully',
    data: { user: result.user, memberships: result.memberships, accessToken: result.accessToken },
  }));
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  const tokens = await authService.refresh(token);
  res.cookie('refreshToken', tokens.refreshToken, cookieOptions);
  res.json(new ApiResponse({ message: 'Token refreshed', data: { accessToken: tokens.accessToken } }));
});

export const logout = asyncHandler(async (req, res) => {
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
  res.json(new ApiResponse({ message: 'Password updated', data }));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.requestPasswordReset(req.body);
  res.json(new ApiResponse({
    message: 'If the account exists, a password reset request was sent to the administrator.',
    data,
  }));
});
