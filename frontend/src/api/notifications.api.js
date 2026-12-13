import { api } from './client.js';

export const notificationsApi = {
  list: (companyId, params) => api.get(`/companies/${companyId}/notifications`, { params }).then((r) => r.data),
  unreadCount: (companyId) => api.get(`/companies/${companyId}/notifications/unread-count`).then((r) => r.data),
  markRead: (companyId, notificationId) => api.patch(`/companies/${companyId}/notifications/${notificationId}/read`).then((r) => r.data),
  markAllRead: (companyId) => api.post(`/companies/${companyId}/notifications/read-all`).then((r) => r.data),
};
