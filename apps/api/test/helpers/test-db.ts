import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../../scripts/migrate';
import { registerTypeParsers } from '../../src/db/type-parsers';
import { startTestPgServer, type TestPgServer } from './pg-server';

/** 测试数据库句柄：连接串、连接池和清理方法。 */
export interface TestDatabase {
  url: string;
  pool: pg.Pool;
  drop: () => Promise<void>;
}

/** 表示测试数据库环境不可用；遇到该错误时 fixture 才跳过，迁移失败等真实错误不会被吞掉。 */
export class TestDatabaseUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TestDatabaseUnavailableError';
  }
}

const MIGRATIONS_DIR = resolve(__dirname, '../../migrations');

/**
 * 清空 public schema 下除 schema_migration 外的所有业务表。
 * 使用单个 DO 块单条语句执行，表名由数据库系统目录读取并通过 format('%I') 安全引用，
 * 应用层不拼接任何用户输入；无表时循环自然跳过。
 */
const RESET_DB_SQL = [
  'DO $reset$',
  'DECLARE',
  '  target_table record;',
  'BEGIN',
  '  FOR target_table IN',
  '    SELECT tablename',
  '    FROM pg_tables',
  "    WHERE schemaname = 'public'",
  "      AND tablename <> 'schema_migration'",
  '  LOOP',
  "    EXECUTE format('TRUNCATE TABLE %I RESTART IDENTITY CASCADE', target_table.tablename);",
  '  END LOOP;',
  'END',
  '$reset$;',
].join('\n');

let fallbackServer: TestPgServer | undefined;
let fallbackServerPromise: Promise<TestPgServer> | undefined;

/** 获取测试库所在服务器的连接串；未配置时尝试启动 embedded-postgres 临时实例。 */
async function getBaseDatabaseUrl(): Promise<string> {
  const configured = process.env.TEST_DATABASE_URL;
  if (configured && configured.trim() !== '') {
    return configured;
  }

  if (!fallbackServerPromise) {
    fallbackServerPromise = startTestPgServer().catch((error: unknown) => {
      fallbackServerPromise = undefined;
      const message = error instanceof Error ? error.message : String(error);
      const detail = message.includes('集成测试未运行：无可用 PG18')
        ? message
        : `集成测试未运行：无可用 PG18（${message}）`;
      throw new TestDatabaseUnavailableError(detail);
    });
  }

  try {
    fallbackServer = await fallbackServerPromise;
  } catch (error) {
    fallbackServerPromise = undefined;
    if (error instanceof TestDatabaseUnavailableError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new TestDatabaseUnavailableError(`集成测试未运行：无可用 PG18（${message}）`);
  }

  return fallbackServer.url;
}

/** 若本模块启动了临时 PG18，则停止它；否则安全无操作。 */
export async function stopTestDatabaseServer(): Promise<void> {
  if (fallbackServer) {
    const server = fallbackServer;
    fallbackServer = undefined;
    fallbackServerPromise = undefined;
    await server.stop();
  }
}

function assertSafeDatabaseName(name: string): void {
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw new Error(`测试数据库名不合法：${name}`);
  }
}

/** 基于原连接串，把路径替换为新的测试库名。 */
function buildTestUrl(baseUrl: string, databaseName: string): string {
  const parsed = new URL(baseUrl);
  parsed.pathname = `/${databaseName}`;
  return parsed.toString();
}

/**
 * 删除测试库。库名由本文件生成且已通过 assertSafeDatabaseName 校验。
 * PostgreSQL 不支持将 DROP DATABASE 的库名参数化，因此此处使用数组拼接；
 * 库名唯一且格式受限，风险可控。
 */
async function dropDatabase(baseUrl: string, databaseName: string): Promise<void> {
  assertSafeDatabaseName(databaseName);
  const admin = new pg.Client({ connectionString: baseUrl });
  await admin.connect();
  try {
    const dropSql = ['DROP DATABASE IF EXISTS ', databaseName, ' WITH (FORCE)'].join('');
    await admin.query(dropSql);
  } finally {
    await admin.end().catch(() => undefined);
  }
}

/**
 * 创建独立测试数据库：
 * - 在 TEST_DATABASE_URL 所在服务器创建 rdw_t_<随机> 库；
 * - 执行 apps/api/migrations 下迁移；
 * - 返回连接串、连接池与 drop() 清理方法。
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  registerTypeParsers();

  const baseUrl = await getBaseDatabaseUrl();
  const databaseName = `rdw_t_${randomBytes(8).toString('hex')}`;
  assertSafeDatabaseName(databaseName);

  const admin = new pg.Client({ connectionString: baseUrl });
  try {
    await admin.connect();
  } catch (error) {
    await admin.end().catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    throw new TestDatabaseUnavailableError(`集成测试未运行：无法连接测试数据库服务器（${message}）`);
  }

  try {
    // CREATE DATABASE 无法参数化库名；库名仅由 randomBytes 生成并已校验白名单。
    const createSql = ['CREATE DATABASE ', databaseName].join('');
    await admin.query(createSql);
  } catch (error) {
    await admin.end().catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    throw new TestDatabaseUnavailableError(`集成测试未运行：无法创建测试数据库（${message}）`);
  }

  await admin.end().catch(() => undefined);

  const testUrl = buildTestUrl(baseUrl, databaseName);
  const pool = new pg.Pool({ connectionString: testUrl });

  try {
    await runMigrations(pool, MIGRATIONS_DIR, () => undefined);
  } catch (error) {
    await pool.end().catch(() => undefined);
    await dropDatabase(baseUrl, databaseName).catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`集成测试未运行：迁移测试数据库失败（${message}）`);
  }

  return {
    url: testUrl,
    pool,
    drop: async () => {
      await pool.end().catch(() => undefined);
      await dropDatabase(baseUrl, databaseName);
    },
  };
}

/**
 * 清空 public schema 下除 schema_migration 外的所有业务表。
 * 单条 DO 块执行，目标耗时 <1s；无表时为 no-op。
 */
export async function resetDb(pool: pg.Pool): Promise<void> {
  await pool.query(RESET_DB_SQL);
  // 测试库默认视为“已初始化”，让初始化门禁放行业务接口；
  // 专门测门禁的用例（init.spec）自己 TRUNCATE，不走本函数。
  await pool.query(
    `INSERT INTO system_setting (key, value)
     VALUES ('init.completed', $1::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify({ initialized: true, version: 'baseline', appliedAt: new Date(0).toISOString() })],
  );
}
