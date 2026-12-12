import { z } from 'zod';

const codeSchema = z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/);
const nameSchema = z.string().min(2).max(100);
const categorySchema = z.string().min(2).max(50);
const acceptModeSchema = z.enum(['full', 'sample']);
const descriptionSchema = z.string().max(500);
const reasonSchema = z.string().max(500);

const fixedPointsSchema = z
  .number()
  .min(0)
  .max(1000)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9, {
    message: 'fixed_points 最多保留 2 位小数',
  });

const defaultDaysSchema = z
  .number()
  .min(0.5)
  .max(100)
  .refine((value) => Math.abs(value * 2 - Math.round(value * 2)) < 1e-9, {
    message: 'default_days 必须按 0.5 步进',
  });

const optionalBooleanQuerySchema = z.preprocess((value) => {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return value;
}, z.boolean().optional());

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;

export const CreateWorkTypeDtoSchema = z.object({
  code: codeSchema,
  name: nameSchema,
  category: categorySchema,
  fixed_points: fixedPointsSchema,
  default_days: defaultDaysSchema,
  accept_mode: acceptModeSchema,
  description: descriptionSchema.optional(),
  reason: reasonSchema.optional(),
});
export type CreateWorkTypeDto = z.infer<typeof CreateWorkTypeDtoSchema>;

export const UpdateWorkTypeDtoSchema = z
  .object({
    code: codeSchema.optional(),
    name: nameSchema.optional(),
    category: categorySchema.optional(),
    fixed_points: fixedPointsSchema.optional(),
    default_days: defaultDaysSchema.optional(),
    accept_mode: acceptModeSchema.optional(),
    description: descriptionSchema.optional(),
    reason: reasonSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });
export type UpdateWorkTypeDto = z.infer<typeof UpdateWorkTypeDtoSchema>;

export const SetActiveDtoSchema = z.object({
  isActive: z.boolean(),
});
export type SetActiveDto = z.infer<typeof SetActiveDtoSchema>;
