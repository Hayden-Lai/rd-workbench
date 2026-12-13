import { z } from 'zod';

export const PlanMonthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM');

export const PlanMonthQuerySchema = z.object({
  month: PlanMonthSchema,
});

export const PlanMonthBodySchema = z.object({
  month: PlanMonthSchema,
});

export const PlanObjectionSchema = z.object({
  month: PlanMonthSchema,
  scope: z.string().min(1).max(200),
  reason: z.string().min(1).max(2000),
});

export const ResolveObjectionSchema = z.object({
  resolution: z.string().min(1).max(2000),
  accept: z.boolean(),
  reason: z.string().min(1).max(2000),
});

export const PlanIdParamSchema = z.coerce.number().int().positive();
