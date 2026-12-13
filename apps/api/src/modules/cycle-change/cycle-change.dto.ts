import { z } from 'zod';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式应为 YYYY-MM-DD');
const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM');

const monthAllocSchema = z.object({
  month: monthSchema,
  planDays: z.number().positive(),
});

export const CreateCycleChangeSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const DecisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  comment: z.string().max(2000).optional(),
});

export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const CycleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  taskId: z.coerce.number().int().positive().optional(),
});

export const CycleIdParamSchema = z.coerce.number().int().positive();
