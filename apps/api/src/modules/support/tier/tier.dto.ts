import { z } from 'zod';

export const TierEvaluateSchema = z.object({
  tier: z.enum(['S1', 'S2', 'S2L']).optional(),
});

export const TierApproveSchema = z.object({
  approve: z.boolean().default(true),
  reason: z.string().max(2000).optional(),
});

export const SupportEvidenceSchema = z.object({
  root_cause: z.string().min(1).max(2000),
  action: z.string().min(1).max(2000),
  verification: z.string().min(1).max(2000),
});

export const SupportConfirmSchema = z.object({
  confirmed: z.boolean().default(true),
  reason: z.string().max(2000).optional(),
});

export const SupportReopenSchema = z.object({
  reason: z.string().min(1).max(2000),
});

export const SupportTierIdParamSchema = z.coerce.number().int().positive();

export const LowSupportMonthQuerySchema = z.object({
  userId: z.coerce.number().int().positive(),
  month: z.string().regex(/^\d{4}-\d{2}$/),
});
