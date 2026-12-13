import { Injectable } from '@nestjs/common';
import type { DataScope } from '@rdw/shared';
import type { Queryable } from '../../db/types';

export interface RoleRow {
  id: number;
  code: string;
  name: string;
  description: string | null;
  dataScope: DataScope;
  isDefault: boolean;
  isImmutable: boolean;
  isActive: boolean;
  permissions?: string[];
}

export interface CreateRoleData {
  code: string;
  name: string;
  description: string | null;
  dataScope: DataScope;
  isDefault: boolean;
  isImmutable: boolean;
  isActive: boolean;
  now: Date;
}

export interface UpdateRoleData {
  name: string;
  description: string | null;
  dataScope: DataScope;
  now: Date;
}

export interface RoleUserCount {
  activeUserCount: number;
  anyUserRoleCount: number;
}

const ROLE_COLUMNS = `
  r.id,
  r.code,
  r.name,
  r.description,
  r.data_scope AS "dataScope",
  r.is_default AS "isDefault",
  r.is_immutable AS "isImmutable",
  r.is_active AS "isActive"
`;

const FIND_ALL_ROLES_SQL = `
  SELECT ${ROLE_COLUMNS},
         COALESCE(array_agg(p.code ORDER BY p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
    FROM role r
    LEFT JOIN role_permission rp ON rp.role_id = r.id
    LEFT JOIN permission p ON p.id = rp.permission_id
   GROUP BY r.id, r.code, r.name, r.description, r.data_scope, r.is_default, r.is_immutable, r.is_active
   ORDER BY r.code
   LIMIT $1 OFFSET $2
`;

const COUNT_ROLES_SQL = `
  SELECT count(*)::int AS count
    FROM role
`;

const FIND_ROLE_BY_ID_SQL = `
  SELECT ${ROLE_COLUMNS}
    FROM role r
   WHERE r.id = $1
`;

const FIND_ROLE_BY_CODE_SQL = `
  SELECT ${ROLE_COLUMNS}
    FROM role r
   WHERE r.code = $1
`;

const GET_ROLE_PERMISSIONS_SQL = `
  SELECT p.code
    FROM role_permission rp
    JOIN permission p ON p.id = rp.permission_id
   WHERE rp.role_id = $1
   ORDER BY p.code
`;

const INSERT_ROLE_SQL = `
  INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)
  RETURNING id,
            code,
            name,
            description,
            data_scope AS "dataScope",
            is_default AS "isDefault",
            is_immutable AS "isImmutable",
            is_active AS "isActive"
`;

const UPDATE_ROLE_SQL = `
  UPDATE role
     SET name = $2,
         description = $3,
         data_scope = $4,
         updated_at = $5
   WHERE id = $1
   RETURNING id,
             code,
             name,
             description,
             data_scope AS "dataScope",
             is_default AS "isDefault",
             is_immutable AS "isImmutable",
             is_active AS "isActive"
`;

const DELETE_ROLE_SQL = `
  DELETE FROM role
   WHERE id = $1
`;

const DEACTIVATE_ROLE_SQL = `
  UPDATE role
     SET is_active = false,
         updated_at = $2
   WHERE id = $1
   RETURNING id,
             code,
             name,
             description,
             data_scope AS "dataScope",
             is_default AS "isDefault",
             is_immutable AS "isImmutable",
             is_active AS "isActive"
`;

const DELETE_ROLE_PERMISSIONS_SQL = `
  DELETE FROM role_permission
   WHERE role_id = $1
`;

const INSERT_ROLE_PERMISSIONS_SQL = `
  INSERT INTO role_permission (role_id, permission_id)
  SELECT $1, p.id
    FROM permission p
   WHERE p.code = ANY($2::text[])
  ON CONFLICT DO NOTHING
`;

const CLEAR_ROLE_USERS_SQL = `
  DELETE FROM user_role
   WHERE role_id = $1
`;

const GET_USER_COUNT_BY_ROLE_SQL = `
  SELECT count(*) FILTER (WHERE u.status = 'active')::int AS "activeUserCount",
         count(*)::int AS "anyUserRoleCount"
    FROM user_role ur
    JOIN app_user u ON u.id = ur.user_id
   WHERE ur.role_id = $1
`;

const GET_HISTORICAL_DATA_COUNT_SQL = `
  SELECT count(*)::int AS count
    FROM audit_log
   WHERE target_type = 'role'
     AND target_id = $1::text
`;

// 获取所有活跃 BOSS 角色的权限并集。
// 使用 LEFT JOIN + FILTER 是为了在角色没有任何权限时返回空数组，而不是 NULL。
const GET_ACTIVE_BOSS_PERMISSIONS_SQL = `
  SELECT COALESCE(array_agg(DISTINCT p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
    FROM role r
    LEFT JOIN role_permission rp ON rp.role_id = r.id
    LEFT JOIN permission p ON p.id = rp.permission_id
   WHERE r.code = 'boss'
     AND r.is_active = true
`;

