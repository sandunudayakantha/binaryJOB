import mongoose from 'mongoose';

const taskActivitySchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['CREATED', 'UPDATED', 'STATE_CHANGED', 'NOTE_ADDED', 'ASSIGNED', 'ATTACHMENT_ADDED', 'ATTACHMENT_REMOVED'],
      required: true,
    },
    fromStateId: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskState' },
    toStateId: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskState' },
    note: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

taskActivitySchema.index({ taskId: 1, createdAt: -1 });
taskActivitySchema.index({ companyId: 1, createdAt: -1 });

export const TaskActivity = mongoose.model('TaskActivity', taskActivitySchema);
