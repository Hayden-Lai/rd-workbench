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
  return `ai_${randomBytes(8).toString('hex')}`;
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

describe.skipIf(!hasDb)('schema ai', () => {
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

  it('creates all ai tables', async () => {
    const result = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1)
       ORDER BY table_name`,
      [['ai_provider', 'ai_model', 'ai_route', 'suggestion_run']],
    );

    expect(result.rows.map((row) => row.table_name)).toEqual([
      'ai_model',
      'ai_provider',
      'ai_route',
      'suggestion_run',
    ]);
  });

  it('ai_provider 包含 api_key_ciphertext 与 key_last4', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'ai_provider'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['api_key_ciphertext', 'key_last4']],
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      'api_key_ciphertext',
      'key_last4',
    ]);
  });

  it('ai_model 包含 provider_id、model_id、capability、context_window、is_default', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'ai_model'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['provider_id', 'model_id', 'capability', 'context_window', 'is_default']],
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      'capability',
      'context_window',
      'is_default',
      'model_id',
      'provider_id',
    ]);
  });

  it('ai_route 包含 feature、primary_model_id、fallback_model_id、enabled', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'ai_route'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['feature', 'primary_model_id', 'fallback_model_id', 'enabled']],
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      'enabled',
      'fallback_model_id',
      'feature',
      'primary_model_id',
    ]);
  });

  it('suggestion_run 包含 user_id、rule_ids、source、prompt_version、input_hash、output、fallback_reason', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'suggestion_run'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [
        [
          'user_id',
          'rule_ids',
          'source',
          'prompt_version',
          'input_hash',
          'output',
          'fallback_reason',
        ],
      ],
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      'fallback_reason',
      'input_hash',
      'output',
      'prompt_version',
      'rule_ids',
      'source',
      'user_id',
    ]);
  });
});

describe.skipIf(!hasDb)('no plaintext key column', () => {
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

  it('ai_provider 不存在明文 Key 列', async () => {
    const result = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'ai_provider'`,
    );

    const columns = result.rows.map((row) => row.column_name);
    const plaintextKeyColumns = columns.filter((column) =>
      ['api_key', 'key', 'secret', 'api_secret'].includes(column),
    );

    expect(plaintextKeyColumns).toEqual([]);
  });

  it('api_key_ciphertext 与 key_last4 存在且类型为 text', async () => {
    const result = await pool.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'ai_provider'
         AND column_name = ANY($1)
       ORDER BY column_name`,
      [['api_key_ciphertext', 'key_last4']],
    );

    expect(result.rows).toEqual([
      { column_name: 'api_key_ciphertext', data_type: 'text' },
      { column_name: 'key_last4', data_type: 'text' },
    ]);
  });
});

describe.runIf(!hasDb)('schema ai（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
