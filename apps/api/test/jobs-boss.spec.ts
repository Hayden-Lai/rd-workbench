import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type PgBoss from 'pg-boss';

import {
  JOB_NAMES,
  JobRegistry,
  registerSchedules,
  type JobDefinition,
} from '../src/jobs/registry';
import { PGBOSS_INSTANCE } from '../src/jobs/boss.module';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

let db!: TestDatabase;
let app: TestApp | undefined;
const originalJobsEnabled = process.env.JOBS_ENABLED;

function getBoss(): PgBoss {
  const boss = app?.app.get<PgBoss | null>(PGBOSS_INSTANCE);
  if (!boss) {
    throw new Error('pg-boss 未启用');
  }
  return boss;
}

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 10000,
): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (predicate()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('等待条件超时');
}

beforeAll(async () => {
  db = await createTestDatabase();
}, 120000);

afterEach(async () => {
  await app?.close();
  app = undefined;
  if (originalJobsEnabled === undefined) {
    delete process.env.JOBS_ENABLED;
  } else {
    process.env.JOBS_ENABLED = originalJobsEnabled;
  }
});

afterAll(async () => {
  await db?.drop();
}, 120000);

describe('boss start', () => {
  it('JOBS_ENABLED=true 时注入 pg-boss 实例并使用 pgboss schema', async () => {
    process.env.JOBS_ENABLED = 'true';
    app = await createTestApp({ databaseUrl: db.url });
    const boss = app.app.get<PgBoss | null>(PGBOSS_INSTANCE);
    expect(boss).not.toBeNull();
    // pg-boss 的 started 是私有字段；能查询调度即证明 start() 已完成。
    const schedules = await boss?.getSchedules();
    expect(Array.isArray(schedules)).toBe(true);

    const schema = await db.pool.query<{ schema_name: string }>(
      `SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'pgboss'`,
    );
    expect(schema.rows).toHaveLength(1);
  });

  it('JOBS_ENABLED=false 时注入 null，应用正常启动', async () => {
    process.env.JOBS_ENABLED = 'false';
    app = await createTestApp({ databaseUrl: db.url });
    expect(app.app.get(PGBOSS_INSTANCE)).toBeNull();
  });
});

describe('jobs idempotent', () => {
  it('固定 now 的 handler 重复执行不重复产生副作用', async () => {
    process.env.JOBS_ENABLED = 'true';
    app = await createTestApp({ databaseUrl: db.url });
    const boss = getBoss();

    const registry = new JobRegistry();
    const seen = new Set<string>();
    let count = 0;
    const fixedNow = new Date('2026-12-13T01:00:00Z');
    const def: JobDefinition = {
      name: 'test.idempotent',
      cron: '0 9 * * *',
      handler: async (now) => {
        const key = now.toISOString();
        if (!seen.has(key)) {
          seen.add(key);
          count += 1;
        }
      },
    };
    registry.register(def);

    await registerSchedules(boss, registry, fixedNow);
    await def.handler(fixedNow);
    await def.handler(fixedNow);
    expect(count).toBe(1);

    await boss.send(def.name, {});
    await waitFor(() => count === 1);
    await boss.send(def.name, {});
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(count).toBe(1);
  });
});

describe('schedule registration', () => {
  it('重复注册不产生重复调度，时区为 Asia/Shanghai', async () => {
    process.env.JOBS_ENABLED = 'true';
    app = await createTestApp({ databaseUrl: db.url });
    const boss = getBoss();

    const registry = new JobRegistry();
    registry.register({
      name: 'test.schedule',
      cron: '0 9 * * *',
      handler: async () => undefined,
      options: { singleton: true, retryLimit: 1 },
    });

    await registerSchedules(boss, registry);
    await registerSchedules(boss, registry);

    const schedules = await boss.getSchedules();
    const mine = schedules.filter((item) => item.name === 'test.schedule');
    expect(mine).toHaveLength(1);
    expect(mine[0]?.timezone).toBe('Asia/Shanghai');
    expect(registry.get('test.schedule')?.cron).toBe('0 9 * * *');
    expect(typeof registry.get('test.schedule')?.handler).toBe('function');
    expect(JOB_NAMES.planAutoLock).toBe('plan.autoLock');
  });
});
