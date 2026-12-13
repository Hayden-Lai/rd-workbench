import { randomBytes } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate';
import { join } from 'node:path';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;
const realMigrationsDir = join(process.cwd(), 'migrations');

function uniqueSchemaName(): string {
  return `schema_identity_${randomBytes(8).toString('hex')}`;
}

async function createTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  await pool.query(`CREATE SCHEMA ${schema}`);
}

function schemaPool(schema: string): pg.Pool {
  return new pg.Pool({
    connectionString: databaseUrl,
    options: `-c search_path=${schema}`,
  });
}

const expectedTables = [
  'app_user',
  'role',
  'permission',
  'role_permission',
  'user_role',
  'user_permission_override',
  'user_scope_override',
  'org_unit',
  'kpi_role',
] as const;

describe.skipIf(!hasDb)('schema identity', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
    await runMigrations(pool, realMigrationsDir);
  });

  afterAll(async () => {
    await pool.end();
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
  });

  it('身份与权限相关表全部存在', async () => {
    for (const table of expectedTables) {
      const result = await pool.query<{ exists: boolean }>(
        'SELECT to_regclass($1) IS NOT NULL AS exists',
        [table],
      );
      expect(result.rows[0]?.exists, `表 ${table} 应存在`).toBe(true);
    }
  });

  it('app_user 包含 wecom_userid、token_version、failed_login_count、locked_until', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
         FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'app_user'`,
    );
    const columns = new Set(result.rows.map((row) => row.column_name));
    for (const column of ['wecom_userid', 'token_version', 'failed_login_count', 'locked_until']) {
      expect(columns.has(column), `app_user 应包含列 ${column}`).toBe(true);
    }
  });
});

describe.skipIf(!hasDb)('schema identity constraints', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
    await runMigrations(pool, realMigrationsDir);
  });

  afterAll(async () => {
    await pool.end();
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
  });

  it('username 唯一约束：插入重复 username 报错', async () => {
    await pool.query(
      'INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3)',
      ['alice', '爱丽丝', 'hash-a'],
    );
    await expect(
      pool.query(
        'INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3)',
        ['alice', '重复用户名', 'hash-b'],
      ),
    ).rejects.toThrow(/duplicate key value violates unique constraint/);
  });

  it('role.code 唯一约束：插入重复 code 报错', async () => {
    await pool.query(
      'INSERT INTO role (code, name, data_scope) VALUES ($1, $2, $3)',
      ['boss', '老板', 'all'],
    );
    await expect(
      pool.query('INSERT INTO role (code, name, data_scope) VALUES ($1, $2, $3)', [
        'boss',
        '重复角色',
        'self',
      ]),
    ).rejects.toThrow(/duplicate key value violates unique constraint/);
  });

  it('user_role 的 (user_id, role_id) 唯一约束', async () => {
    const user = await pool.query<{ id: number }>(
      'INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['bob', '鲍勃', 'hash-bob'],
    );
    const role = await pool.query<{ id: number }>(
      'INSERT INTO role (code, name, data_scope) VALUES ($1, $2, $3) RETURNING id',
      ['member', '成员', 'self'],
    );
    const userId = user.rows[0]?.id;
    const roleId = role.rows[0]?.id;
    expect(userId).toBeTypeOf('number');
    expect(roleId).toBeTypeOf('number');

    await pool.query('INSERT INTO user_role (user_id, role_id) VALUES ($1, $2)', [userId, roleId]);
    await expect(
      pool.query('INSERT INTO user_role (user_id, role_id) VALUES ($1, $2)', [userId, roleId]),
    ).rejects.toThrow(/duplicate key value violates unique constraint/);
  });

  it('外键 ON DELETE RESTRICT：删除被 user_role 引用的 role 报错', async () => {
    const user = await pool.query<{ id: number }>(
      'INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['carol', '卡罗尔', 'hash-carol'],
    );
    const role = await pool.query<{ id: number }>(
      'INSERT INTO role (code, name, data_scope) VALUES ($1, $2, $3) RETURNING id',
      ['reviewer', '审核员', 'team'],
    );
    const userId = user.rows[0]?.id;
    const roleId = role.rows[0]?.id;
    expect(userId).toBeTypeOf('number');
    expect(roleId).toBeTypeOf('number');

    await pool.query('INSERT INTO user_role (user_id, role_id) VALUES ($1, $2)', [userId, roleId]);
    await expect(pool.query('DELETE FROM role WHERE id = $1', [roleId])).rejects.toThrow(
      // PG18 的 RESTRICT 报错文案为 "violates RESTRICT setting of foreign key constraint"
      /violates (?:RESTRICT setting of )?foreign key constraint/,
    );
  });
});

describe.skipIf(!hasDb)('migrate', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
  });

  afterAll(async () => {
    await pool.end();
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
  });

  it('空库执行迁移后再次执行迁移为 no-op，且 schema_migration 记录正确', async () => {
    const allFiles = (await readdir(realMigrationsDir))
      .filter((name) => name.endsWith('.sql'))
      .sort();

    const first = await runMigrations(pool, realMigrationsDir);
    expect(first.applied).toEqual(allFiles);
    expect(first.skipped).toEqual([]);

    const records = await pool.query<{ version: string }>(
      'SELECT version FROM schema_migration ORDER BY version',
    );
    expect(records.rows.map((row) => row.version)).toEqual(allFiles);

    const second = await runMigrations(pool, realMigrationsDir);
    expect(second.applied).toEqual([]);
    expect(second.skipped).toEqual(allFiles);
  });
});

describe.runIf(!hasDb)('schema identity（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
