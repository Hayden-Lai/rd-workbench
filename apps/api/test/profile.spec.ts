import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { hashPassword } from '../src/modules/auth/password';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let userId!: number;

const USERNAME = 'pf_user';
const OTHER = 'pf_other';
const OLD_PASSWORD = 'OldPass123';
const NEW_PASSWORD = 'NewPass456';

async function login(username: string, password: string) {
  return fastify.inject({
    method: 'POST',
    url: '/api/auth/login',
    headers: {
      'content-type': 'application/json',
      'x-requested-with': 'rdw',
    },
    payload: JSON.stringify({ username, password }),
  });
}

function cookieFrom(response: {
  headers: Record<string, unknown>;
}): string {
  const raw = response.headers['set-cookie'];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') {
    throw new Error('登录响应缺少 cookie');
  }
  return value.split(';')[0] ?? '';
}

async function request(
  method: 'GET' | 'PATCH' | 'PUT',
  url: string,
  cookie: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie,
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('profile.view') ON CONFLICT (code) DO NOTHING`,
  );
  const role = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('engineer', '工程师', '', 'self', true, false, true)
     RETURNING id`,
  );
  const roleId = role.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = 'profile.view'`,
    [roleId],
  );

  const passwordHash = await hashPassword(OLD_PASSWORD);
  const insertUser = async (
    username: string,
    email: string,
  ): Promise<number> => {
    const result = await db.pool.query<IdRow>(
      `INSERT INTO app_user
         (username, display_name, password_hash, email, status, primary_role_id, token_version)
       VALUES ($1, $1, $2, $3, 'active', $4, 0)
       RETURNING id`,
      [username, passwordHash, email, roleId],
    );
    const id = result.rows[0]!.id;
    await db.pool.query(
      `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
      [id, roleId],
    );
    return id;
  };

  userId = await insertUser(USERNAME, 'pf_user@example.com');
  await insertUser(OTHER, 'pf_other@example.com');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('profile password', () => {
  it('旧密码错误 422，弱密码 422，成功后旧 cookie 失效', async () => {
    const loginRes = await login(USERNAME, OLD_PASSWORD);
    expect(loginRes.statusCode).toBe(200);
    const cookie = cookieFrom(loginRes);

    const wrong = await request('PUT', '/api/profile/password', cookie, {
      oldPassword: 'WrongPass1',
      newPassword: NEW_PASSWORD,
    });
    expect(wrong.statusCode).toBe(422);
    expect(wrong.json<{ code: string }>().code).toBe('AUTH_INVALID_CREDENTIALS');

    const weak = await request('PUT', '/api/profile/password', cookie, {
      oldPassword: OLD_PASSWORD,
      newPassword: '12345678',
    });
    expect(weak.statusCode).toBe(422);
    expect(weak.json<{ code: string }>().code).toBe('AUTH_PASSWORD_WEAK');

    const changed = await request('PUT', '/api/profile/password', cookie, {
      oldPassword: OLD_PASSWORD,
      newPassword: NEW_PASSWORD,
    });
    expect(changed.statusCode).toBe(204);

    const oldLogin = await login(USERNAME, OLD_PASSWORD);
    expect(oldLogin.statusCode).toBe(401);
    const newLogin = await login(USERNAME, NEW_PASSWORD);
    expect(newLogin.statusCode).toBe(200);

    const stale = await request('GET', '/api/profile', cookie);
    expect(stale.statusCode).toBe(401);

  });
});

describe('profile prefs', () => {
  it('保存并读取通知偏好，校验免打扰时段，响应不含敏感字段', async () => {
    const loginRes = await login(USERNAME, NEW_PASSWORD);
    const cookie = cookieFrom(loginRes);

    const saved = await request('PUT', '/api/profile/notification-prefs', cookie, {
      quietHoursEnabled: true,
      quietStart: '22:00',
      quietEnd: '07:00',
      channels: { inApp: true, wecom: false },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({
      quietHoursEnabled: true,
      quietStart: '22:00',
      quietEnd: '07:00',
      channels: { inApp: true, wecom: false },
    });

    const profile = await request('GET', '/api/profile', cookie);
    expect(profile.statusCode).toBe(200);
    const body = profile.json<{
      id: number;
      notificationPrefs: { quietStart: string };
    }>();
    expect(body.id).toBe(userId);
    expect(body.notificationPrefs.quietStart).toBe('22:00');

    const keys = Object.keys(profile.json());
    expect(keys).not.toContain('passwordHash');
    expect(keys).not.toContain('tokenVersion');
    expect(keys).not.toContain('failedLoginCount');
    expect(keys).not.toContain('lockedUntil');

    const missing = await request(
      'PUT',
      '/api/profile/notification-prefs',
      cookie,
      {
        quietHoursEnabled: true,
        quietStart: null,
        quietEnd: '07:00',
        channels: { inApp: true, wecom: false },
      },
    );
    expect(missing.statusCode).toBe(400);

    const badFormat = await request(
      'PUT',
      '/api/profile/notification-prefs',
      cookie,
      {
        quietHoursEnabled: true,
        quietStart: '25:00',
        quietEnd: '07:00',
        channels: { inApp: true, wecom: false },
      },
    );
    expect(badFormat.statusCode).toBe(400);
  });
});

describe('profile update', () => {
  it('更新显示名；邮箱冲突 409；未登录 401', async () => {
    const loginRes = await login(USERNAME, NEW_PASSWORD);
    const cookie = cookieFrom(loginRes);

    const updated = await request('PATCH', '/api/profile', cookie, {
      displayName: '新的显示名',
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json<{ displayName: string }>().displayName).toBe('新的显示名');

    const conflict = await request('PATCH', '/api/profile', cookie, {
      email: 'pf_other@example.com',
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');

    const anonymous = await fastify.inject({ method: 'GET', url: '/api/profile' });
    expect(anonymous.statusCode).toBe(401);
  });
});
