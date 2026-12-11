/**
 * 权限解析纯函数相关类型。
 * 该模块不依赖 Nest、不访问数据库，供 API 与前端预览共用。
 */

/** 权限码。 */
export type PermissionCode = string;

/** 数据范围，按从小到大的顺序：self < group < team < related < all。 */
export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

/** 角色（最小输入模型，仅包含权限解析所需字段）。 */
export interface RoleLike {
  code: string;
  isImmutable?: boolean;
  permissions: PermissionCode[];
  dataScope: DataScope;
}

/** 用户拥有的角色。 */
export interface UserRoleLike {
  role: RoleLike;
  isPrimary?: boolean;
}

/** 个人权限覆盖项。 */
export interface PermissionOverride {
  permission: PermissionCode;
  effect: 'grant' | 'revoke';
}

/** 数据范围覆盖项。 */
export interface ScopeOverride {
  scope: DataScope;
}

/** 权限解析上下文。 */
export interface PermissionContext {
  roles: UserRoleLike[];
  overrides?: PermissionOverride[];
  scopeOverride?: ScopeOverride;
}

/** 解析结果：权限码集合 + 最终数据范围。 */
export interface ResolvedPermissions {
  permissions: Set<PermissionCode>;
  dataScope: DataScope;
}
