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

async function captureCounts(): Promise<Record<string, number>> {
  const queries: Record<string, string> = {
    initCompleted: `SELECT COUNT(*)::int AS count FROM system_setting WHERE key = 'init.completed'`,
    roles: `SELECT COUNT(*)::int AS count FROM role`,
    permissions: `SELECT COUNT(*)::int AS count FROM permission`,
    workTypes: `SELECT COUNT(*)::int AS count FROM work_type`,
    params: `SELECT COUNT(*)::int AS count FROM rule_param`,
    dodTemplates: `SELECT COUNT(*)::int AS count FROM dod_template`,
    notificationTemplates: `SELECT COUNT(*)::int AS count FROM notification_template`,
  };

  const result: Record<string, number> = {};
  for (const [name, sql] of Object.entries(queries)) {
    const row = await db.pool.query<{ count: number }>(sql);
    result[name] = row.rows[0]?.count ?? 0;
  }
  return result;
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

describe('init idempotent', () => {
  it('seedInit 重复执行不产生重复行', async () => {
    await initService.seedInit();
    const first = await captureCounts();

    await initService.seedInit();
    const second = await captureCounts();

    expect(first.initCompleted).toBe(1);
    expect(second).toEqual(first);
    expect(second.roles).toBeGreaterThan(0);
    expect(second.permissions).toBeGreaterThan(0);
    expect(second.workTypes).toBeGreaterThan(0);
    expect(second.params).toBeGreaterThan(0);
    expect(second.dodTemplates).toBeGreaterThan(0);
    expect(second.notificationTemplates).toBeGreaterThan(0);
  });
});

describe('create boss', () => {
  it('createBoss 创建首个 BOSS，密码首次登录强制修改；已有 BOSS 时拒绝重复创建', async () => {
    await expect(
      initService.createBoss('boss1', 'Demo@123', '总负责人'),
    ).rejects.toMatchObject({ code: 'RULE_INIT_REQUIRED' });

    await initService.seedInit();

    const created = await initService.createBoss('boss1', 'Demo@123', '总负责人');
    expect(created).toMatchObject({
      username: 'boss1',
      displayName: '总负责人',
      mustChangePassword: true,
    });

    const userRows = await db.pool.query<{
      id: number;
      username: string;
      display_name: string;
      password_hash: string;
      status: string;
      must_change_password: boolean;
    }>(
      `SELECT id, username, display_name, password_hash, status, must_change_password
         FROM app_user
        WHERE username = $1`,
      ['boss1'],
    );
    const user = userRows.rows[0];
    expect(user).toBeDefined();
    expect(user?.password_hash.startsWith('$argon2id$')).toBe(true);
    expect(user?.status).toBe('active');
    expect(user?.must_change_password).toBe(true);

    const roleRows = await db.pool.query<{ code: string }>(
      `SELECT r.code
         FROM user_role ur
         JOIN role r ON r.id = ur.role_id
        WHERE ur.user_id = $1
          AND ur.is_primary = true`,
      [created.id],
    );
    expect(roleRows.rows[0]?.code).toBe('boss');

    await expect(
      initService.createBoss('boss2', 'Demo@123', '另一位老板'),
    ).rejects.toMatchObject({ code: 'RULE_LAST_BOSS' });
  });
});

describe('demo guard', () => {
  it('seedDemo 在 production 拒绝，开发环境成功且演示姓名为虚拟姓名', async () => {
    await initService.seedInit();

    process.env.NODE_ENV = 'production';
    await expect(initService.seedDemo()).rejects.toMatchObject({
      code: 'RULE_INIT_REQUIRED',
    });

    process.env.NODE_ENV = 'development';
    await initService.seedDemo();

    const userRows = await db.pool.query<{ username: string; display_name: string }>(
      `SELECT username, display_name FROM app_user ORDER BY username`,
    );

    const displayNames = userRows.rows.map((row) => row.display_name);
    expect(displayNames).toEqual(
      expect.arrayContaining(['张三', '李四', '王五', '赵六', '钱七']),
    );

    const demoFlag = await db.pool.query<{ value: unknown }>(
      `SELECT value FROM system_setting WHERE key = 'demo.seeded'`,
    );
    expect(demoFlag.rows[0]?.value).toBe(true);
  });
});

describe('init gate', () => {
  it('未初始化时 status 返回 false，业务接口返回 RULE_INIT_REQUIRED', async () => {
    const status = await app.inject({
      method: 'GET',
      url: '/api/init/status',
    });
    expect(status.statusCode).toBe(200);
    expect(status.json()).toMatchObject({
      initialized: false,
      hint: expect.stringContaining('scripts/seed-init.ts'),
    });

    const business = await app.inject({
      method: 'GET',
      url: '/api/users',
    });
    expect(business.statusCode).toBe(422);
    expect(business.json<{ code: string; message: string }>()).toMatchObject({
      code: 'RULE_INIT_REQUIRED',
      message: '系统尚未初始化',
    });

    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: {
        'x-requested-with': 'rdw',
        'content-type': 'application/json',
      },
      payload: { username: 'nobody', password: 'Whatever1' },
    });
    expect(login.statusCode).toBe(422);
    expect(login.json<{ code: string }>().code).toBe('RULE_INIT_REQUIRED');
  });

  it('已初始化后 init 写接口未认证返回 401', async () => {
    await initService.seedInit();

    const seed = await app.inject({
      method: 'POST',
      url: '/api/init/seed',
      headers: {
        'x-requested-with': 'rdw',
      },
    });

    expect(seed.statusCode).toBe(401);
    expect(seed.json<{ code: string; message: string }>()).toMatchObject({
      code: 'AUTH_UNAUTHENTICATED',
      message: '未登录或会话已失效',
    });
  });
});
