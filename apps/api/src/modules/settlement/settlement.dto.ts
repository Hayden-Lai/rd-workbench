import { z } from 'zod';

export const SettlementPeriodBodySchema = z.object({
  periodId: z.coerce.number().int().positive(),
});

export const SettlementCheckQuerySchema = z.object({
  periodId: z.coerce.number().int().positive(),
});

export const SettlementPeriodParamSchema = z.coerce.number().int().positive();

export const SettlementMeQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
});
