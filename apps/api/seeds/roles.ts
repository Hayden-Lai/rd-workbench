import { ROLE_CODES, type DataScope, type RoleCode } from '@rdw/shared';

import type { Queryable } from '../src/db/types';
import { PERMISSION_CODES, PERMISSION_SEEDS } from './permissions';

/** 角色种子条目。 */
export interface RoleSeed {
  code: RoleCode;
  name: string;
  description: string;
  dataScope: DataScope;
  isDefault: true;
  isImmutable: boolean;
  isActive: true;
  permissionCodes: readonly string[];
}

/** 由权限种子推导每个角色默认拥有的权限 code。 */
function permissionCodesForRole(role: RoleCode): readonly string[] {
  return PERMISSION_SEEDS.filter((seed) => seed.defaultRoles.includes(role)).map(
    (seed) => seed.code,
  );
}

/** 由权限种子推导每个角色默认拥有的菜单 key（去重，不含 field）。 */
function menuKeysForRole(role: RoleCode): string[] {
  const menuKeys = new Set<string>();
  for (const seed of PERMISSION_SEEDS) {
    if (seed.defaultRoles.includes(role) && seed.menuKey !== 'field') {
      menuKeys.add(seed.menuKey);
    }
  }
  return [...menuKeys];
}

/** 五个默认角色种子。 */
export const ROLE_SEEDS: readonly RoleSeed[] = [
  {
    code: 'boss',
    name: 'BOSS',
    description: '公司负责人，拥有全部权限与全部数据范围',
    dataScope: 'all',
    isDefault: true,
    isImmutable: true,
    isActive: true,
    permissionCodes: permissionCodesForRole('boss'),
  },
  {
    code: 'manager',
    name: '研发经理',
    description: '研发经理，负责团队计划、验收、结算与项目管理',
    dataScope: 'team',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('manager'),
  },
  {
    code: 'group_leader',
    name: '研发组长',
    description: '研发组长，负责本组计划、验收与团队管理',
    dataScope: 'group',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('group_leader'),
  },
  {
    code: 'engineer',
    name: '工程师',
    description: '工程师，负责本人任务与积分',
    dataScope: 'self',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('engineer'),
  },
  {
    code: 'sales_ops',
    name: '销售',
    description: '销售，负责客户支持单与内容需求',
    dataScope: 'related',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('sales_ops'),
  },
];

/** 默认角色菜单矩阵：每个角色拥有的 menuKey 去重集合（不含 field）。 */
export const DEFAULT_ROLE_MATRIX: Record<RoleCode, string[]> = {
  boss: menuKeysForRole('boss'),
  manager: menuKeysForRole('manager'),
  group_leader: menuKeysForRole('group_leader'),
  engineer: menuKeysForRole('engineer'),
  sales_ops: menuKeysForRole('sales_ops'),
};

const UPSERT_PERMISSION_SQL = `
  INSERT INTO permission (code, menu_key, action_key, manual_code, group_name, sensitive)
  VALUES ($1, $2, $3, $4, $5, $6)
  ON CONFLICT (code) DO UPDATE SET
    menu_key = excluded.menu_key,
    action_key = excluded.action_key,
    manual_code = excluded.manual_code,
    group_name = excluded.group_name,
    sensitive = excluded.sensitive,
    updated_at = now()
`;

const INSERT_ROLE_SQL = `
  INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
  VALUES ($1, $2, $3, $4, $5, $6, $7)
  ON CONFLICT (code) DO NOTHING
`;

const INSERT_ROLE_PERMISSION_SQL = `
  INSERT INTO role_permission (role_id, permission_id)
  SELECT r.id, p.id
    FROM role r, permission p
   WHERE r.code = $1
     AND p.code = ANY($2::text[])
  ON CONFLICT DO NOTHING
`;

/**
 * 在调用方事务内幂等写入权限与角色种子。
 * 全部 SQL 参数化。
 */
export async function seedRoles(q: Queryable): Promise<void> {
  for (const permission of PERMISSION_SEEDS) {
    await q.query(UPSERT_PERMISSION_SQL, [
      permission.code,
      permission.menuKey,
      permission.actionKey,
      permission.manualCode,
      permission.groupName,
      permission.sensitive,
    ]);
  }

  for (const role of ROLE_SEEDS) {
    await q.query(INSERT_ROLE_SQL, [
      role.code,
      role.name,
      role.description,
      role.dataScope,
      role.isDefault,
      role.isImmutable,
      role.isActive,
    ]);
  }

  for (const role of ROLE_SEEDS) {
    await q.query(INSERT_ROLE_PERMISSION_SQL, [role.code, [...role.permissionCodes]]);
  }
}

/** 校验 ROLE_SEEDS 的 code 与 shared ROLE_CODES 完全一致（运行时保护）。 */
export function assertRoleCodesMatchShared(): void {
  const seedCodes = ROLE_SEEDS.map((role) => role.code).sort();
  const sharedCodes = [...ROLE_CODES].sort();
  if (seedCodes.length !== sharedCodes.length || seedCodes.some((code, index) => code !== sharedCodes[index])) {
    throw new Error('角色种子 code 与 shared ROLE_CODES 不一致');
  }
}

/** 校验 boss 拥有全部权限（运行时保护）。 */
export function assertBossHasAllPermissions(): void {
  const boss = ROLE_SEEDS.find((role) => role.code === 'boss');
  if (!boss) {
    throw new Error('缺少 boss 角色种子');
  }
  const bossCodes = new Set(boss.permissionCodes);
  for (const code of PERMISSION_CODES) {
    if (!bossCodes.has(code)) {
      throw new Error(`boss 缺少权限 ${code}`);
    }
  }
}
