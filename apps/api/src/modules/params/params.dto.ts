import { z } from 'zod';

export const MonthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM')
  .refine((month) => {
    const monthPart = Number(month.slice(5, 7));
    return monthPart >= 1 && monthPart <= 12;
  }, '月份必须在 01–12 之间');

const windowParamSchema = z.number().int().positive();
const percentageParamSchema = z.number().int().min(0).max(100);

export const ParamsObjectSchema = z
  .object({
    evidence_deadline_workday: windowParamSchema,
    acceptance_window_workdays: windowParamSchema,
    settlement_window_workdays: windowParamSchema,
    appeal_window_workdays: windowParamSchema,
    cycle_change_review_workdays: windowParamSchema,
    settlement_overdue_workdays: windowParamSchema,
    content_eval_remind_workdays: windowParamSchema,
    content_eval_escalate_workdays: windowParamSchema,
    support_confirm_workdays: windowParamSchema,
    sample_rate: percentageParamSchema,
    cross_month_cap: percentageParamSchema,
    buffer_rate: percentageParamSchema,
    attention_rate: percentageParamSchema,
  })
  .partial()
  .catchall(z.unknown())
  .refine((obj) => Object.keys(obj).length > 0, {
    message: '参数不能为空',
  });

export const UpdateParamsDtoSchema = z.object({
  reason: z.string().min(10, '原因至少 10 个字符'),
  confirm: z.boolean().refine((value) => value === true, {
    message: '必须二次确认',
  }),
  effectiveMonth: MonthSchema.optional(),
  params: ParamsObjectSchema,
});

export type UpdateParamsDto = z.infer<typeof UpdateParamsDtoSchema>;
