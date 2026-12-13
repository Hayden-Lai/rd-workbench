import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';

/** 已启动的测试数据库句柄。 */
export interface TestPgServer {
  /** 连接串，形如 postgres://postgres:xxx@127.0.0.1:port/rdw_test */
  url: string;
  /** 停止数据库并清理临时目录。 */
  stop: () => Promise<void>;
}

/** 获取一个空闲端口。 */
async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        const { port } = address;
        server.close(() => resolve(port));
      } else {
        server.close(() => reject(new Error('无法获取空闲端口')));
      }
    });
  });
}

/**
 * 启动测试用 PG18：
 * - 若已设置 TEST_DATABASE_URL，直接使用；
 * - 否则用 embedded-postgres 启动临时实例并创建 rdw_test 数据库。
 * 启动失败时抛出带中文提示的错误。
 */
export async function startTestPgServer(): Promise<TestPgServer> {
  const existing = process.env.TEST_DATABASE_URL;
  if (existing) {
    return { url: existing, stop: async () => undefined };
  }

  // Windows 下系统临时目录常带受限 ACL，initdb 无法 chmod；允许用
  // RDW_TEST_PG_BASE_DIR 指定工作区内的目录（Linux 上默认仍是系统临时目录）。
  const baseDir = process.env.RDW_TEST_PG_BASE_DIR ?? tmpdir();
  const databaseDir = await mkdtemp(join(baseDir, 'rdw-pg-'));
  const port = await getFreePort();
  const password = randomBytes(16).toString('hex');

  const pgServer = new EmbeddedPostgres({
    databaseDir,
    port,
    user: 'postgres',
    password,
    persistent: false,
    // 固定 C locale 与 UTF8：避免 Windows 中文系统 locale 下
    // initdb 找不到文本检索配置而失败。
    initdbFlags: ['--locale=C', '--encoding=UTF8'],
  });

  try {
    await pgServer.initialise();
    await pgServer.start();
    await pgServer.createDatabase('rdw_test');
  } catch (error) {
    await rm(databaseDir, { recursive: true, force: true }).catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`集成测试未运行：无可用 PG18（${message}）`);
  }

  const url = `postgres://postgres:${password}@127.0.0.1:${port}/rdw_test`;

  return {
    url,
    stop: async () => {
      await pgServer.stop().catch(() => undefined);
      await rm(databaseDir, { recursive: true, force: true }).catch(() => undefined);
    },
  };
}
