import { api } from './client.js';

export const platformApi = {
  stats: () => api.get('/platform/stats').then((r) => r.data),
  listCompanies: () => api.get('/platform/companies').then((r) => r.data),
  createCompany: (payload) => api.post('/platform/companies', payload).then((r) => r.data),
  updateCompany: (id, payload) => api.patch(`/platform/companies/${id}`, payload).then((r) => r.data),
  setCompanyStatus: (id, status) => api.patch(`/platform/companies/${id}/status`, { status }).then((r) => r.data),
  listPasswordResetRequests: (status = 'PENDING') => api.get('/platform/password-reset-requests', { params: { status } }).then((r) => r.data),
  handlePasswordResetRequest: (requestId, payload) => api.patch(`/platform/password-reset-requests/${requestId}`, payload).then((r) => r.data),
  resetUserPassword: (userId, payload) => api.post(`/platform/users/${userId}/reset-password`, payload).then((r) => r.data),
};
