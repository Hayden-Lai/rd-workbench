import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from './helpers/test-db';
import { DbService } from '../src/db/db.service';
import { AppError } from '../src/common/errors/app-error';
import { Clock } from '../src/common/clock/clock';
import { AuthRepository } from '../src/modules/auth/auth.repository';
import { AuthService } from '../src/modules/auth/auth.service';
import { hashPassword, verifyPassword } from '../src/modules/auth/password';

let testDb!: Awaited<ReturnType<typeof createTestDatabase>>;
let dbService!: DbService;
let authService!: AuthService;
let currentNow!: Date;

async function insertUser(options: {
  username: string;
  password: string;
  status?: string;
  tokenVersion?: number;
  failedLoginCount?: number;
  mustChangePassword?: boolean;
}): Promise<{ id: number; username: string }> {
  const hash = await hashPassword(options.password);
  const result = await testDb.pool.query<{ id: number }>(
    `INSERT INTO app_user (
       username,
       display_name,
       password_hash,
       status,
       token_version,
       failed_login_count,
       must_change_password
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      options.username,
      options.username,
      hash,
      options.status ?? 'active',
      options.tokenVersion ?? 1,
      options.failedLoginCount ?? 0,
      options.mustChangePassword ?? false,
    ],
  );

  const id = result.rows[0]?.id;
  if (typeof id !== 'number') {
    throw new Error('插入测试用户失败');
  }

  return { id, username: options.username };
}

function advanceMinutes(minutes: number): void {
  currentNow = new Date(currentNow.getTime() + minutes * 60 * 1000);
}

beforeAll(async () => {
  testDb = await createTestDatabase();
  dbService = new DbService(testDb.pool);
  authService = new AuthService(
    new AuthRepository(dbService),
    new Clock(() => currentNow),
  );
});

beforeEach(() => {
  currentNow = new Date('2026-12-11T00:00:00.000Z');
});

afterAll(async () => {
  await testDb.drop();
});

describe('lockout', () => {
  it('连续 5 次错误密码，第 5 次抛 AUTH_LOCKED', async () => {
    const user = await insertUser({ username: 'lockout_1', password: 'Correct123' });

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expect(authService.login(user.username, 'Wrong123', false)).rejects.toMatchObject({
        name: 'AppError',
        code: 'AUTH_INVALID_CREDENTIALS',
        message: '账号或密码错误',
      });
    }

    await expect(authService.login(user.username, 'Wrong123', false)).rejects.toMatchObject({
      name: 'AppError',
      code: 'AUTH_LOCKED',
      message: '账号已锁定，请 15 分钟后重试',
    });
  });

  it('第 6 次即使密码正确也抛 AUTH_LOCKED，16 分钟后可登录', async () => {
    const user = await insertUser({ username: 'lockout_2', password: 'Correct123' });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await authService.login(user.username, 'Wrong123', false).catch(() => undefined);
    }

    await expect(authService.login(user.username, 'Correct123', false)).rejects.toMatchObject({
      name: 'AppError',
      code: 'AUTH_LOCKED',
    });

    advanceMinutes(16);

    await expect(authService.login(user.username, 'Correct123', false)).resolves.toMatchObject({
      user: { username: 'lockout_2' },
      payload: { sub: user.id, username: 'lockout_2', tv: 1 },
      expiresInSeconds: 8 * 60 * 60,
    });
  });

  it('不存在用户与错误密码的 message 相同', async () => {
    await insertUser({ username: 'lockout_3', password: 'Correct123' });

    const missing = await authService.login('missing_user', 'Whatever1', false).catch((e) => e);
    const wrong = await authService.login('lockout_3', 'Wrong123', false).catch((e) => e);

    expect(missing).toBeInstanceOf(AppError);
    expect(wrong).toBeInstanceOf(AppError);
    expect(missing.message).toBe('账号或密码错误');
    expect(wrong.message).toBe('账号或密码错误');
  });
});

describe('token version', () => {
  it('changePassword 后旧 token payload 失效', async () => {
    const user = await insertUser({ username: 'tv_change', password: 'OldPass123' });
    const loginResult = await authService.login(user.username, 'OldPass123', false);
    const oldPayload = loginResult.payload;

    expect(oldPayload.tv).toBe(1);

    await authService.changePassword(user.id, 'OldPass123', 'NewPass123');

    await expect(authService.verifyPayload(oldPayload)).rejects.toMatchObject({
      code: 'AUTH_UNAUTHENTICATED',
    });
  });

  it('bumpTokenVersion 后旧 token payload 失效', async () => {
    const user = await insertUser({ username: 'tv_bump', password: 'Pass12345' });
    const loginResult = await authService.login(user.username, 'Pass12345', false);
    const oldPayload = loginResult.payload;

    await authService.bumpTokenVersion(user.id);

    await expect(authService.verifyPayload(oldPayload)).rejects.toMatchObject({
      code: 'AUTH_UNAUTHENTICATED',
    });
  });
});

describe('password policy', () => {
  it('弱密码 1234567 返回 AUTH_PASSWORD_WEAK', async () => {
    const user = await insertUser({ username: 'policy_weak_1', password: 'OldPass123' });

    await expect(authService.changePassword(user.id, 'OldPass123', '1234567')).rejects.toMatchObject({
      code: 'AUTH_PASSWORD_WEAK',
    });
  });

  it('弱密码 abcdefgh 返回 AUTH_PASSWORD_WEAK', async () => {
    const user = await insertUser({ username: 'policy_weak_2', password: 'OldPass123' });

    await expect(authService.changePassword(user.id, 'OldPass123', 'abcdefgh')).rejects.toMatchObject({
      code: 'AUTH_PASSWORD_WEAK',
    });
  });

  it('弱密码 12345678 返回 AUTH_PASSWORD_WEAK', async () => {
    const user = await insertUser({ username: 'policy_weak_3', password: 'OldPass123' });

    await expect(authService.changePassword(user.id, 'OldPass123', '12345678')).rejects.toMatchObject({
      code: 'AUTH_PASSWORD_WEAK',
    });
  });

  it('密码 abc12345 通过强度校验并成功修改', async () => {
    const user = await insertUser({ username: 'policy_ok', password: 'OldPass123' });

    await expect(authService.changePassword(user.id, 'OldPass123', 'abc12345')).resolves.toBeUndefined();

    await expect(authService.login(user.username, 'abc12345', false)).resolves.toMatchObject({
      user: { username: 'policy_ok' },
    });
  });
});

describe('password hash', () => {
  it('hashPassword 结果以 $argon2id$ 开头', async () => {
    const hash = await hashPassword('Pass12345');
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('verifyPassword 正确/错误', async () => {
    const hash = await hashPassword('Pass12345');

    await expect(verifyPassword(hash, 'Pass12345')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'Wrong12345')).resolves.toBe(false);
  });
});
