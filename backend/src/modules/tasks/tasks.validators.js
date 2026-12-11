import { z } from 'zod';

export const createTaskSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  body: z.object({
    title: z.string().min(2),
    description: z.string().optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    stateId: z.string().optional(),
    assignees: z.array(z.string()).optional(),
    plannedDate: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
    tags: z.array(z.string()).optional(),
  }),
});

export const listTasksSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  query: z.object({
    stateId: z.string().optional(),
    assignee: z.string().optional(),
    plannedDate: z.string().optional(),
    search: z.string().optional(),
  }).optional(),
});

export const taskParamSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
});

export const updateTaskSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    assignees: z.array(z.string()).optional(),
    plannedDate: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
    tags: z.array(z.string()).optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});

export const changeStateSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({ toStateId: z.string().min(1), note: z.string().optional() }),
});

export const addNoteSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({ note: z.string().min(1) }),
});
