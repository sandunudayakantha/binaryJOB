import { z } from 'zod';
import { strongPassword } from '../../utils/password.js';

export const companyParam = z.object({ params: z.object({ companyId: z.string().min(1) }) });

export const addMemberSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password: strongPassword.optional(),
    roleId: z.string().min(1),
  }),
});

export const updateMemberSchema = z.object({
  params: z.object({ companyId: z.string().min(1), memberId: z.string().min(1) }),
  body: z.object({
    roleId: z.string().min(1).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    isOwner: z.boolean().optional(),
    permissionOverrides: z.object({
      grant: z.array(z.string()).optional(),
      revoke: z.array(z.string()).optional(),
    }).optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});

export const resetMemberPasswordSchema = z.object({
  params: z.object({ companyId: z.string().min(1), memberId: z.string().min(1) }),
  body: z.object({
    newPassword: strongPassword,
  }),
});

export const listPasswordResetRequestsSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  query: z.object({
    status: z.enum(['PENDING', 'RESOLVED', 'REJECTED']).optional(),
  }).optional(),
});

export const handlePasswordResetRequestSchema = z.object({
  params: z.object({ companyId: z.string().min(1), requestId: z.string().min(1) }),
  body: z.object({
    action: z.enum(['resolve', 'reject']),
    note: z.string().max(500).optional(),
  }),
});
