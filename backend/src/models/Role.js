import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
    isSystem: { type: Boolean, default: false },
    // Bumped when new permission strings are introduced so existing roles can
    // be upgraded once without overriding later admin changes.
    permissionsVersion: { type: Number, default: 3 },
  },
  { timestamps: true }
);

roleSchema.index({ companyId: 1, slug: 1 }, { unique: true });

export const Role = mongoose.model('Role', roleSchema);
