import type {
  DataScope,
  PermissionCode,
  PermissionContext,
  ResolvedPermissions,
} from './types.js';

/** 数据范围从小到大顺序。 */
const SCOPE_ORDER: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

/** 不可变 BOSS 返回的通配权限码，表示拥有全部权限。 */
const ALL_PERMISSIONS: PermissionCode = '*';

/** 允许个人授予 score.adjust 的角色代码。 */
const SCORE_ADJUST_GRANT_ROLES = new Set<string>(['team_leader', 'manager', 'boss']);

/** 判断角色列表中是否存在不可变 BOSS。 */
function hasImmutableBoss(ctx: PermissionContext): boolean {
  return ctx.roles.some(({ role }) => role.code === 'boss' && role.isImmutable === true);
}

/** 计算最终数据范围：scopeOverride 优先，否则取所有角色范围的最大值。 */
function resolveDataScope(ctx: PermissionContext): DataScope {
  if (ctx.scopeOverride) {
    return ctx.scopeOverride.scope;
  }

  let maxScope: DataScope = 'self';
  for (const { role } of ctx.roles) {
    if (SCOPE_ORDER[role.dataScope] > SCOPE_ORDER[maxScope]) {
      maxScope = role.dataScope;
    }
  }
  return maxScope;
}

/** 判断个人授予是否被硬规则允许。 */
function isPersonalGrantAllowed(permission: PermissionCode, ctx: PermissionContext): boolean {
  if (
    permission === 'role.manage' ||
    permission === 'config.admin' ||
    permission.startsWith('score.view.')
  ) {
    return false;
  }

  if (permission === 'score.adjust') {
    return ctx.roles.some(({ role }) => SCORE_ADJUST_GRANT_ROLES.has(role.code));
  }

  return true;
}

/**
 * 解析用户的有效权限与数据范围。
 *
 * 规则：
 * 1. 权限集合为所有角色权限的并集。
 * 2. 个人授予（grant）加入集合。
 * 3. 个人移除（revoke）从集合中删除，且优先级最高。
 * 4. 数据范围取所有角色范围的最大值；scopeOverride 优先。
 * 5. 硬规则见 isPersonalGrantAllowed 与不可变 BOSS 分支。
 */
export function resolveEffectivePermissions(ctx: PermissionContext): ResolvedPermissions {
  const dataScope = resolveDataScope(ctx);

  if (hasImmutableBoss(ctx)) {
    return {
      permissions: new Set<PermissionCode>([ALL_PERMISSIONS]),
      dataScope,
    };
  }

  const permissions = new Set<PermissionCode>();
  for (const { role } of ctx.roles) {
    for (const permission of role.permissions) {
      permissions.add(permission);
    }
  }

  const grants = new Set<PermissionCode>();
  const revokes = new Set<PermissionCode>();

  for (const override of ctx.overrides ?? []) {
    if (override.effect === 'revoke') {
      revokes.add(override.permission);
      continue;
    }

    if (isPersonalGrantAllowed(override.permission, ctx)) {
      grants.add(override.permission);
    }
  }

  for (const permission of grants) {
    permissions.add(permission);
  }

  for (const permission of revokes) {
    permissions.delete(permission);
  }

  return { permissions, dataScope };
}
