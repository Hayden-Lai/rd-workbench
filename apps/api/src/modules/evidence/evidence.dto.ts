import { z } from 'zod';

export const EvidenceBodySchema = z.object({
  text: z.string().min(1).max(20000),
  links: z.array(z.string().max(2048)).max(20).optional(),
  attachmentIds: z.array(z.string().max(64)).max(20).optional(),
});

export type EvidenceBody = z.infer<typeof EvidenceBodySchema>;

export const EvidenceTaskIdParamSchema = z.coerce.number().int().positive();
export const EvidenceVersionParamSchema = z.coerce.number().int().positive();
