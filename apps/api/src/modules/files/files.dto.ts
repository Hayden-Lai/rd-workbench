import { z } from 'zod';

export const FileIdParamSchema = z.coerce
  .number()
  .int()
  .positive('附件 ID 必须是正整数');
export type FileIdParam = z.infer<typeof FileIdParamSchema>;

export const UploadFieldsSchema = z.object({
  owner_type: z.literal('task'),
  owner_id: z.coerce.number().int().positive('owner_id 必须是正整数'),
});
export type UploadFields = z.infer<typeof UploadFieldsSchema>;

export interface AttachmentRecord {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  created_at: Date;
}

export interface UploadedFileInput {
  filename: string;
  mime: string;
  buffer: Buffer;
}
