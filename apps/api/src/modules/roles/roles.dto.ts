import { z } from 'zod';

/** 数据范围枚举，保持与后端模型一致；不从这里之外的 shared 类型推导。 */
const DATA_SCOPES = ['self', 'group', 'team', 'related', 'all'] as const;

export const RoleDataScopeSchema = z.enum(DATA_SCOPES);

const PermissionCodeSchema = z.string().min(1).max(100);
const RoleNameSchema = z.string().min(2).max(50);
const RoleDescriptionSchema = z.string().max(200);
const RoleCodeSchema = z
  .string()
  .min(1)
  .regex(/^[a-z][a-z0-9_.]*$/, '角色编码格式不正确');

export const CreateRoleDtoSchema = z.object({
  code: RoleCodeSchema,
  name: RoleNameSchema,
  description: RoleDescriptionSchema.optional().default(''),
  data_scope: RoleDataScopeSchema,
  permissions: z.array(PermissionCodeSchema).default([]),
});

export type CreateRoleDto = z.infer<typeof CreateRoleDtoSchema>;

export const UpdateRoleDtoSchema = z.object({
  name: RoleNameSchema.optional(),
  description: RoleDescriptionSchema.optional(),
  data_scope: RoleDataScopeSchema.optional(),
  permissions: z.array(PermissionCodeSchema).optional(),
});

export type UpdateRoleDto = z.infer<typeof UpdateRoleDtoSchema>;

export const RoleIdSchema = z.coerce.number().int().positive();

export type RoleIdDto = z.infer<typeof RoleIdSchema>;

export const RoleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type RoleListQueryDto = z.infer<typeof RoleListQuerySchema>;
