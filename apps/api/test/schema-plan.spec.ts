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
  return `plan_${randomBytes(8).toString('hex')}`;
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

const expectedPlanTables = [
  'period',
  'monthly_plan',
  'plan_objection',
  'task',
  'task_month_alloc',
  'task_change_log',
  'task_evidence',
  'attachment',
  'acceptance',
  'cycle_change_request',
  'notification',
] as const;

describe.skipIf(!hasDb)('schema plan', () => {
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

  it('计划、任务、验收相关 11 张表全部存在', async () => {
    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1)
       ORDER BY table_name`,
      [[...expectedPlanTables]],
    );

    const actual = result.rows.map((row) => row.table_name);
    expect(actual).toEqual([
      'acceptance',
      'attachment',
      'cycle_change_request',
      'monthly_plan',
      'notification',
      'period',
      'plan_objection',
      'task',
      'task_change_log',
      'task_evidence',
      'task_month_alloc',
    ]);
  });
});

describe.skipIf(!hasDb)('schema task', () => {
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

  it('task 表包含 work_type_snapshot、dod_snapshot 两列且数据类型为 jsonb', async () => {
    const result = await pool.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'task'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['work_type_snapshot', 'dod_snapshot']],
    );

    expect(result.rows).toEqual([
      { column_name: 'dod_snapshot', data_type: 'jsonb' },
      { column_name: 'work_type_snapshot', data_type: 'jsonb' },
    ]);
  });

  it('task_no 唯一约束：插入重复 task_no 报错', async () => {
    const period = await pool.query<{ id: number }>(
      `INSERT INTO period (month, status)
       VALUES ($1, $2)
       RETURNING id`,
      ['2026-12', 'active'],
    );
    const owner = await pool.query<{ id: number }>(
      `INSERT INTO app_user (username, display_name, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ['task_owner', '任务负责人', 'hash-task-owner'],
    );
    const periodId = period.rows[0]?.id;
    const ownerId = owner.rows[0]?.id;
    expect(periodId).toBeTypeOf('number');
    expect(ownerId).toBeTypeOf('number');

    const insertTask = (taskNo: string): Promise<unknown> =>
      pool.query(
        `INSERT INTO task (
           task_no, title, owner_id, category, work_type_code,
           work_type_snapshot, fixed_points, priority, status,
           start_date, due_date, plan_days, dod_snapshot, created_by, period_id
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6::jsonb, $7, $8, $9,
           $10, $11, $12, $13::jsonb, $14, $15
         )`,
        [
          taskNo,
          '示例任务',
          ownerId,
          'A',
          'dev',
          '{"name":"开发"}',
          10,
          'P1',
          'draft',
          '2026-12-01',
          '2026-12-31',
          2,
          '{"criteria":[]}',
          ownerId,
          periodId,
        ],
      );

    await insertTask('T-2026-001');
    await expect(insertTask('T-2026-001')).rejects.toMatchObject({ code: '23505' });
  });

  it('status CHECK 约束拒绝非法值', async () => {
    const period = await pool.query<{ id: number }>(
      `INSERT INTO period (month, status)
       VALUES ($1, $2)
       RETURNING id`,
      ['2026-11', 'active'],
    );
    const owner = await pool.query<{ id: number }>(
      `INSERT INTO app_user (username, display_name, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ['invalid_status_owner', '非法状态负责人', 'hash-invalid-status'],
    );
    const periodId = period.rows[0]?.id;
    const ownerId = owner.rows[0]?.id;
    expect(periodId).toBeTypeOf('number');
    expect(ownerId).toBeTypeOf('number');

    await expect(
      pool.query(
        `INSERT INTO task (
           task_no, title, owner_id, category, work_type_code,
           work_type_snapshot, fixed_points, priority, status,
           start_date, due_date, plan_days, dod_snapshot, created_by, period_id
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6::jsonb, $7, $8, $9,
           $10, $11, $12, $13::jsonb, $14, $15
         )`,
        [
          'T-INVALID-STATUS',
          '非法状态任务',
          ownerId,
          'A',
          'dev',
          '{"name":"开发"}',
          10,
          'P1',
          'invalid',
          '2026-11-01',
          '2026-11-30',
          2,
          '{"criteria":[]}',
          ownerId,
          periodId,
        ],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('status CHECK 约束接受 R-TASK-02 全部合法状态', async () => {
    const period = await pool.query<{ id: number }>(
      `INSERT INTO period (month, status)
       VALUES ($1, $2)
       RETURNING id`,
      ['2026-10', 'active'],
    );
    const owner = await pool.query<{ id: number }>(
      `INSERT INTO app_user (username, display_name, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ['valid_status_owner', '合法状态负责人', 'hash-valid-status'],
    );
    const periodId = period.rows[0]?.id;
    const ownerId = owner.rows[0]?.id;
    expect(periodId).toBeTypeOf('number');
    expect(ownerId).toBeTypeOf('number');

    const validStatuses = [
      'draft',
      'todo',
      'active',
      'blocked',
      'pending',
      'accepted',
      'rejected',
      'cancelled',
      'closed',
    ] as const;

    for (const [index, status] of validStatuses.entries()) {
      await pool.query(
        `INSERT INTO task (
           task_no, title, owner_id, category, work_type_code,
           work_type_snapshot, fixed_points, priority, status,
           start_date, due_date, plan_days, dod_snapshot, created_by, period_id
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6::jsonb, $7, $8, $9,
           $10, $11, $12, $13::jsonb, $14, $15
         )`,
        [
          `T-VALID-${index}`,
          `合法状态任务 ${status}`,
          ownerId,
          'A',
          'dev',
          '{"name":"开发"}',
          10,
          'P1',
          status,
          '2026-10-01',
          '2026-10-31',
          2,
          '{"criteria":[]}',
          ownerId,
          periodId,
        ],
      );
    }

    const result = await pool.query<{ count: string }>(
      `SELECT count(*)::text AS count
       FROM task
       WHERE period_id = $1`,
      [periodId],
    );
    expect(result.rows[0]?.count).toBe(String(validStatuses.length));
  });
});

describe.skipIf(!hasDb)('indexes', () => {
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

  it('常用查询索引已建立', async () => {
    const result = await pool.query<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef
       FROM pg_indexes
       WHERE schemaname = current_schema()
         AND indexname = ANY($1)
       ORDER BY indexname`,
      [
        [
          'task_owner_period_idx',
          'task_status_due_idx',
          'monthly_plan_period_idx',
          'notification_user_read_idx',
        ],
      ],
    );

    const indexes = new Map(result.rows.map((row) => [row.indexname, row.indexdef]));

    expect(indexes.get('task_owner_period_idx')).toContain('owner_id');
    expect(indexes.get('task_owner_period_idx')).toContain('period_id');
    expect(indexes.get('task_status_due_idx')).toContain('status');
    expect(indexes.get('task_status_due_idx')).toContain('due_date');
    expect(indexes.get('monthly_plan_period_idx')).toContain('period_id');
    expect(indexes.get('notification_user_read_idx')).toContain('user_id');
    expect(indexes.get('notification_user_read_idx')).toContain('read_at');
  });
});

describe.runIf(!hasDb)('schema plan（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
