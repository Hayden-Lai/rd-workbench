import { Injectable } from '@nestjs/common';
import type { Queryable } from '../../db/types';

export interface UserRow {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  status: 'active' | 'disabled';
  primaryRoleId: number | null;
  primaryRoleCode: string | null;
  kpiRoleId: number | null;
  kpiRoleCode: string | null;
  orgUnitId: number | null;
  orgUnitName: string | null;
  wecomUserid: string | null;
  mustChangePassword: boolean;
  createdAt: Date;
}

export interface UserRoleRow {
  id: number;
  code: string;
  name: string;
  isPrimary: boolean;
}

export interface UserDetailRow extends UserRow {
  roles: UserRoleRow[];
}

export interface OrgUnitRow {
  id: number;
  type: 'team' | 'group';
  name: string;
  parentId: number | null;
  leaderUserId: number | null;
  leaderName: string | null;
  createdAt: Date;
}

export interface CreateUserData {
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  primaryRoleId: number;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  now: Date;
}

export interface UpdateUserData {
  displayName: string;
  email: string | null;
  phone: string | null;
  primaryRoleId: number;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  status: 'active' | 'disabled';
  now: Date;
}

export interface UserListFilter {
  page: number;
  pageSize: number;
  status?: 'active' | 'disabled';
  role?: string;
  org?: number;
  keyword?: string;
}

const USER_COLUMNS = `
  u.id,
  u.username,
  u.display_name AS "displayName",
  u.email,
  u.phone,
  u.status,
  u.primary_role_id AS "primaryRoleId",
  pr.code AS "primaryRoleCode",
  u.kpi_role_id AS "kpiRoleId",
  kr.code AS "kpiRoleCode",
  u.org_unit_id AS "orgUnitId",
  ou.name AS "orgUnitName",
  u.wecom_userid AS "wecomUserid",
  u.must_change_password AS "mustChangePassword",
  u.created_at AS "createdAt"
`;

const USER_FROM = `
  FROM app_user u
  LEFT JOIN role pr ON pr.id = u.primary_role_id
  LEFT JOIN kpi_role kr ON kr.id = u.kpi_role_id
  LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
`;

const FIND_USER_BY_ID_SQL = `
  SELECT ${USER_COLUMNS}
    ${USER_FROM}
   WHERE u.id = $1
`;

const FIND_USER_BY_USERNAME_SQL = `
  SELECT id, username
    FROM app_user
   WHERE username = $1
`;

const INSERT_USER_SQL = `
  INSERT INTO app_user
    (username, display_name, email, phone, password_hash, status,
     primary_role_id, kpi_role_id, org_unit_id, wecom_userid,
     token_version, must_change_password, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7, $8, $9, 0, true, $10, $10)
  RETURNING id
`;

const UPDATE_USER_SQL = `
  UPDATE app_user
     SET display_name = $2,
         email = $3,
         phone = $4,
         primary_role_id = $5,
         kpi_role_id = $6,
         org_unit_id = $7,
         wecom_userid = $8,
         status = $9,
         updated_at = $10
   WHERE id = $1
`;

const DISABLE_USER_SQL = `
  UPDATE app_user
     SET status = 'disabled',
         token_version = token_version + 1,
         updated_at = $2
   WHERE id = $1
`;

const RESET_PASSWORD_SQL = `
  UPDATE app_user
     SET password_hash = $2,
         must_change_password = true,
         token_version = token_version + 1,
         failed_login_count = 0,
         locked_until = NULL,
         updated_at = $3
   WHERE id = $1
`;

const DELETE_USER_ROLES_SQL = `
  DELETE FROM user_role
   WHERE user_id = $1
`;

const INSERT_USER_ROLE_SQL = `
  INSERT INTO user_role (user_id, role_id, is_primary, created_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (user_id, role_id) DO UPDATE SET is_primary = EXCLUDED.is_primary
`;

const FIND_USER_ROLES_SQL = `
  SELECT r.id,
         r.code,
         r.name,
         ur.is_primary AS "isPrimary"
    FROM user_role ur
    JOIN role r ON r.id = ur.role_id
   WHERE ur.user_id = $1
   ORDER BY ur.is_primary DESC, r.id
`;

