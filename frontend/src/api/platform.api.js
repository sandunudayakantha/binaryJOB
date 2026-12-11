import { api } from './client.js';

export const platformApi = {
  stats: () => api.get('/platform/stats').then((r) => r.data),
  listCompanies: () => api.get('/platform/companies').then((r) => r.data),
  createCompany: (payload) => api.post('/platform/companies', payload).then((r) => r.data),
  updateCompany: (id, payload) => api.patch(`/platform/companies/${id}`, payload).then((r) => r.data),
  setCompanyStatus: (id, status) => api.patch(`/platform/companies/${id}/status`, { status }).then((r) => r.data),
};
