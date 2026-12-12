import { z } from 'zod';

export const MonthParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, '月份格式必须为 YYYY-MM');

export const DayParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式必须为 YYYY-MM-DD');

export const GenerateYearSchema = z.object({
  year: z.number().int().min(2000).max(2100),
});

export const UpdateDaySchema = z.object({
  kind: z.enum(['work', 'rest', 'adjust_work']),
  note: z.string().max(500).optional(),
  confirm: z.boolean().optional(),
  reason: z.string().optional(),
});

export type MonthParam = z.infer<typeof MonthParamSchema>;
export type DayParam = z.infer<typeof DayParamSchema>;
export type GenerateYearDto = z.infer<typeof GenerateYearSchema>;
export type UpdateDayDto = z.infer<typeof UpdateDaySchema>;
