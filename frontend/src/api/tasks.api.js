import { api } from './client.js';

export const tasksApi = {
  list: (companyId, projectId, params) => api.get(`/companies/${companyId}/projects/${projectId}/tasks`, { params }).then((r) => r.data),
  create: (companyId, projectId, payload) => {
    const form = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      if (k === 'attachments' && Array.isArray(v)) {
        v.forEach((file) => form.append('attachments', file));
      } else if (Array.isArray(v)) {
        v.forEach((item) => form.append(`${k}[]`, item));
      } else {
        form.append(k, v);
      }
    });
    const hasFiles = Array.isArray(payload.attachments) && payload.attachments.length > 0;
    return api.post(`/companies/${companyId}/projects/${projectId}/tasks`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      actionLabel: hasFiles ? 'Creating task & uploading images' : 'Creating task',
    }).then((r) => r.data);
  },
  get: (companyId, taskId) => api.get(`/companies/${companyId}/tasks/${taskId}`).then((r) => r.data),
  update: (companyId, taskId, payload) => api.patch(`/companies/${companyId}/tasks/${taskId}`, payload, { actionLabel: 'Saving task changes' }).then((r) => r.data),
  changeState: (companyId, taskId, payload = {}) => {
    const { silent, ...body } = payload;
    return api.patch(`/companies/${companyId}/tasks/${taskId}/state`, body, {
      actionLabel: 'Updating status',
      actionSilent: silent === true,
    }).then((r) => r.data);
  },
  addNote: (companyId, taskId, note) => api.post(`/companies/${companyId}/tasks/${taskId}/notes`, { note }, { actionLabel: 'Adding note' }).then((r) => r.data),
  addAttachments: (companyId, taskId, files = []) => {
    const form = new FormData();
    files.forEach((f) => form.append('attachments', f));
    return api.post(`/companies/${companyId}/tasks/${taskId}/attachments`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      actionLabel: files.length > 1 ? 'Uploading images' : 'Uploading image',
    }).then((r) => r.data);
  },
  remove: (companyId, taskId) => api.delete(`/companies/${companyId}/tasks/${taskId}`, { actionLabel: 'Deleting task' }).then((r) => r.data),
  myTasks: (companyId, params) => api.get(`/companies/${companyId}/tasks/my`, { params }).then((r) => r.data),
};
