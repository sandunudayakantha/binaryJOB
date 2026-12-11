import { z } from 'zod';

export const companyParam = z.object({ params: z.object({ companyId: z.string().min(1) }) });

export const addMemberSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6).optional(),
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
