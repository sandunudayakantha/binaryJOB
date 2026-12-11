import { z } from 'zod';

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
      password: z.string().min(6),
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
