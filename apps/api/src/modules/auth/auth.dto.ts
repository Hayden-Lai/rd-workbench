import { z } from 'zod';

export const LoginDtoSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
  remember: z.boolean().optional().default(false),
});

export type LoginDto = z.infer<typeof LoginDtoSchema>;

export const ChangePasswordDtoSchema = z.object({
  oldPassword: z.string().min(1).max(256),
  newPassword: z.string().min(8).max(256),
});

export type ChangePasswordDto = z.infer<typeof ChangePasswordDtoSchema>;
