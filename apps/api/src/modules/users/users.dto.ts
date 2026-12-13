import { z } from 'zod';

const UsernameSchema = z
  .string()
  .min(3)
  .max(64)
  .regex(/^[a-z][a-z0-9._-]*$/, '用户名需以小写字母开头，仅含小写字母、数字、点、下划线或短横线');

const PasswordSchema = z
  .string()
  .min(8)
  .max(256)
  .regex(/[A-Za-z]/, '密码必须包含字母')
  .regex(/\d/, '密码必须包含数字');

export const CreateUserDtoSchema = z.object({
  username: UsernameSchema,
  display_name: z.string().min(1).max(64),
  email: z.string().email().max(128).optional(),
  phone: z.string().max(32).optional(),
  password: PasswordSchema,
  primary_role_id: z.number().int().positive(),
  kpi_role_id: z.number().int().positive().optional(),
  org_unit_id: z.number().int().positive().optional(),
  wecom_userid: z.string().max(128).optional(),
  additional_role_ids: z.array(z.number().int().positive()).max(10).optional(),
});

export type CreateUserDto = z.infer<typeof CreateUserDtoSchema>;

export const UpdateUserDtoSchema = z
  .object({
    display_name: z.string().min(1).max(64).optional(),
    email: z.string().email().max(128).nullable().optional(),
    phone: z.string().max(32).nullable().optional(),
    primary_role_id: z.number().int().positive().optional(),
    kpi_role_id: z.number().int().positive().nullable().optional(),
    org_unit_id: z.number().int().positive().nullable().optional(),
    wecom_userid: z.string().max(128).nullable().optional(),
    additional_role_ids: z.array(z.number().int().positive()).max(10).optional(),
    status: z.enum(['active', 'disabled']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少提供一个要修改的字段',
  });

export type UpdateUserDto = z.infer<typeof UpdateUserDtoSchema>;

export const DisableUserDtoSchema = z.object({
  reason: z.string().min(1).max(200),
});

export type DisableUserDto = z.infer<typeof DisableUserDtoSchema>;

export const UserIdParamSchema = z.coerce.number().int().positive();

export const UserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'disabled']).optional(),
  role: z.string().max(64).optional(),
  org: z.coerce.number().int().positive().optional(),
  keyword: z.string().max(64).optional(),
});

export type UserListQuery = z.infer<typeof UserListQuerySchema>;

export const CreateOrgUnitDtoSchema = z.object({
  type: z.enum(['team', 'group']),
  name: z.string().min(1).max(64),
  parent_id: z.number().int().positive().optional(),
  leader_user_id: z.number().int().positive().optional(),
});

export type CreateOrgUnitDto = z.infer<typeof CreateOrgUnitDtoSchema>;

export const UpdateOrgUnitDtoSchema = z
  .object({
    name: z.string().min(1).max(64).optional(),
    leader_user_id: z.number().int().positive().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少提供一个要修改的字段',
  });

export type UpdateOrgUnitDto = z.infer<typeof UpdateOrgUnitDtoSchema>;

export const AssignUserDtoSchema = z.object({
  user_id: z.number().int().positive(),
});

export type AssignUserDto = z.infer<typeof AssignUserDtoSchema>;
