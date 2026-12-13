import { z } from 'zod';

const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: '日期格式应为 YYYY-MM-DD',
});

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, {
  message: '月份格式应为 YYYY-MM',
});

const planDaysSchema = z
  .number()
  .positive()
  .refine((value) => Math.abs(value * 2 - Math.round(value * 2)) < 1e-9, {
    message: '计划人天必须按 0.5 步进',
  });

const dodItemSchema = z.object({
  name: z.string().min(1).max(200),
  criteria: z.string().min(1).max(2000),
  evidence: z.string().min(1).max(2000),
});

const monthAllocItemSchema = z.object({
  month: monthSchema,
  plan_days: planDaysSchema,
});

export const TaskIdParamSchema = z.coerce.number().int().positive();

export const CreateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200),
    category: z.enum(['A', 'B', 'C', 'D', 'W4']),
    work_type_code: z.string().min(1).max(50),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']),
    owner_id: z.number().int().positive(),
    start_date: dateStringSchema,
    due_date: dateStringSchema,
    plan_days: planDaysSchema,
    dod: z.array(dodItemSchema),
    is_cross_month: z.boolean().default(false),
    month_allocs: z.array(monthAllocItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
  })
  .refine((data) => data.start_date <= data.due_date, {
    message: '开始日期不能晚于截止日期',
    path: ['start_date'],
  })
  .refine(
    (data) => {
      if (data.is_cross_month) {
        if (!data.month_allocs || data.month_allocs.length === 0) {
          return false;
        }
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      if (data.month_allocs && data.month_allocs.length > 0) {
        return false;
      }
      return true;
    },
    {
      message:
        '跨月任务必须提供 month_allocs 且各月人天之和等于 plan_days；非跨月任务不能提供 month_allocs',
      path: ['month_allocs'],
    },
  );

export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;

export const UpdateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dod: z.array(dodItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
    owner_id: z.number().int().positive().optional(),
    start_date: dateStringSchema.optional(),
    due_date: dateStringSchema.optional(),
    plan_days: planDaysSchema.optional(),
    is_cross_month: z.boolean().optional(),
    month_allocs: z.array(monthAllocItemSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  })
  .refine(
    (data) => {
      if (
        data.start_date !== undefined &&
        data.due_date !== undefined &&
        data.start_date > data.due_date
      ) {
        return false;
      }

      if (
        data.is_cross_month === true &&
        data.plan_days !== undefined &&
        data.month_allocs !== undefined
      ) {
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      return true;
    },
    {
      message: '跨月任务的 month_allocs 各月人天之和必须等于 plan_days',
      path: ['month_allocs'],
    },
  );

export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;
