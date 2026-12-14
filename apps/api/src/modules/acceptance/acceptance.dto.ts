import { z } from 'zod';

export const AcceptBodySchema = z.object({
  reason: z.string().max(2000).optional(),
}).default({});

export const RejectBodySchema = z.object({
  reason: z.string().max(2000).optional(),
}).default({});

export const BatchAcceptBodySchema = z.object({
  taskIds: z.array(z.union([z.string(), z.number()])).min(1).max(200),
});

export const AutoPassBodySchema = z.object({
  now: z.string().datetime().optional(),
});

export const AcceptanceQueueQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  status: z.enum(['pending', 'accepted', 'rejected']).optional(),
  workTypeCode: z.string().max(32).optional(),
});

export const AcceptanceTaskIdParamSchema = z.coerce.number().int().positive();
