import mongoose from 'mongoose';

const projectMemberSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectRole: { type: String, enum: ['OWNER', 'MANAGER', 'MEMBER'], default: 'MEMBER' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });
projectMemberSchema.index({ companyId: 1, userId: 1 });

export const ProjectMember = mongoose.model('ProjectMember', projectMemberSchema);
