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
  return `stl_${randomBytes(8).toString('hex')}`;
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

interface SettlementFixture {
  periodId: number;
  userId: number;
  batchId: number;
  rowId: number;
}

async function insertPeriod(pool: pg.Pool, month: string): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status)
     VALUES ($1, $2)
     RETURNING id`,
    [month, 'active'],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

async function insertUser(pool: pg.Pool, username: string): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, status)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [username, `用户${username}`, 'hash-settlement', 'active'],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

async function insertBatch(
  pool: pg.Pool,
  periodId: number,
  status: 'draft' | 'published',
  version = 1,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO settlement_batch (period_id, status, version)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [periodId, status, version],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

async function insertRow(
  pool: pg.Pool,
  batchId: number,
  userId: number,
  version = 1,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO settlement_row (batch_id, user_id, rule_version_no, version)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [batchId, userId, 'v1', version],
  );
  const id = result.rows[0]?.id;
  expect(id).toBeTypeOf('number');
  return id as number;
}

let publishedFixtureSeq = 0;

async function createPublishedFixture(pool: pg.Pool): Promise<SettlementFixture> {
  // 同一 schema 内会被多个用例调用，月份必须唯一，否则 period.month 冲突。
  const month = `2199-${String(++publishedFixtureSeq).padStart(2, '0')}`;
  const periodId = await insertPeriod(pool, month);
  const userId = await insertUser(pool, `published_user_${randomBytes(4).toString('hex')}`);
  const batchId = await insertBatch(pool, periodId, 'published');
  const rowId = await insertRow(pool, batchId, userId);
  return { periodId, userId, batchId, rowId };
}

describe.skipIf(!hasDb)('schema settlement', () => {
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

  it('creates settlement tables', async () => {
    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1)
       ORDER BY table_name`,
      [['settlement_batch', 'settlement_row', 'appeal']],
    );

    expect(result.rows.map((row) => row.table_name)).toEqual([
      'appeal',
      'settlement_batch',
      'settlement_row',
    ]);
  });

  it('settlement_row has version and kpi snapshot columns', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'settlement_row'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['version', 'kpi_raw', 'kpi_capped', 'kpi_score', 'rule_version_no', 'detail']],
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      'detail',
      'kpi_capped',
      'kpi_raw',
      'kpi_score',
      'rule_version_no',
      'version',
    ]);
  });

  it('settlement_batch unique period version', async () => {
    const periodId = await insertPeriod(pool, '2026-11');
    await insertBatch(pool, periodId, 'draft', 1);

    await expect(insertBatch(pool, periodId, 'draft', 1)).rejects.toMatchObject({
      code: '23505',
    });
  });
});

describe.skipIf(!hasDb)('settlement immutable', () => {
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

  it('published row cannot be updated', async () => {
    const { rowId } = await createPublishedFixture(pool);

    await expect(
      pool.query(
        `UPDATE settlement_row
         SET total_points = $1
         WHERE id = $2`,
        [100, rowId],
      ),
    ).rejects.toThrow(/settlement_row_immutable/);
  });

  it('published row cannot be deleted', async () => {
    const { rowId } = await createPublishedFixture(pool);

    await expect(
      pool.query(`DELETE FROM settlement_row WHERE id = $1`, [rowId]),
    ).rejects.toThrow(/settlement_row_immutable/);
  });

  it('draft row can be updated', async () => {
    const periodId = await insertPeriod(pool, '2026-10');
    const userId = await insertUser(pool, `draft_user_${randomBytes(4).toString('hex')}`);
    const batchId = await insertBatch(pool, periodId, 'draft');
    const rowId = await insertRow(pool, batchId, userId);

    const result = await pool.query<{ total_points: number }>(
      `UPDATE settlement_row
       SET total_points = $1
       WHERE id = $2
       RETURNING total_points`,
      [88.5, rowId],
    );

    expect(result.rows[0]?.total_points).toBe(88.5);
  });

  it('new version row can be inserted', async () => {
    const periodId = await insertPeriod(pool, '2026-09');
    const userId = await insertUser(pool, `version_user_${randomBytes(4).toString('hex')}`);
    const batchId = await insertBatch(pool, periodId, 'published', 1);

    const rowId = await insertRow(pool, batchId, userId, 2);

    const result = await pool.query<{ version: number }>(
      `SELECT version
       FROM settlement_row
       WHERE id = $1`,
      [rowId],
    );

    expect(result.rows[0]?.version).toBe(2);
  });
});

describe.runIf(!hasDb)('schema settlement（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
