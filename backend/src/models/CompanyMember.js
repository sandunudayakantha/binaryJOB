import mongoose from 'mongoose';

const companyMemberSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'INVITED'], default: 'ACTIVE' },
    isOwner: { type: Boolean, default: false },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
    // Per-user access overrides (admin can grant/revoke specific permissions for this member)
    permissionOverrides: {
      grant: [{ type: String }],
      revoke: [{ type: String }],
    },
  },
  { timestamps: true }
);

companyMemberSchema.index({ companyId: 1, userId: 1 }, { unique: true });
companyMemberSchema.index({ userId: 1, status: 1 });
companyMemberSchema.index({ companyId: 1, status: 1 });

export const CompanyMember = mongoose.model('CompanyMember', companyMemberSchema);
