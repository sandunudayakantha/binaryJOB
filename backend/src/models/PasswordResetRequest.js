import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: '' },
    targetType: { type: String, enum: ['COMPANY_ADMIN', 'SUPER_ADMIN'], required: true, index: true },
    companyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Company' }], // for COMPANY_ADMIN requests
    status: { type: String, enum: ['PENDING', 'RESOLVED', 'REJECTED'], default: 'PENDING', index: true },
    note: { type: String, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    resolutionNote: { type: String, default: '' },
  },
  { timestamps: true }
);

schema.index({ status: 1, targetType: 1, createdAt: -1 });

export const PasswordResetRequest = mongoose.model('PasswordResetRequest', schema);
