import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logoUrl: { type: String, default: '' },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    limits: {
      maxUsers: { type: Number, required: true, min: 1, default: 10 },
      maxProjects: { type: Number, required: true, min: 1, default: 10 },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    contactEmail: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Company = mongoose.model('Company', companySchema);