const FIND_ROLE_BY_ID_SQL = `
  SELECT id, code, name
    FROM role
   WHERE id = $1
     AND is_active = true
`;

const FIND_KPI_ROLE_BY_ID_SQL = `
  SELECT id, code
    FROM kpi_role
   WHERE id = $1
     AND is_active = true
`;

const FIND_ORG_UNIT_BY_ID_SQL = `
  SELECT id, type, name, parent_id AS "parentId"
    FROM org_unit
   WHERE id = $1
`;

const COUNT_ACTIVE_BOSS_USERS_SQL = `
  SELECT count(DISTINCT u.id)::int AS count
    FROM app_user u
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id OR r.id = u.primary_role_id
   WHERE u.status = 'active'
     AND r.code = 'boss'
`;

const LIST_ORG_UNITS_SQL = `
  SELECT o.id,
         o.type,
         o.name,
         o.parent_id AS "parentId",
         o.leader_user_id AS "leaderUserId",
         lu.display_name AS "leaderName",
         o.created_at AS "createdAt"
    FROM org_unit o
    LEFT JOIN app_user lu ON lu.id = o.leader_user_id
   ORDER BY o.type DESC, o.id
`;

const FIND_ORG_UNIT_ROW_SQL = `
  SELECT o.id,
         o.type,
         o.name,
         o.parent_id AS "parentId",
         o.leader_user_id AS "leaderUserId",
         lu.display_name AS "leaderName",
         o.created_at AS "createdAt"
    FROM org_unit o
    LEFT JOIN app_user lu ON lu.id = o.leader_user_id
   WHERE o.id = $1
`;

const INSERT_ORG_UNIT_SQL = `
  INSERT INTO org_unit (type, name, parent_id, leader_user_id, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $5, $5)
  RETURNING id
`;

const UPDATE_ORG_UNIT_SQL = `
  UPDATE org_unit
     SET name = $2,
         leader_user_id = $3,
         updated_at = $4
   WHERE id = $1
`;

const ASSIGN_USER_ORG_SQL = `
  UPDATE app_user
     SET org_unit_id = $2,
         updated_at = $3
   WHERE id = $1
`;

@Injectable()
export class UsersRepository {
  async findById(q: Queryable, id: number): Promise<UserDetailRow | null> {
    const result = await q.query<UserRow>(FIND_USER_BY_ID_SQL, [id]);
    const row = result.rows[0];
    if (!row) {
      return null;
    }
    const roles = await this.findRoles(q, id);
    return { ...row, roles };
  }

  async findByUsername(
    q: Queryable,
    username: string,
  ): Promise<{ id: number; username: string } | null> {
    const result = await q.query<{ id: number; username: string }>(
      FIND_USER_BY_USERNAME_SQL,
      [username],
    );
    return result.rows[0] ?? null;
  }

  async findRoles(q: Queryable, userId: number): Promise<UserRoleRow[]> {
    const result = await q.query<UserRoleRow>(FIND_USER_ROLES_SQL, [userId]);
    return result.rows;
  }

  async insertUser(q: Queryable, data: CreateUserData): Promise<number> {
    const result = await q.query<{ id: number }>(INSERT_USER_SQL, [
      data.username,
      data.displayName,
      data.email,
      data.phone,
      data.passwordHash,
      data.primaryRoleId,
      data.kpiRoleId,
      data.orgUnitId,
      data.wecomUserid,
      data.now,
    ]);
    const id = result.rows[0]?.id;
    if (!id) {
      throw new Error('创建用户失败');
    }
    return id;
  }

  async updateUser(
    q: Queryable,
    id: number,
    data: UpdateUserData,
  ): Promise<void> {
    await q.query(UPDATE_USER_SQL, [
      id,
      data.displayName,
      data.email,
      data.phone,
      data.primaryRoleId,
      data.kpiRoleId,
      data.orgUnitId,
      data.wecomUserid,
      data.status,
      data.now,
    ]);
  }

  async disableUser(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(DISABLE_USER_SQL, [id, now]);
  }

