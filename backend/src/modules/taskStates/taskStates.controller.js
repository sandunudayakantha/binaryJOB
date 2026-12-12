import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as service from './taskStates.service.js';

export const listStates = asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ data: await service.listStates(req.company._id) }));
});
export const createState = asyncHandler(async (req, res) => {
  res.status(201).json(new ApiResponse({ message: 'Task state created', data: await service.createState(req.company._id, req.body) }));
});
export const updateState = asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ message: 'Task state updated', data: await service.updateState(req.company._id, req.params.stateId, req.body) }));
});
export const deleteState = asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ message: 'Task state deleted', data: await service.deleteState(req.company._id, req.params.stateId) }));
});
export const reorderStates = asyncHandler(async (req, res) => {
  res.json(new ApiResponse({ message: 'Task states reordered', data: await service.reorderStates(req.company._id, req.body.orderedIds) }));
});

export const seedDefaultStates = asyncHandler(async (req, res) => {
  const result = await service.seedDefaultStates(req.company._id);
  const msg = result.created ? `Default states added (${result.created})` : 'Default states already exist';
  res.json(new ApiResponse({ message: msg, data: result.states, meta: { created: result.created } }));
});
