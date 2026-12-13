import { randomBytes } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pg from 'pg';
import { createApp } from '../../src/main';

type InjectOptions = Exclude<Parameters<NestFastifyApplication['inject']>[0], string | undefined>;

/** 测试注入响应：仅约束 fixture 中需要使用的字段。 */
export interface TestInjectionResponse {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  json<T>(): T;
}

/** 测试仅需要 Fastify inject 能力，这里定义最小接口。 */
interface FastifyInjector {
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
}

function isFastifyInjector(value: unknown): value is FastifyInjector {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { inject?: unknown };
  return typeof candidate.inject === 'function';
}

/** 测试应用句柄：Nest 应用、Fastify inject 便捷方法和 close。 */
export interface TestApp {
  app: NestFastifyApplication;
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
  close: () => Promise<void>;
}

const TEST_ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'NODE_ENV'] as const;
type TestEnvKey = (typeof TEST_ENV_KEYS)[number];

interface EnvSnapshot {
  key: TestEnvKey;
  value: string | undefined;
}

function captureEnv(): EnvSnapshot[] {
  return TEST_ENV_KEYS.map((key) => ({ key, value: process.env[key] }));
}

function restoreEnv(snapshots: EnvSnapshot[]): void {
  for (const { key, value } of snapshots) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

/**
 * 创建测试用 Nest 应用实例。
 * 设置测试所需环境变量（随机假密钥，避免硬编码），返回可注入请求的 app。
 * close() 会恢复原环境变量，避免测试间相互污染。
 */
export async function createTestApp(options: {
  databaseUrl: string;
  /** 默认把库标记为已初始化，让初始化门禁放行业务接口；测门禁本身时传 false。 */
  initialized?: boolean;
}): Promise<TestApp> {
  const envSnapshots = captureEnv();

  process.env.DATABASE_URL = options.databaseUrl;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'test';

  if (options.initialized !== false) {
    const pool = new pg.Pool({ connectionString: options.databaseUrl });
    try {
      await pool.query(
        `INSERT INTO system_setting (key, value)
         VALUES ('init.completed', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [JSON.stringify({ initialized: true, version: 'baseline', appliedAt: new Date(0).toISOString() })],
      );
    } finally {
      await pool.end();
    }
  }

  let app: NestFastifyApplication;
  try {
    app = await createApp();
  } catch (error) {
    restoreEnv(envSnapshots);
    throw error;
  }

  try {
    const fastify: unknown = app.getHttpAdapter().getInstance();
    if (!isFastifyInjector(fastify)) {
      throw new Error('Fastify 实例不支持 inject，无法创建测试应用');
    }

    return {
      app,
      inject: (injectOptions) => fastify.inject(injectOptions),
      close: async () => {
        try {
          await app.close();
        } finally {
          restoreEnv(envSnapshots);
        }
      },
    };
  } catch (error) {
    await app.close().catch(() => undefined);
    restoreEnv(envSnapshots);
    throw error;
  }
}
