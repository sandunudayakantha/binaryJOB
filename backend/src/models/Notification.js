import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: {
      type: String,
      enum: [
        'TASK_ASSIGNED',
        'TASK_CREATED',
        'TASK_UPDATED',
        'TASK_STATE_CHANGED',
        'TASK_NOTE_ADDED',
        'TASK_ATTACHMENT_ADDED',
        'TASK_DELETED',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    // Task details are copied here so the notification still reads well after a
    // task is deleted or renamed.
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    taskTitle: { type: String, default: '' },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    projectName: { type: String, default: '' },
    readAt: { type: Date, default: null },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ userId: 1, companyId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, companyId: 1, readAt: 1 });
notificationSchema.index({ companyId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
