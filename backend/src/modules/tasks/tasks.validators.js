import { z } from 'zod';
import { MAX_SEARCH_LENGTH } from '../../utils/escapeRegex.js';

export const createTaskSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  body: z.object({
    title: z.string().min(2).max(200),
    description: z.string().max(20000).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    stateId: z.string().optional(),
    assignees: z.array(z.string()).max(100).optional(),
    plannedDate: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
    tags: z.array(z.string().max(50)).max(50).optional(),
  }),
});

const pagination = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
};

export const listTasksSchema = z.object({
  params: z.object({ companyId: z.string().min(1), projectId: z.string().min(1) }),
  query: z.object({
    stateId: z.string().optional(),
    assignee: z.string().optional(),
    plannedDate: z.string().optional(),
    search: z.string().max(MAX_SEARCH_LENGTH).optional(),
    ...pagination,
  }).optional(),
});

export const taskParamSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
});

export const updateTaskSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    description: z.string().max(20000).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    assignees: z.array(z.string()).max(100).optional(),
    plannedDate: z.string().nullable().optional(),
    dueDate: z.string().nullable().optional(),
    tags: z.array(z.string().max(50)).max(50).optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});

export const changeStateSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({ toStateId: z.string().min(1), note: z.string().max(2000).optional() }),
});

export const addNoteSchema = z.object({
  params: z.object({ companyId: z.string().min(1), taskId: z.string().min(1) }),
  body: z.object({ note: z.string().min(1).max(5000) }),
});
