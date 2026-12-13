import { z } from 'zod';

export const createRoleSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).max(60),
    description: z.string().max(500).optional(),
    permissions: z.array(z.string()).default([]),
  }),
});

export const updateRoleSchema = z.object({
  params: z.object({ companyId: z.string().min(1), roleId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).max(60).optional(),
    description: z.string().max(500).optional(),
    permissions: z.array(z.string()).optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});
