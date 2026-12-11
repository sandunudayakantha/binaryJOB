import { z } from 'zod';

export const createProjectSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2),
    key: z.string().min(2).max(10),
    description: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
});

export const updateProjectSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).optional(),
    key: z.string().min(2).max(10).optional(),
    description: z.string().optional(),
    status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});

export const projectParamSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
});

export const addProjectMemberSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  body: z.object({
    userId: z.string().min(1),
    projectRole: z.enum(['OWNER', 'MANAGER', 'MEMBER']).default('MEMBER'),
  }),
});

export const updateProjectMemberSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1), userId: z.string().min(1) }),
  body: z.object({ projectRole: z.enum(['OWNER', 'MANAGER', 'MEMBER']) }),
});
