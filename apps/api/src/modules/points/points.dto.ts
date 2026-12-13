import { z } from 'zod';

export const PointsQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM'),
  userId: z.coerce.number().int().positive().optional(),
});
