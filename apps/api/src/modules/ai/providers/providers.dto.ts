import { z } from 'zod';

const ProtocolSchema = z.enum(['openai', 'anthropic']);

export const CreateAiProviderDtoSchema = z.object({
  name: z.string().min(1).max(100),
  protocol: ProtocolSchema.default('openai'),
  baseUrl: z.string().min(1).max(500),
  apiKey: z.string().trim().min(1),
  timeoutMs: z.number().int().min(1000).max(60000).default(30000),
  retries: z.number().int().min(0).max(5).default(1),
  enabled: z.boolean().default(false),
});

export const UpdateAiProviderDtoSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    protocol: ProtocolSchema.optional(),
    baseUrl: z.string().min(1).max(500).optional(),
    timeoutMs: z.number().int().min(1000).max(60000).optional(),
    retries: z.number().int().min(0).max(5).optional(),
    enabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少提供一个字段',
  });

export const RotateKeyDtoSchema = z.object({
  apiKey: z.string().trim().min(1),
});

export type CreateAiProviderDto = z.infer<typeof CreateAiProviderDtoSchema>;
export type UpdateAiProviderDto = z.infer<typeof UpdateAiProviderDtoSchema>;
export type RotateKeyDto = z.infer<typeof RotateKeyDtoSchema>;
