import { z } from 'zod';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const UpdateProfileSchema = z
  .object({
    displayName: z.string().min(1).max(50).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(1).max(20).optional(),
  })
  .refine(
    (value) =>
      value.displayName !== undefined ||
      value.email !== undefined ||
      value.phone !== undefined,
    { message: '至少提供一个要更新的字段' },
  );

export const ChangePasswordSchema = z.object({
  oldPassword: z.string().min(1).max(100),
  newPassword: z.string().min(1).max(100),
});

export const NotificationPrefsSchema = z
  .object({
    quietHoursEnabled: z.boolean(),
    quietStart: z.string().regex(TIME_PATTERN).nullable(),
    quietEnd: z.string().regex(TIME_PATTERN).nullable(),
    channels: z.object({
      inApp: z.boolean(),
      wecom: z.boolean(),
    }),
  })
  .superRefine((value, ctx) => {
    if (!value.quietHoursEnabled) {
      return;
    }
    if (!value.quietStart || !value.quietEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '开启免打扰时必须填写开始和结束时间',
        path: ['quietStart'],
      });
      return;
    }
    if (value.quietStart === value.quietEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '免打扰开始和结束时间不能相同',
        path: ['quietStart'],
      });
    }
  });

export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;
export type NotificationPrefsDto = z.infer<typeof NotificationPrefsSchema>;
