import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashPassword } from '../src/modules/auth/password';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

let db!: TestDatabase;
let app!: TestApp;

const USERNAME = 'alice';
const DISPLAY_NAME = '爱丽丝';
const PASSWORD = 'Password1';
const NEW_PASSWORD = 'abc12345';

let passwordHash = '';

function readSessionCookie(headers: Record<string, string | string[] | undefined>): string {
  const value = headers['set-cookie'];
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first !== 'string') {
    throw new Error('响应缺少 Set-Cookie');
  }
  return first.split(';')[0] ?? '';
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });

  passwordHash = await hashPassword(PASSWORD);
  await db.pool.query(
    'INSERT INTO app_user (username, display_name, password_hash) VALUES ($1, $2, $3)',
    [USERNAME, DISPLAY_NAME, passwordHash],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('login ok', () => {
  it('登录密码使用 argon2id 哈希', () => {
    expect(passwordHash.startsWith('$argon2id$')).toBe(true);
  });

  it('登录成功返回当前用户并写入安全 Cookie，随后可访问 me', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: {
        'x-requested-with': 'rdw',
        'content-type': 'application/json',
      },
      payload: { username: USERNAME, password: PASSWORD },
    });

    expect(login.statusCode).toBe(200);

    const setCookieValue = login.headers['set-cookie'];
    const rawValue = Array.isArray(setCookieValue) ? setCookieValue[0] : setCookieValue;
    if (typeof rawValue !== 'string') {
      throw new Error('登录成功应写入 Set-Cookie');
    }
    expect(rawValue).toContain('rdw_session=');
    expect(rawValue.toLowerCase()).toContain('httponly');
    expect(rawValue.toLowerCase()).toContain('samesite=lax');

    const body = login.json<{
      user: { id: number; username: string; displayName: string; mustChangePassword: boolean };
    }>();
    expect(body.user).toEqual({
      id: expect.any(Number),
      username: USERNAME,
      displayName: DISPLAY_NAME,
      mustChangePassword: false,
    });

    const me = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: readSessionCookie(login.headers) },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json()).toMatchObject({
      user: {
        id: body.user.id,
        username: USERNAME,
        displayName: DISPLAY_NAME,
        mustChangePassword: false,
      },
      roles: expect.any(Array),
      permissions: expect.any(Array),
      scopes: expect.any(Array),
    });
  });
});

describe('login no enumeration', () => {
  it('不存在用户名与错误密码返回相同状态码与文案', async () => {
    const postLogin = (payload: Record<string, string>): ReturnType<TestApp['inject']> =>
      app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: {
          'x-requested-with': 'rdw',
          'content-type': 'application/json',
        },
        payload,
      });

    const missing = await postLogin({ username: 'nobody', password: 'Whatever1' });
    const wrong = await postLogin({ username: USERNAME, password: 'WrongPass1' });

    expect(missing.statusCode).toBe(401);
    expect(wrong.statusCode).toBe(401);

    const missingBody = missing.json<{ code: string; message: string }>();
    const wrongBody = wrong.json<{ code: string; message: string }>();
    expect(missingBody.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(wrongBody.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(missingBody.message).toBe(wrongBody.message);
  });
});

describe('http token version', () => {
  it('修改密码后旧 Cookie 立即失效', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: {
        'x-requested-with': 'rdw',
        'content-type': 'application/json',
      },
      payload: { username: USERNAME, password: PASSWORD },
    });
    expect(login.statusCode).toBe(200);

    const oldCookie = readSessionCookie(login.headers);

    const change = await app.inject({
      method: 'POST',
      url: '/api/auth/change-password',
      headers: {
        'x-requested-with': 'rdw',
        'content-type': 'application/json',
        cookie: oldCookie,
      },
      payload: { oldPassword: PASSWORD, newPassword: NEW_PASSWORD },
    });
    expect(change.statusCode).toBe(204);

    const me = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: oldCookie },
    });
    expect(me.statusCode).toBe(401);
    expect(me.json<{ code: string }>().code).toBe('AUTH_UNAUTHENTICATED');
  });
});

describe('write request header', () => {
  it('缺少 X-Requested-With 请求头时写操作返回 400', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: {
        'content-type': 'application/json',
      },
      payload: { username: USERNAME, password: PASSWORD },
    });

    expect(login.statusCode).toBe(400);
    const body = login.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('缺少 X-Requested-With 请求头');
  });
});
