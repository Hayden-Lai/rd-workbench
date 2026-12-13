import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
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

function uniqueSchemaName(): string {
  return `mig_${randomBytes(8).toString('hex')}`;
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

async function createTempMigrations(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'rdw-mig-'));
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(dir, name), content, 'utf8');
  }
  return dir;
}

describe.skipIf(!hasDb)('migrate idempotent', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
  });

  afterAll(async () => {
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
  });

  it('空库执行后有 schema_migration 记录，第二次 applied 为空', async () => {
    const pool = schemaPool(schema);
    try {
      const allFiles = (await readdir(realMigrationsDir))
        .filter((name) => name.endsWith('.sql'))
        .sort();

      const first = await runMigrations(pool, realMigrationsDir);
      expect(first.applied).toEqual(allFiles);
      expect(first.skipped).toEqual([]);

      const countResult = await pool.query<{ count: number }>(
        'SELECT count(*)::int AS count FROM schema_migration',
      );
      expect(countResult.rows[0]?.count).toBe(allFiles.length);

      const second = await runMigrations(pool, realMigrationsDir);
      expect(second.applied).toEqual([]);
      expect(second.skipped).toEqual(allFiles);
    } finally {
      await pool.end();
    }
  });
});

describe.skipIf(!hasDb)('checksum mismatch', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let tempDir: string;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    tempDir = await createTempMigrations({
      '0001_a.sql': 'CREATE TABLE checksum_demo (id int);',
    });
  });

  afterAll(async () => {
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('已执行迁移文件内容被改动 → 执行器报错并拒绝继续', async () => {
    const pool = schemaPool(schema);
    try {
      await runMigrations(pool, tempDir);

      const file = join(tempDir, '0001_a.sql');
      await writeFile(file, 'CREATE TABLE checksum_demo (id int); -- 内容已变更', 'utf8');

      await expect(runMigrations(pool, tempDir)).rejects.toThrow(/迁移文件校验和不一致：0001_a\.sql/);
    } finally {
      await pool.end();
    }
  });
});

describe.skipIf(!hasDb)('migrate order', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let tempDir: string;

  beforeAll(async () => {
    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    tempDir = await createTempMigrations({
      '0002_b.sql':
        'CREATE TABLE migrate_order_0002 (id int);\nINSERT INTO missing_table_for_order (id) VALUES (1);',
      '0001_a.sql':
        'CREATE TABLE migrate_order_0001 (id int);\nINSERT INTO migrate_order_0001 (id) VALUES (1);',
    });
  });

  afterAll(async () => {
    await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await adminPool.end();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('迁移按文件名顺序、每个文件一个事务，0002 失败只回滚 0002', async () => {
    const pool = schemaPool(schema);
    try {
      await expect(runMigrations(pool, tempDir)).rejects.toThrow(/执行迁移文件失败：0002_b\.sql/);

      const firstTable = await pool.query<{ exists: boolean }>(
        "SELECT to_regclass('migrate_order_0001') IS NOT NULL AS exists",
      );
      expect(firstTable.rows[0]?.exists).toBe(true);

      const secondTable = await pool.query<{ exists: boolean }>(
        "SELECT to_regclass('migrate_order_0002') IS NOT NULL AS exists",
      );
      expect(secondTable.rows[0]?.exists).toBe(false);

      const records = await pool.query<{ version: string }>(
        'SELECT version FROM schema_migration ORDER BY version',
      );
      expect(records.rows.map((row) => row.version)).toEqual(['0001_a.sql']);
    } finally {
      await pool.end();
    }
  });
});

describe.runIf(!hasDb)('migrate（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
