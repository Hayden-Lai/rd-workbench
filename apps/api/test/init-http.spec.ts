import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { clock } from '../src/common/clock/clock';
import { DbService } from '../src/db/db.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { InitRepository } from '../src/modules/init/init.repository';
import { InitService } from '../src/modules/init/init.service';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase } from './helpers/test-db';

let db!: Awaited<ReturnType<typeof createTestDatabase>>;
let app!: TestApp;
let dbService!: DbService;
let initService!: InitService;

async function loginAs(username: string, password: string): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    headers: {
      'content-type': 'application/json',
      'x-requested-with': 'rdw',
    },
    payload: { username, password },
  });
  expect(response.statusCode).toBe(200);

  const rawCookies = response.headers['set-cookie'];
  const first = Array.isArray(rawCookies) ? rawCookies[0] : rawCookies;
  if (!first) {
    throw new Error('登录响应缺少会话 Cookie');
  }

  const cookiePair = first.split(';', 1)[0];
  if (!cookiePair) {
    throw new Error('登录响应 Cookie 为空');
  }

  return cookiePair;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url, initialized: false });

  dbService = new DbService(db.pool);
  const initRepository = new InitRepository(dbService);
  const auditService = new AuditService(dbService);
  initService = new InitService(dbService, initRepository, auditService, clock);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

beforeEach(async () => {
  process.env.NODE_ENV = 'test';
  await db.pool.query(`
    TRUNCATE TABLE
      system_setting,
      user_role,
      app_user,
      audit_log,
      role_permission,
      role,
      permission,
      work_type,
      rule_param,
      dod_template,
      notification_template
    RESTART IDENTITY CASCADE
  `);
});

describe('init http hardening', () => {
  it('未初始化时 POST /api/init/create-boss 返回 404', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/init/create-boss',
      headers: { 'x-requested-with': 'rdw' },
      payload: { username: 'boss1', password: 'Demo@123', displayName: '总负责人' },
    });

    expect(response.statusCode).toBe(404);
  });

  it('未初始化时 POST /api/init/seed 返回 401', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/init/seed',
      headers: { 'x-requested-with': 'rdw' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json<{ code: string }>()).toMatchObject({
      code: 'AUTH_UNAUTHENTICATED',
    });
  });

  it('初始化后无 config.admin 用户 403，BOSS 200', async () => {
    await initService.seedInit();
    await initService.seedDemo();

    const engineerCookie = await loginAs('demo_engineer', 'Demo@123');

    const denied = await app.inject({
      method: 'POST',
      url: '/api/init/seed',
      headers: {
        'x-requested-with': 'rdw',
        cookie: engineerCookie,
      },
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json<{ code: string }>()).toMatchObject({
      code: 'PERM_FORBIDDEN',
    });

    const bossCookie = await loginAs('demo_boss', 'Demo@123');

    const allowed = await app.inject({
      method: 'POST',
      url: '/api/init/seed',
      headers: {
        'x-requested-with': 'rdw',
        cookie: bossCookie,
      },
    });
    expect(allowed.statusCode).toBe(204);
  });

  it('status 始终公开，且只包含允许字段', async () => {
    const uninitialized = await app.inject({
      method: 'GET',
      url: '/api/init/status',
    });

    expect(uninitialized.statusCode).toBe(200);
    const uninitializedBody = uninitialized.json<{
      initialized: boolean;
      hint?: string;
      baseline?: { version: string; appliedAt: string };
    }>();
    expect(uninitializedBody.initialized).toBe(false);
    expect(uninitializedBody.hint).toContain('scripts/seed-init.ts');
    expect(Object.keys(uninitializedBody).sort()).toEqual(['hint', 'initialized']);

    await initService.seedInit();

    const initialized = await app.inject({
      method: 'GET',
      url: '/api/init/status',
    });

    expect(initialized.statusCode).toBe(200);
    const initializedBody = initialized.json<{
      initialized: boolean;
      hint?: string;
      baseline?: { version: string; appliedAt: string };
    }>();
    expect(initializedBody.initialized).toBe(true);
    expect(initializedBody.hint).toBeUndefined();
    expect(Object.keys(initializedBody).sort()).toEqual(['baseline', 'initialized']);
  });
});
