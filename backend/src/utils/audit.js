import { AuditLog } from '../models/AuditLog.js';

// Best-effort audit logging: a logging failure must never break the operation
// being audited, but it is surfaced to the server log.
export const audit = async ({ req, companyId, actorId, action, targetType, targetId, meta } = {}) => {
  try {
    await AuditLog.create({
      companyId: companyId || req?.company?._id,
      actorId: actorId || req?.user?._id,
      actorEmail: req?.user?.email || '',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      meta: meta || {},
      ip: req?.ip || '',
      userAgent: (req?.headers?.['user-agent'] || '').slice(0, 300),
    });
  } catch (err) {
    console.error('[audit] failed to write audit log', action, err?.message);
  }
};
