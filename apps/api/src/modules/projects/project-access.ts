export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const SCOPE_RANK: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

function isDataScope(value: string): value is DataScope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

/** 判断是否拥有指定权限；'*' 视为拥有全部权限。 */
export function hasPermission(
  permissions: readonly string[],
  code: string,
): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

/** 取数据范围最大值：self < group < team < related < all。 */
export function maxDataScope(scopes: readonly string[]): DataScope {
  let result: DataScope = 'self';
  for (const scope of scopes) {
    if (isDataScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[result]) {
      result = scope;
    }
  }
  return result;
}

/**
 * 项目访问权限纯函数。判定顺序必须与规格 6.2 一致：
 * 软删 → 全局管理 → PM → 成员 → 数据范围。
 */
export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } =
    input;

  if (deleted) {
    return { visible: false, can_manage: false, show_points: false };
  }

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return { visible: false, can_manage: false, show_points: false };
}
