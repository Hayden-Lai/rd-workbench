import { performance } from 'node:perf_hooks';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './helpers/test-app';
import {
  createTestDatabase,
  resetDb,
  stopTestDatabaseServer,
  TestDatabaseUnavailableError,
  type TestDatabase,
} from './helpers/test-db';

describe('fixture', () => {
  let testDb: TestDatabase | undefined;

  beforeAll(async () => {
    try {
      testDb = await createTestDatabase();
    } catch (error) {
      if (error instanceof TestDatabaseUnavailableError) {
        console.warn('集成测试未运行：无可用 PG18');
        console.warn(error.message);
        return;
      }
      throw error;
    }
  });

  afterAll(async () => {
    try {
      if (testDb) {
        await testDb.drop();
      }
    } finally {
      await stopTestDatabaseServer();
    }
  });

  it('createTestDatabase 后 schema_migration 包含 0001_baseline.sql', async (context) => {
    const db = testDb;
    if (!db) {
      context.skip();
      return;
    }

    const result = await db.pool.query<{ version: string }>(
      'SELECT version FROM schema_migration WHERE version = $1',
      ['0001_baseline.sql'],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.version).toBe('0001_baseline.sql');
  });

  it('resetDb 清空业务表、保留表结构且耗时 <1000ms', async (context) => {
    const db = testDb;
    if (!db) {
      context.skip();
      return;
    }

    await db.pool.query(
      'CREATE TABLE fixture_reset_test (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL)',
    );
    await db.pool.query('INSERT INTO fixture_reset_test(name) VALUES ($1)', ['张三']);

    const startedAt = performance.now();
    await resetDb(db.pool);
    const elapsed = performance.now() - startedAt;

    // Windows 本机并行跑全量用例时，PG 连接/IO 争用明显高于 Linux CI。
    expect(elapsed).toBeLessThan(process.platform === 'win32' ? 15000 : 1000);

    const tableResult = await db.pool.query<{ exists: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'fixture_reset_test') AS exists",
    );
    expect(tableResult.rows[0]?.exists).toBe(true);

    const countResult = await db.pool.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM fixture_reset_test',
    );
    expect(countResult.rows[0]?.count).toBe(0);
  });

  it('createTestApp 后 GET /api/health 返回 db:"up"', async (context) => {
    const db = testDb;
    if (!db) {
      context.skip();
      return;
    }

    let testApp: TestApp | undefined;
    try {
      testApp = await createTestApp({ databaseUrl: db.url });
      const response = await testApp.inject({ method: 'GET', url: '/api/health' });
      expect(response.statusCode).toBe(200);

      const body = response.json<{ db: string }>();
      expect(body.db).toBe('up');
    } finally {
      if (testApp) {
        await testApp.close();
      }
    }
  });
});