  async resetPassword(
    q: Queryable,
    id: number,
    passwordHash: string,
    now: Date,
  ): Promise<void> {
    await q.query(RESET_PASSWORD_SQL, [id, passwordHash, now]);
  }

  async replaceUserRoles(
    q: Queryable,
    userId: number,
    roles: Array<{ roleId: number; isPrimary: boolean }>,
    now: Date,
  ): Promise<void> {
    await q.query(DELETE_USER_ROLES_SQL, [userId]);
    for (const role of roles) {
      await q.query(INSERT_USER_ROLE_SQL, [
        userId,
        role.roleId,
        role.isPrimary,
        now,
      ]);
    }
  }

  async findRoleById(
    q: Queryable,
    id: number,
  ): Promise<{ id: number; code: string; name: string } | null> {
    const result = await q.query<{ id: number; code: string; name: string }>(
      FIND_ROLE_BY_ID_SQL,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findKpiRoleById(
    q: Queryable,
    id: number,
  ): Promise<{ id: number; code: string } | null> {
    const result = await q.query<{ id: number; code: string }>(
      FIND_KPI_ROLE_BY_ID_SQL,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findOrgUnitById(
    q: Queryable,
    id: number,
  ): Promise<{ id: number; type: string; name: string; parentId: number | null } | null> {
    const result = await q.query<{
      id: number;
      type: string;
      name: string;
      parentId: number | null;
    }>(FIND_ORG_UNIT_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async countActiveBossUsers(q: Queryable): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_ACTIVE_BOSS_USERS_SQL);
    return result.rows[0]?.count ?? 0;
  }

  async list(
    q: Queryable,
    filter: UserListFilter,
  ): Promise<{ items: UserRow[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.status) {
      params.push(filter.status);
      conditions.push(`u.status = $${params.length}`);
    }
    if (filter.org) {
      params.push(filter.org);
      conditions.push(`u.org_unit_id = $${params.length}`);
    }
    if (filter.role) {
      params.push(filter.role);
      conditions.push(
        `EXISTS (
           SELECT 1
             FROM user_role ur
             JOIN role r ON r.id = ur.role_id
            WHERE ur.user_id = u.id
              AND r.code = $${params.length}
         )`,
      );
    }
    if (filter.keyword) {
      params.push(`%${filter.keyword}%`);
      conditions.push(
        `(u.username ILIKE $${params.length}
          OR u.display_name ILIKE $${params.length}
          OR u.email ILIKE $${params.length})`,
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countParams = [...params];

    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;

    const itemsResult = await q.query<UserRow>(
      `SELECT ${USER_COLUMNS} ${USER_FROM} ${where}
        ORDER BY u.id
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count ${USER_FROM} ${where}`,
      countParams,
    );

    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async listOrgUnits(q: Queryable): Promise<OrgUnitRow[]> {
    const result = await q.query<OrgUnitRow>(LIST_ORG_UNITS_SQL);
    return result.rows;
  }

  async findOrgUnitRow(q: Queryable, id: number): Promise<OrgUnitRow | null> {
    const result = await q.query<OrgUnitRow>(FIND_ORG_UNIT_ROW_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async insertOrgUnit(
    q: Queryable,
    data: {
      type: 'team' | 'group';
      name: string;
      parentId: number | null;
      leaderUserId: number | null;
      now: Date;
    },
  ): Promise<number> {
    const result = await q.query<{ id: number }>(INSERT_ORG_UNIT_SQL, [
      data.type,
      data.name,
      data.parentId,
      data.leaderUserId,
      data.now,
    ]);
    const id = result.rows[0]?.id;
    if (!id) {
      throw new Error('创建组织单元失败');
    }
    return id;
  }

  async updateOrgUnit(
    q: Queryable,
    id: number,
    data: { name: string; leaderUserId: number | null; now: Date },
  ): Promise<void> {
    await q.query(UPDATE_ORG_UNIT_SQL, [id, data.name, data.leaderUserId, data.now]);
  }

  async assignUserToOrgUnit(
    q: Queryable,
    userId: number,
    orgUnitId: number,
    now: Date,
  ): Promise<void> {
    await q.query(ASSIGN_USER_ORG_SQL, [userId, orgUnitId, now]);
  }
}
