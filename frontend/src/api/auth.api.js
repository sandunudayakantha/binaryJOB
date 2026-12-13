import { api } from './client.js';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  updateProfile: (payload) => api.patch('/auth/me', payload, { actionLabel: 'Saving profile' }).then((r) => r.data),
  changePassword: (payload) => api.patch('/auth/me/password', payload, { actionLabel: 'Updating password' }).then((r) => r.data),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data),
};
