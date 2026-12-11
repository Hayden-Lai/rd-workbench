import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;
const realMigrationsDir = join(process.cwd(), 'migrations');

const SCHEMA_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

function uniqueSchemaName(): string {
  return `cfg_${randomBytes(8).toString('hex')}`;
}

function assertSafeSchemaName(schema: string): void {
  if (!SCHEMA_NAME_PATTERN.test(schema)) {
    throw new Error(`非法 schema 名：${schema}`);
  }
}

async function createTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query(`CREATE SCHEMA "${schema}"`);
}

async function dropTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
}

function schemaPool(schema: string): pg.Pool {
  assertSafeSchemaName(schema);
  return new pg.Pool({
    connectionString: databaseUrl,
    options: `-c search_path="${schema}"`,
  });
}

describe.skipIf(!hasDb)('schema config', () => {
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
    await dropTestSchema(adminPool, schema);
    await adminPool.end();
  });

  it('creates all config tables', async () => {
    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1)
       ORDER BY table_name`,
      [
        [
          'work_type',
          'dod_template',
          'rule_version',
          'rule_param',
          'calendar_day',
          'notification_template',
          'suggestion_rule',
          'system_setting',
          'init_baseline',
        ],
      ],
    );

    const actual = result.rows.map((row) => row.table_name);
    expect(actual).toEqual([
      'calendar_day',
      'dod_template',
      'init_baseline',
      'notification_template',
      'rule_param',
      'rule_version',
      'suggestion_rule',
      'system_setting',
      'work_type',
    ]);
  });

  it('creates expected columns', async () => {
    const workTypeColumns = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'work_type'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['code', 'category', 'name', 'fixed_points', 'default_days', 'accept_mode', 'is_system', 'is_active']],
    );
    expect(workTypeColumns.rows.map((row) => row.column_name)).toEqual([
      'accept_mode',
      'category',
      'code',
      'default_days',
      'fixed_points',
      'is_active',
      'is_system',
      'name',
    ]);

    const ruleParamColumns = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'rule_param'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['key', 'value', 'effective_month', 'rule_version_id']],
    );
    expect(ruleParamColumns.rows.map((row) => row.column_name)).toEqual([
      'effective_month',
      'key',
      'rule_version_id',
      'value',
    ]);
  });
});

describe.skipIf(!hasDb)('schema config constraints', () => {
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
    await dropTestSchema(adminPool, schema);
    await adminPool.end();
  });

  it('enforces unique (key, effective_month) on rule_param', async () => {
    await pool.query(
      `INSERT INTO rule_param (key, value, effective_month)
       VALUES ($1, $2::jsonb, $3)`,
      ['capacity_ratio', '{"value": 1}', '2026-12'],
    );

    await expect(
      pool.query(
        `INSERT INTO rule_param (key, value, effective_month)
         VALUES ($1, $2::jsonb, $3)`,
        ['capacity_ratio', '{"value": 2}', '2026-12'],
      ),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('enforces work_type is_system and is_active defaults', async () => {
    const result = await pool.query<{ is_system: boolean; is_active: boolean }>(
      `INSERT INTO work_type (code, category, name, fixed_points, default_days, accept_mode)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING is_system, is_active`,
      ['dev', '开发', '开发任务', 10, 1, 'full'],
    );

    expect(result.rows[0]).toEqual({ is_system: false, is_active: true });
  });

  it('enforces accept_mode check', async () => {
    await expect(
      pool.query(
        `INSERT INTO work_type (code, category, name, fixed_points, default_days, accept_mode)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['invalid_accept', '开发', '开发任务', 10, 1, 'invalid'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces default_days check', async () => {
    await expect(
      pool.query(
        `INSERT INTO work_type (code, category, name, fixed_points, default_days, accept_mode)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['invalid_days', '开发', '开发任务', 10, 0.3, 'full'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces calendar_day kind check', async () => {
    await expect(
      pool.query(
        `INSERT INTO calendar_day (day, kind)
         VALUES ($1, $2)`,
        ['2026-12-01', 'invalid'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces notification_template channel check', async () => {
    await expect(
      pool.query(
        `INSERT INTO notification_template (event, title_tpl, body_tpl, channel)
         VALUES ($1, $2, $3, $4)`,
        ['task.created', '标题', '正文', 'invalid'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces suggestion_rule priority check', async () => {
    await expect(
      pool.query(
        `INSERT INTO suggestion_rule (code, name, priority, scope)
         VALUES ($1, $2, $3, $4)`,
        ['rule_low', '低优先级规则', 0, 'task'],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });
});

describe.runIf(!hasDb)('schema config（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
