import { z } from 'zod';

export const CreateAppealSchema = z.object({
  type: z.enum([
    'settlement',
    'acceptance',
    'score_adjust',
    'calculation',
    'procedure',
  ]),
  target: z.record(z.string(), z.unknown()),
  reason: z.string().min(1).max(2000),
});

export const HandleAppealSchema = z.object({
  action: z.enum(['sustain', 'reject']),
  result: z.string().min(1).max(2000),
});

export const OverrideAppealSchema = z.object({
  result: z.string().min(1).max(2000),
});

export const AppealListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['pending', 'escalated', 'sustained', 'rejected', 'overridden'])
    .optional(),
});

export const AppealIdParamSchema = z.coerce.number().int().positive();
