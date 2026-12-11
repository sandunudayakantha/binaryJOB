import mongoose from 'mongoose';

const taskStateSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    color: { type: String, default: '#64748b' },
    order: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
    isTerminal: { type: Boolean, default: false },
  },
  { timestamps: true }
);

taskStateSchema.index({ companyId: 1, key: 1 }, { unique: true });

export const TaskState = mongoose.model('TaskState', taskStateSchema);
