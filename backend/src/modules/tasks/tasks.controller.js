import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './tasks.service.js';

const parseBody = (body) => {
  const out = { ...body };
  if (out['assignees[]']) { out.assignees = [].concat(out['assignees[]']); delete out['assignees[]']; }
  if (typeof out.assignees === 'string') {
    try { out.assignees = JSON.parse(out.assignees); } catch { out.assignees = out.assignees ? [out.assignees] : []; }
  }
  if (out.assignees && !Array.isArray(out.assignees)) out.assignees = [out.assignees];
  if (out['tags[]']) { out.tags = [].concat(out['tags[]']); delete out['tags[]']; }
  if (typeof out.tags === 'string') { try { out.tags = JSON.parse(out.tags); } catch { out.tags = out.tags ? [out.tags] : []; } }
  return out;
};

export const createTask = asyncHandler(async (req, res) => {
  const payload = parseBody(req.body);
  const data = await service.createTask(req.company._id, req.params.projectId, req.user._id, payload, req.files || [], {
    permissions: req.permissions || [],
    isOwner: !!req.membership?.isOwner,
  });
  res.status(201).json(new ApiResponse({ message: 'Task created', data }));
});

export const listTasks = asyncHandler(async (req, res) => {
  const data = await service.listTasks(req.company._id, req.params.projectId, req.query);
  res.json(new ApiResponse({ data }));
});

export const getTask = asyncHandler(async (req, res) => {
  const data = await service.getTask(req.company._id, req.params.taskId);
  res.json(new ApiResponse({ data }));
});

export const updateTask = asyncHandler(async (req, res) => {
  const data = await service.updateTask(req.company._id, req.params.taskId, req.user, req.body, {
    permissions: req.permissions || [],
    isOwner: !!req.membership?.isOwner,
  });
  res.json(new ApiResponse({ message: 'Task updated', data }));
});

export const changeTaskState = asyncHandler(async (req, res) => {
  const data = await service.changeTaskState(req.company._id, req.params.taskId, req.user, req.body, {
    permissions: req.permissions || [],
    isOwner: !!req.membership?.isOwner,
  });
  res.json(new ApiResponse({ message: 'Task state updated', data }));
});

export const addNote = asyncHandler(async (req, res) => {
  const data = await service.addNote(req.company._id, req.params.taskId, req.user, req.body.note, {
    permissions: req.permissions || [],
    isOwner: !!req.membership?.isOwner,
  });
  res.status(201).json(new ApiResponse({ message: 'Note added', data }));
});

export const addAttachments = asyncHandler(async (req, res) => {
  const data = await service.addAttachments(req.company._id, req.params.taskId, req.user._id, req.files || []);
  res.json(new ApiResponse({ message: 'Attachments uploaded', data }));
});

export const deleteTask = asyncHandler(async (req, res) => {
  const data = await service.deleteTask(req.company._id, req.params.taskId, req.user, {
    permissions: req.permissions || [],
    isOwner: !!req.membership?.isOwner,
  });
  res.json(new ApiResponse({ message: 'Task deleted', data }));
});

export const listMyTasks = asyncHandler(async (req, res) => {
  const data = await service.listMyTasks(req.company._id, req.user._id, req.query);
  res.json(new ApiResponse({ data }));
});
