import { z } from 'zod';

export const createStateSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2),
    key: z.string().min(2).optional(),
    color: z.string().optional(),
    isDefault: z.boolean().optional(),
    isTerminal: z.boolean().optional(),
  }),
});

export const updateStateSchema = z.object({
  params: z.object({ companyId: z.string().min(1), stateId: z.string().min(1) }),
  body: z.object({
    name: z.string().min(2).optional(),
    key: z.string().min(2).optional(),
    color: z.string().optional(),
    isDefault: z.boolean().optional(),
    isTerminal: z.boolean().optional(),
    order: z.number().int().optional(),
  }).refine((b) => Object.keys(b).length > 0, 'At least one field is required'),
});

export const reorderSchema = z.object({
  params: z.object({ companyId: z.string().min(1) }),
  body: z.object({ orderedIds: z.array(z.string().min(1)).min(1) }),
});
