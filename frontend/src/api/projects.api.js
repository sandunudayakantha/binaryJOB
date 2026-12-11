import { api } from './client.js';

export const projectsApi = {
  list: (companyId) => api.get(`/companies/${companyId}/projects`).then((r) => r.data),
  create: (companyId, payload) => api.post(`/companies/${companyId}/projects`, payload).then((r) => r.data),
  get: (companyId, projectId) => api.get(`/companies/${companyId}/projects/${projectId}`).then((r) => r.data),
  update: (companyId, projectId, payload) => api.patch(`/companies/${companyId}/projects/${projectId}`, payload).then((r) => r.data),
  remove: (companyId, projectId) => api.delete(`/companies/${companyId}/projects/${projectId}`).then((r) => r.data),
  listMembers: (companyId, projectId) => api.get(`/companies/${companyId}/projects/${projectId}/members`).then((r) => r.data),
  addMember: (companyId, projectId, payload) => api.post(`/companies/${companyId}/projects/${projectId}/members`, payload).then((r) => r.data),
  removeMember: (companyId, projectId, userId) => api.delete(`/companies/${companyId}/projects/${projectId}/members/${userId}`).then((r) => r.data),
};
