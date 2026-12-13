import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

const INIT_COMPLETED_KEY = 'init.completed';
const DEMO_SEEDED_KEY = 'demo.seeded';

const initCompletedSchema = z.object({
  initialized: z.boolean(),
  version: z.string(),
  appliedAt: z.string(),
});

export interface InitCompleted {
  initialized: boolean;
  version: string;
  appliedAt: string;
}

export interface InsertUserInput {
  username: string;
  displayName: string;
  passwordHash: string;
  mustChangePassword: boolean;
}

export interface InsertUserRoleInput {
  userId: number;
  roleId: number;
  isPrimary: boolean;
}

const FIND_INIT_COMPLETED_SQL = `
  SELECT value
    FROM system_setting
   WHERE key = $1
   LIMIT 1
`;

const INSERT_INIT_COMPLETED_SQL = `
  INSERT INTO system_setting (key, value, created_at, updated_at)
  VALUES ($1, $2::jsonb, $3, $4)
  ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = EXCLUDED.updated_at
`;

const FIND_DEMO_SEEDED_SQL = `
  SELECT value
    FROM system_setting
   WHERE key = $1
   LIMIT 1
`;

const RECORD_DEMO_SEEDED_SQL = `
  INSERT INTO system_setting (key, value, created_at, updated_at)
  VALUES ($1, 'true'::jsonb, $2, $2)
  ON CONFLICT (key) DO UPDATE SET
    value = 'true'::jsonb,
    updated_at = $2
`;

const HAS_PRIMARY_BOSS_SQL = `
  SELECT 1
    FROM app_user au
    JOIN user_role ur ON ur.user_id = au.id
    JOIN role r ON r.id = ur.role_id
   WHERE r.code = 'boss'
     AND ur.is_primary = true
   LIMIT 1
`;

const FIND_ROLE_ID_SQL = `
  SELECT id
    FROM role
   WHERE code = $1
   LIMIT 1
`;

const FIND_ROLE_ID_FOR_UPDATE_SQL = `
  SELECT id
    FROM role
   WHERE code = $1
   FOR UPDATE
`;

const INSERT_USER_SQL = `
  INSERT INTO app_user (
    username,
    display_name,
    password_hash,
    status,
    must_change_password,
    token_version,
    failed_login_count,
    locked_until,
    created_at,
    updated_at
  )
  VALUES ($1, $2, $3, 'active', $4, 0, 0, NULL, $5, $5)
  ON CONFLICT (username) DO NOTHING
  RETURNING id
`;

const UPSERT_DEMO_USER_SQL = `
  INSERT INTO app_user (
    username,
    display_name,
    password_hash,
    status,
    must_change_password,
    token_version,
    failed_login_count,
    locked_until,
    created_at,
    updated_at
  )
  VALUES ($1, $2, $3, 'active', $4, 0, 0, NULL, $5, $5)
  ON CONFLICT (username) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    password_hash = EXCLUDED.password_hash,
    status = 'active',
    must_change_password = EXCLUDED.must_change_password,
    updated_at = EXCLUDED.updated_at
  RETURNING id
`;

const INSERT_USER_ROLE_SQL = `
  INSERT INTO user_role (user_id, role_id, is_primary, created_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT DO NOTHING
`;

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

@Injectable()
export class InitRepository {
  constructor(@Inject(DbService) private readonly db: DbService) {}

  async findInitCompleted(q: Queryable = this.db): Promise<InitCompleted | null> {
    const result = await q.query<{ value: unknown }>(FIND_INIT_COMPLETED_SQL, [
      INIT_COMPLETED_KEY,
    ]);
    const row = result.rows[0];
    if (!row) {
      return null;
    }

    const parsed = initCompletedSchema.safeParse(parseJsonValue(row.value));
    return parsed.success ? parsed.data : null;
  }

  async isInitialized(q: Queryable = this.db): Promise<boolean> {
    const completed = await this.findInitCompleted(q);
    return completed?.initialized ?? false;
  }

  async insertInitCompleted(q: Queryable, now: Date): Promise<void> {
    const value = JSON.stringify({
      initialized: true,
      version: '1',
      appliedAt: now.toISOString(),
    });

    await q.query(INSERT_INIT_COMPLETED_SQL, [INIT_COMPLETED_KEY, value, now, now]);
  }

  async findDemoSeeded(q: Queryable = this.db): Promise<boolean> {
    const result = await q.query<{ value: unknown }>(FIND_DEMO_SEEDED_SQL, [
      DEMO_SEEDED_KEY,
    ]);
    const row = result.rows[0];
    if (!row) {
      return false;
    }

    const value = parseJsonValue(row.value);
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'object' && value !== null && 'seeded' in value) {
      return (value as { seeded: boolean }).seeded === true;
    }

    return false;
  }

  async recordDemoSeeded(q: Queryable, now: Date): Promise<void> {
    await q.query(RECORD_DEMO_SEEDED_SQL, [DEMO_SEEDED_KEY, now]);
  }

  async hasPrimaryBoss(q: Queryable): Promise<boolean> {
    const result = await q.query(HAS_PRIMARY_BOSS_SQL);
    return result.rows.length > 0;
  }

  async findRoleId(q: Queryable, code: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_ROLE_ID_SQL, [code]);
    return result.rows[0]?.id ?? null;
  }

  /** 事务内锁住角色行，串行化 createBoss，避免两个事务同时通过“已有 BOSS”检查。 */
  async lockRoleId(q: Queryable, code: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_ROLE_ID_FOR_UPDATE_SQL, [code]);
    return result.rows[0]?.id ?? null;
  }

  async insertUser(
    q: Queryable,
    input: InsertUserInput,
    now: Date,
  ): Promise<number> {
    const result = await q.query<{ id: number }>(INSERT_USER_SQL, [
      input.username,
      input.displayName,
      input.passwordHash,
      input.mustChangePassword,
      now,
    ]);

    const id = result.rows[0]?.id;
    if (typeof id !== 'number') {
      throw new AppError('CONFLICT_DUPLICATE', '用户名已存在');
    }
    return id;
  }

  async upsertDemoUser(
    q: Queryable,
    input: InsertUserInput,
    now: Date,
  ): Promise<number> {
    const result = await q.query<{ id: number }>(UPSERT_DEMO_USER_SQL, [
      input.username,
      input.displayName,
      input.passwordHash,
      input.mustChangePassword,
      now,
    ]);

    const id = result.rows[0]?.id;
    if (typeof id !== 'number') {
      throw new AppError('INTERNAL_ERROR', '创建演示用户失败');
    }
    return id;
  }

  async insertUserRole(
    q: Queryable,
    input: InsertUserRoleInput,
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_USER_ROLE_SQL, [
      input.userId,
      input.roleId,
      input.isPrimary,
      now,
    ]);
  }
}
