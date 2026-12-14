import { z } from 'zod';

export const PeriodMonthParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM')
  .refine((value) => {
    const month = Number(value.slice(5, 7));
    return month >= 1 && month <= 12;
  }, '月份必须在 01–12 之间');

export type PeriodMonthParam = z.infer<typeof PeriodMonthParamSchema>;

export const PeriodCreateBodySchema = z.object({
  month: PeriodMonthParamSchema,
});

export type PeriodCreateBody = z.infer<typeof PeriodCreateBodySchema>;
