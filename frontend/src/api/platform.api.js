import { api } from './client.js';

export const platformApi = {
  stats: () => api.get('/platform/stats').then((r) => r.data),
  listCompanies: () => api.get('/platform/companies').then((r) => r.data),
  createCompany: (payload) => api.post('/platform/companies', payload, { actionLabel: 'Creating company' }).then((r) => r.data),
  updateCompany: (id, payload) => api.patch(`/platform/companies/${id}`, payload, { actionLabel: 'Saving company changes' }).then((r) => r.data),
  setCompanyStatus: (id, status) => api.patch(`/platform/companies/${id}/status`, { status }, { actionLabel: 'Updating company status' }).then((r) => r.data),
  listPasswordResetRequests: (status = 'PENDING') => api.get('/platform/password-reset-requests', { params: { status } }).then((r) => r.data),
  handlePasswordResetRequest: (requestId, payload) => api.patch(`/platform/password-reset-requests/${requestId}`, payload, { actionLabel: 'Updating reset request' }).then((r) => r.data),
  resetUserPassword: (userId, payload) => api.post(`/platform/users/${userId}/reset-password`, payload, { actionLabel: 'Resetting password' }).then((r) => r.data),
};
