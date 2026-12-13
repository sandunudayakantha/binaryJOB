import { z } from 'zod';
import { strongPassword } from '../../utils/password.js';

const limitsSchema = z.object({
  maxUsers: z.coerce.number().int().min(1),
  maxProjects: z.coerce.number().int().min(1),
});

export const createCompanySchema = z.object({
  body: z.object({
    name: z.string().min(2),
    slug: z.string().min(2).optional(),
    contactEmail: z.string().email().optional().or(z.literal('')),
    limits: limitsSchema,
    owner: z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: strongPassword,
    }),
  }),
});

export const updateCompanySchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).optional(),
    slug: z.string().min(2).optional(),
    contactEmail: z.string().email().optional().or(z.literal('')),
    limits: limitsSchema.partial().optional(),
  }),
});

export const companyStatusSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) }),
});

export const companyIdParamSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
});

export const listPasswordResetRequestsSchema = z.object({
  query: z.object({
    status: z.enum(['PENDING', 'RESOLVED', 'REJECTED']).optional(),
  }).optional(),
});

export const handlePasswordResetRequestSchema = z.object({
  params: z.object({ requestId: z.string().min(1) }),
  body: z.object({
    action: z.enum(['resolve', 'reject']),
    note: z.string().max(500).optional(),
  }),
});

export const resetUserPasswordSchema = z.object({
  params: z.object({ userId: z.string().min(1) }),
  body: z.object({
    newPassword: strongPassword,
  }),
});
