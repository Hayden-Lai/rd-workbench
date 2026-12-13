import { z } from 'zod';

export const DashboardMonthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM'),
});

export const DashboardMetricsQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

export const DashboardTasksQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z
    .enum(['due_date', '-due_date', 'priority', '-priority', 'created_at', '-created_at'])
    .optional(),
});
