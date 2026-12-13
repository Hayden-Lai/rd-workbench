import { z } from 'zod';

import { TASK_STATUSES } from './task-status';

export const TaskIdParamSchema = z.coerce.number().int().positive();

export const TaskListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(TASK_STATUSES).optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  owner: z.enum(['me']).optional(),
  sort: z.string().max(32).optional(),
});

export type TaskListQuery = z.infer<typeof TaskListQuerySchema>;

export const TransitionDtoSchema = z.object({
  to: z.enum(TASK_STATUSES),
  reason: z.string().max(500).optional(),
});

export type TransitionDto = z.infer<typeof TransitionDtoSchema>;

export const BlockDtoSchema = z.object({
  reason: z.string().min(1).max(500),
  follow_up_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '跟进日期格式应为 YYYY-MM-DD'),
});

export type BlockDto = z.infer<typeof BlockDtoSchema>;

export const ProgressDtoSchema = z.object({
  progress: z.number().int().min(0).max(100),
});

export type ProgressDto = z.infer<typeof ProgressDtoSchema>;
