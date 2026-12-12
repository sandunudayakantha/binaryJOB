import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now },
    provider: { type: String, default: 'local' }, // 'cloudinary' | 'local'
    publicId: { type: String, default: '' }, // Cloudinary public_id (for future delete/manage)
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    stateId: { type: mongoose.Schema.Types.ObjectId, ref: 'TaskState', required: true },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    plannedDate: { type: Date },
    dueDate: { type: Date },
    attachments: [attachmentSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Number, default: 0 },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

taskSchema.index({ projectId: 1, plannedDate: 1 });
taskSchema.index({ projectId: 1, stateId: 1 });
taskSchema.index({ companyId: 1, assignees: 1 });

export const Task = mongoose.model('Task', taskSchema);