const GET_PERMISSION_CODES_SQL = `
  SELECT code
    FROM permission
   WHERE code = ANY($1::text[])
   ORDER BY code
`;

/**
 * 角色仓库：唯一接触 SQL 的层，全部查询参数化。
 * 所有方法显式接收 Queryable，由 service 在事务内传 q。
 */
@Injectable()
export class RolesRepository {
  async findAll(
    q: Queryable,
    page: number,
    pageSize: number,
  ): Promise<{ items: RoleRow[]; total: number }> {
    const offset = (page - 1) * pageSize;
    const [roleResult, countResult] = await Promise.all([
      q.query<RoleRow>(FIND_ALL_ROLES_SQL, [pageSize, offset]),
      q.query<{ count: number }>(COUNT_ROLES_SQL),
    ]);

    return {
      items: roleResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async findById(q: Queryable, id: number): Promise<RoleRow | null> {
    const result = await q.query<RoleRow>(FIND_ROLE_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findByCode(q: Queryable, code: string): Promise<RoleRow | null> {
    const result = await q.query<RoleRow>(FIND_ROLE_BY_CODE_SQL, [code]);
    return result.rows[0] ?? null;
  }

  async createRole(q: Queryable, data: CreateRoleData): Promise<RoleRow> {
    const result = await q.query<RoleRow>(INSERT_ROLE_SQL, [
      data.code,
      data.name,
      data.description,
      data.dataScope,
      data.isDefault,
      data.isImmutable,
      data.isActive,
      data.now,
    ]);

    const row = result.rows[0];
    if (!row) {
      throw new Error('创建角色失败');
    }
    return row;
  }

  async updateRole(
    q: Queryable,
    id: number,
    data: UpdateRoleData,
  ): Promise<RoleRow | null> {
    const result = await q.query<RoleRow>(UPDATE_ROLE_SQL, [
      id,
      data.name,
      data.description,
      data.dataScope,
      data.now,
    ]);
    return result.rows[0] ?? null;
  }

  async deactivateRole(
    q: Queryable,
    id: number,
    now: Date,
  ): Promise<RoleRow | null> {
    const result = await q.query<RoleRow>(DEACTIVATE_ROLE_SQL, [id, now]);
    return result.rows[0] ?? null;
  }

  async deleteRole(q: Queryable, id: number): Promise<void> {
    await q.query(DELETE_ROLE_SQL, [id]);
  }

  async clearRoleUsers(q: Queryable, roleId: number): Promise<void> {
    await q.query(CLEAR_ROLE_USERS_SQL, [roleId]);
  }

  async setRolePermissions(
    q: Queryable,
    roleId: number,
    permissionCodes: readonly string[],
  ): Promise<void> {
    await q.query(DELETE_ROLE_PERMISSIONS_SQL, [roleId]);
    if (permissionCodes.length > 0) {
      await q.query(INSERT_ROLE_PERMISSIONS_SQL, [roleId, [...permissionCodes]]);
    }
  }

  async restoreDefaultPermissions(
    q: Queryable,
    roleId: number,
    permissionCodes: readonly string[],
  ): Promise<void> {
    await this.setRolePermissions(q, roleId, permissionCodes);
  }

  async getRolePermissions(
    q: Queryable,
    roleId: number,
  ): Promise<string[]> {
    const result = await q.query<{ code: string }>(
      GET_ROLE_PERMISSIONS_SQL,
      [roleId],
    );
    return result.rows.map((row) => row.code);
  }

  async getPermissionCodes(
    q: Queryable,
    permissionCodes: readonly string[],
  ): Promise<string[]> {
    if (permissionCodes.length === 0) {
      return [];
    }
    const result = await q.query<{ code: string }>(GET_PERMISSION_CODES_SQL, [
      [...permissionCodes],
    ]);
    return result.rows.map((row) => row.code);
  }

  async getUserCountByRole(
    q: Queryable,
    roleId: number,
  ): Promise<RoleUserCount> {
    const result = await q.query<RoleUserCount>(GET_USER_COUNT_BY_ROLE_SQL, [
      roleId,
    ]);
    return (
      result.rows[0] ?? { activeUserCount: 0, anyUserRoleCount: 0 }
    );
  }

  async getHistoricalDataCount(q: Queryable, roleId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      GET_HISTORICAL_DATA_COUNT_SQL,
      [String(roleId)],
    );
    return result.rows[0]?.count ?? 0;
  }

  async getActiveBossPermissions(q: Queryable): Promise<string[]> {
    const result = await q.query<{ permissions: string[] }>(
      GET_ACTIVE_BOSS_PERMISSIONS_SQL,
    );
    return result.rows[0]?.permissions ?? [];
  }
}
