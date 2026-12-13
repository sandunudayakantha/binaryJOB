import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    platformRole: { type: String, enum: ['SUPER_ADMIN', 'USER'], default: 'USER' },
    isActive: { type: Boolean, default: true },
    avatarUrl: { type: String, default: '' },
    lastLoginAt: { type: Date },
    // Incremented on password change/reset. Access and refresh tokens that carry
    // an older version are rejected, invalidating existing sessions.
    tokenVersion: { type: Number, default: 0, required: true },
    // Set when an administrator seeds or resets an account with a temporary
    // password. The user must replace it before using the workspace.
    mustChangePassword: { type: Boolean, default: false },
    // Per-account lockout after repeated failed sign-ins (complements the
    // per-IP rate limiter so distributed guessing is also slowed down).
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    platformRole: this.platformRole,
    isActive: this.isActive,
    avatarUrl: this.avatarUrl,
    lastLoginAt: this.lastLoginAt,
    mustChangePassword: this.mustChangePassword,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
