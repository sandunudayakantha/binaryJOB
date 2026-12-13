import { api } from './client.js';

export const companyApi = {
  get: (companyId) => api.get(`/companies/${companyId}`).then((r) => r.data),
  stats: (companyId) => api.get(`/companies/${companyId}/stats`).then((r) => r.data),
  listMembers: (companyId) => api.get(`/companies/${companyId}/members`).then((r) => r.data),
  addMember: (companyId, payload) => api.post(`/companies/${companyId}/members`, payload).then((r) => r.data),
  updateMember: (companyId, memberId, payload) => api.patch(`/companies/${companyId}/members/${memberId}`, payload).then((r) => r.data),
  resetMemberPassword: (companyId, memberId, payload) => api.post(`/companies/${companyId}/members/${memberId}/reset-password`, payload).then((r) => r.data),
  listPasswordResetRequests: (companyId, status = 'PENDING') => api.get(`/companies/${companyId}/members/password-reset-requests`, { params: { status } }).then((r) => r.data),
  handlePasswordResetRequest: (companyId, requestId, payload) => api.patch(`/companies/${companyId}/members/password-reset-requests/${requestId}`, payload).then((r) => r.data),
  listRoles: (companyId) => api.get(`/companies/${companyId}/roles`).then((r) => r.data),
  createRole: (companyId, payload) => api.post(`/companies/${companyId}/roles`, payload).then((r) => r.data),
  updateRole: (companyId, roleId, payload) => api.patch(`/companies/${companyId}/roles/${roleId}`, payload).then((r) => r.data),
  deleteRole: (companyId, roleId) => api.delete(`/companies/${companyId}/roles/${roleId}`).then((r) => r.data),
  listStates: (companyId) => api.get(`/companies/${companyId}/task-states`).then((r) => r.data),
  createState: (companyId, payload) => api.post(`/companies/${companyId}/task-states`, payload).then((r) => r.data),
  updateState: (companyId, stateId, payload) => api.patch(`/companies/${companyId}/task-states/${stateId}`, payload).then((r) => r.data),
  deleteState: (companyId, stateId) => api.delete(`/companies/${companyId}/task-states/${stateId}`).then((r) => r.data),
  reorderStates: (companyId, orderedIds) => api.patch(`/companies/${companyId}/task-states/reorder`, { orderedIds }).then((r) => r.data),
  seedDefaultStates: (companyId) => api.post(`/companies/${companyId}/task-states/seed-defaults`).then((r) => r.data),
};
