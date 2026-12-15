import { z } from 'zod';

const dateTimeSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/,
    '期望时间格式应为 ISO 8601',
  );

export const CreateSupportTicketSchema = z.object({
  customer: z.string().min(1).max(200),
  model: z.string().min(1).max(200),
  fw_version: z.string().min(1).max(100),
  issue: z.string().min(1).max(2000),
  repro: z.string().min(1).max(2000),
  expected_at: dateTimeSchema,
  contact: z.string().min(1).max(200),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).default('P2'),
  tier: z.enum(['S1', 'S2', 'S2L', 'project', 'PROJECT']).default('S2'),
});

export const UpdateSupportTicketSchema = z
  .object({
    customer: z.string().min(1).max(200).optional(),
    model: z.string().min(1).max(200).optional(),
    fw_version: z.string().min(1).max(100).optional(),
    issue: z.string().min(1).max(2000).optional(),
    repro: z.string().min(1).max(2000).optional(),
    expected_at: dateTimeSchema.optional(),
    contact: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    tier: z.enum(['S1', 'S2', 'S2L', 'project', 'PROJECT']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少提供一个字段',
  });

export const SupportTransitionSchema = z.object({
  to: z.enum([
    'pending_evaluation',
    'claimed',
    'processing',
    'pending_rd_acceptance',
    'pending_review',
    'closed',
    'cancelled',
  ]),
  note: z.string().max(2000).optional(),
});

export const SupportListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().max(40).optional(),
  keyword: z.string().trim().max(100).optional(),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
  tier: z
    .enum(['S1', 'S2', 'S2L', 'PROJECT', 'project'])
    .optional()
    .transform((value) => (value === 'project' ? 'PROJECT' : value)),
  scope: z.enum(['mine', 'all']).optional(),
});

export type SupportListQueryDto = z.infer<typeof SupportListQuerySchema>;

export const SupportIdParamSchema = z.coerce.number().int().positive();

export type CreateSupportTicketDto = z.infer<typeof CreateSupportTicketSchema>;
export type UpdateSupportTicketDto = z.infer<typeof UpdateSupportTicketSchema>;
export type SupportTransitionDto = z.infer<typeof SupportTransitionSchema>;
