import { ApiError } from '../../utils/ApiError.js';
import { TaskState } from '../../models/TaskState.js';
import { slugify } from '../../utils/slug.js';

export const listStates = async (companyId) => TaskState.find({ companyId }).sort({ order: 1, createdAt: 1 });

export const createState = async (companyId, payload) => {
  const key = slugify(payload.key || payload.name).replace(/-/g, '_');
  const exists = await TaskState.findOne({ companyId, key });
  if (exists) throw new ApiError(409, 'Task state key already exists', 'STATE_EXISTS');
  const max = await TaskState.findOne({ companyId }).sort({ order: -1 }).select('order');
  const state = await TaskState.create({
    companyId,
    name: payload.name.trim(),
    key,
    color: payload.color || '#64748b',
    order: (max?.order ?? -1) + 1,
    isDefault: !!payload.isDefault,
    isTerminal: !!payload.isTerminal,
  });
  if (state.isDefault) {
    await TaskState.updateMany({ companyId, _id: { $ne: state._id } }, { $set: { isDefault: false } });
  }
  return state;
};

export const updateState = async (companyId, stateId, payload) => {
  const state = await TaskState.findOne({ _id: stateId, companyId });
  if (!state) throw new ApiError(404, 'Task state not found', 'STATE_NOT_FOUND');
  if (payload.name) state.name = payload.name.trim();
  if (payload.key) state.key = slugify(payload.key).replace(/-/g, '_');
  if (payload.color !== undefined) state.color = payload.color;
  if (payload.isTerminal !== undefined) state.isTerminal = payload.isTerminal;
  if (payload.order !== undefined) state.order = payload.order;
  if (payload.isDefault !== undefined) state.isDefault = payload.isDefault;
  await state.save();
  if (state.isDefault) {
    await TaskState.updateMany({ companyId, _id: { $ne: state._id } }, { $set: { isDefault: false } });
  }
  return state;
};

export const deleteState = async (companyId, stateId) => {
  const state = await TaskState.findOne({ _id: stateId, companyId });
  if (!state) throw new ApiError(404, 'Task state not found', 'STATE_NOT_FOUND');
  const count = await TaskState.countDocuments({ companyId });
  if (count <= 1) throw new ApiError(400, 'Company must have at least one task state', 'LAST_STATE');
  await state.deleteOne();
  // ensure one default remains
  const hasDefault = await TaskState.findOne({ companyId, isDefault: true });
  if (!hasDefault) {
    const first = await TaskState.findOne({ companyId }).sort({ order: 1 });
    if (first) { first.isDefault = true; await first.save(); }
  }
  return { deleted: true };
};

export const reorderStates = async (companyId, orderedIds) => {
  const states = await TaskState.find({ companyId });
  const ids = new Set(states.map((s) => String(s._id)));
  for (const id of orderedIds) {
    if (!ids.has(String(id))) throw new ApiError(400, 'Invalid state id in reorder list', 'INVALID_STATE_ID');
  }
  await Promise.all(orderedIds.map((id, index) => TaskState.updateOne({ _id: id, companyId }, { $set: { order: index } })));
  return listStates(companyId);
};
