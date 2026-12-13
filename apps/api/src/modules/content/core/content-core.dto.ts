import { z } from 'zod';

export const ContentKindSchema = z.enum([
  'ARTICLE',
  'VIDEO',
  'TUTORIAL',
  'CASE_STUDY',
  'WHITEPAPER',
  'OTHER',
]);

const titleSchema = z.string().min(1).max(200);
const audienceSchema = z.string().min(1).max(500);
const formatSchema = z.string().min(1).max(100);

export const CreateContentDemandSchema = z.object({
  title: titleSchema,
  audience: audienceSchema,
  expectedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: ContentKindSchema,
  refs: z.array(z.string().max(500)).max(20).default([]),
  format: formatSchema,
});

export const UpdateContentDemandSchema = z
  .object({
    title: titleSchema.optional(),
    audience: audienceSchema.optional(),
    expectedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    kind: ContentKindSchema.optional(),
    refs: z.array(z.string().max(500)).max(20).optional(),
    format: formatSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少提供一个字段',
  });

export const ReviewContentDemandSchema = z.object({
  result: z.enum(['approve', 'reject']),
  reason: z.string().min(1).max(2000),
});

export const ContentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['draft', 'submitted', 'pooled', 'rejected', 'withdrawn']).optional(),
  kind: ContentKindSchema.optional(),
  submitter: z.coerce.number().int().positive().optional(),
});

export const ContentIdParamSchema = z.coerce.number().int().positive();

export type CreateContentDemandDto = z.infer<typeof CreateContentDemandSchema>;
export type UpdateContentDemandDto = z.infer<typeof UpdateContentDemandSchema>;
