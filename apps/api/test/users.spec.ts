import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import { APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { hashPassword, verifyPassword } from '../src/modules/auth/password';
import { NotificationsModule } from '../src/modules/notifications/notifications.module';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { UsersModule } from '../src/modules/users/users.module';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET'] as const;
const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};

for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

function restoreEnv(): void {
  for (const key of ENV_KEYS) {
    const saved = savedEnv[key];
    if (saved === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved;
    }
  }
}

let db!: TestDatabase;
let app!: NestFastifyApplication;
let bossUserId!: number;
let engineerUserId!: number;
let adminUserId!: number;
let bossRoleId!: number;
let engineerRoleId!: number;
let adminRoleId!: number;
let teamId!: number;
let engineerPasswordHash = '';

function getFastify(): FastifyInstance {
  return app.getHttpAdapter().getInstance();
}

function cookieFor(userId: number, username: string, tokenVersion = 0): string {
  const token = getFastify().jwt.sign({ sub: userId, username, tv: tokenVersion });
  return `rdw_session=${token}`;
}

async function insertPermission(code: string): Promise<void> {
  await db.pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function insertRole(
  code: string,
  name: string,
  dataScope: 'self' | 'all',
  immutable = false,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $2, '', $3, $4, $5, true)
     RETURNING id`,
    [code, name, dataScope, !immutable, immutable],
  );
  return result.rows[0]!.id;
}

async function grantPermission(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(
  username: string,
  displayName: string,
  roleId: number,
  passwordHash: string,
  tokenVersion = 0,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $2, $3, 'active', $4, $5)
     RETURNING id`,
    [username, displayName, passwordHash, roleId, tokenVersion],
  );
  const userId = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [userId, roleId],
  );
  return userId;
}

async function insertKpiRole(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO kpi_role
       (code, floor_a, cap_a, floor_b, cap_b, floor_c, cap_c, floor_d, cap_d, redeemable_total)
     VALUES ($1, 30, 60, 5, 15, 4, 10, 3, 3, 85)
     ON CONFLICT (code) DO NOTHING`,
    [code],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  const moduleRef = await Test.createTestingModule({
    imports: [
      DbModule,
      RbacModule,
      AuthModule,
      AuditModule,
      NotificationsModule,
      UsersModule,
    ],
    providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
  })
    .overrideProvider(DB_POOL)
    .useValue(db.pool)
    .compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'test-request-id' }),
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();

  await insertPermission('user.manage');
  await insertPermission('workbench.view');

  bossRoleId = await insertRole('boss', 'BOSS', 'all', true);
  engineerRoleId = await insertRole('engineer', '工程师', 'self');
  adminRoleId = await insertRole('user_admin', '用户管理员', 'all');

  await grantPermission(bossRoleId, 'user.manage');
  await grantPermission(bossRoleId, 'workbench.view');
  await grantPermission(engineerRoleId, 'workbench.view');
  await grantPermission(adminRoleId, 'user.manage');

  const bossHash = await hashPassword('BossPass123');
  engineerPasswordHash = await hashPassword('Engineer123');
  bossUserId = await insertUser('boss_user', '老板', bossRoleId, bossHash);
  engineerUserId = await insertUser('engineer_user', '工程师甲', engineerRoleId, engineerPasswordHash);
  adminUserId = await insertUser('admin_user', '用户管理员', adminRoleId, bossHash);

  await insertKpiRole('junior');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('team', '研发团队', NULL) RETURNING id`,
  );
  teamId = team.rows[0]!.id;
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  restoreEnv();
}, 120000);

describe('users permission', () => {
  it('非 BOSS 调用用户管理接口返回 403，BOSS 可调用', async () => {
    const listForbidden = await getFastify().inject({
      method: 'GET',
      url: '/api/users',
      headers: { cookie: cookieFor(engineerUserId, 'engineer_user') },
    });
    expect(listForbidden.statusCode).toBe(403);
    expect(listForbidden.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');

    const createForbidden = await getFastify().inject({
      method: 'POST',
      url: '/api/users',
      headers: {
        cookie: cookieFor(engineerUserId, 'engineer_user'),
        'content-type': 'application/json',
      },
      payload: {
        username: 'forbidden_user',
        display_name: '不该创建',
        password: 'Whatever123',
        primary_role_id: engineerRoleId,
      },
    });
    expect(createForbidden.statusCode).toBe(403);

    const list = await getFastify().inject({
      method: 'GET',
      url: '/api/users',
      headers: { cookie: cookieFor(bossUserId, 'boss_user') },
    });
    expect(list.statusCode).toBe(200);
    const body = list.json<{ items: Array<{ username: string }>; total: number }>();
    expect(body.items.length).toBeGreaterThanOrEqual(3);
    expect(body.total).toBeGreaterThanOrEqual(3);

    const created = await getFastify().inject({
      method: 'POST',
      url: '/api/users',
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: {
        username: 'new_engineer',
        display_name: '新工程师',
        email: 'new@example.com',
        password: 'NewPass123',
        primary_role_id: engineerRoleId,
        additional_role_ids: [adminRoleId],
      },
    });
    expect(created.statusCode).toBe(201);
    const createdBody = created.json<{
      username: string;
      mustChangePassword: boolean;
      roles: Array<{ code: string; isPrimary: boolean }>;
    }>();
    expect(createdBody.username).toBe('new_engineer');
    expect(createdBody.mustChangePassword).toBe(true);
    expect(createdBody.roles.map((role) => role.code).sort()).toEqual([
      'engineer',
      'user_admin',
    ]);

    const audit = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM audit_log
        WHERE action = 'user.create' AND target_type = 'app_user'`,
    );
    expect(audit.rows[0]?.count).toBeGreaterThanOrEqual(1);
  });
});

describe('last boss', () => {
  it('不能停用自己，也不能停用最后一个 BOSS', async () => {
    const selfDisable = await getFastify().inject({
      method: 'POST',
      url: `/api/users/${bossUserId}/disable`,
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: { reason: '测试停用自己' },
    });
    expect(selfDisable.statusCode).toBe(422);
    expect(selfDisable.json<{ code: string }>().code).toBe('RULE_LAST_BOSS');

    const secondBoss = await getFastify().inject({
      method: 'POST',
      url: '/api/users',
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: {
        username: 'boss_second',
        display_name: '第二老板',
        password: 'SecondPass123',
        primary_role_id: bossRoleId,
      },
    });
    expect(secondBoss.statusCode).toBe(201);
    const secondBossId = secondBoss.json<{ id: number }>().id;

    const disableSecond = await getFastify().inject({
      method: 'POST',
      url: `/api/users/${secondBossId}/disable`,
      headers: {
        cookie: cookieFor(adminUserId, 'admin_user'),
        'content-type': 'application/json',
      },
      payload: { reason: '组织结构调整' },
    });
    expect(disableSecond.statusCode).toBe(200);
    expect(disableSecond.json<{ status: string }>().status).toBe('disabled');

    const disableLast = await getFastify().inject({
      method: 'POST',
      url: `/api/users/${bossUserId}/disable`,
      headers: {
        cookie: cookieFor(adminUserId, 'admin_user'),
        'content-type': 'application/json',
      },
      payload: { reason: '尝试停用最后一个老板' },
    });
    expect(disableLast.statusCode).toBe(422);
    expect(disableLast.json<{ code: string }>().code).toBe('RULE_LAST_BOSS');

    const stillActive = await db.pool.query<{ status: string }>(
      'SELECT status FROM app_user WHERE id = $1',
      [bossUserId],
    );
    expect(stillActive.rows[0]?.status).toBe('active');
  });
});

describe('no delete', () => {
  it('用户只能停用，DELETE 请求不提供路由', async () => {
    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/users/${engineerUserId}`,
      headers: { cookie: cookieFor(bossUserId, 'boss_user') },
    });
    expect([404, 405]).toContain(res.statusCode);
  });
});

describe('reset password', () => {
  it('重置密码返回一次性临时密码，强制改密且旧密码失效', async () => {
    const res = await getFastify().inject({
      method: 'POST',
      url: `/api/users/${engineerUserId}/reset-password`,
      headers: { cookie: cookieFor(bossUserId, 'boss_user') },
    });
    expect(res.statusCode).toBe(200);
    const temp = res.json<{ temporary_password: string }>().temporary_password;
    expect(temp).toHaveLength(14);
    expect(temp).toMatch(/[A-Z]/);
    expect(temp).toMatch(/[a-z]/);
    expect(temp).toMatch(/\d/);

    const row = await db.pool.query<{
      password_hash: string;
      must_change_password: boolean;
      token_version: number;
    }>(
      'SELECT password_hash, must_change_password, token_version FROM app_user WHERE id = $1',
      [engineerUserId],
    );
    const user = row.rows[0]!;
    expect(user.must_change_password).toBe(true);
    expect(user.token_version).toBe(1);
    expect(await verifyPassword(user.password_hash, 'Engineer123')).toBe(false);
    expect(await verifyPassword(user.password_hash, temp)).toBe(true);

    // 旧 cookie（tv=0）已失效
    const withOldCookie = await getFastify().inject({
      method: 'GET',
      url: '/api/notifications',
      headers: { cookie: cookieFor(engineerUserId, 'engineer_user', 0) },
    });
    expect(withOldCookie.statusCode).toBe(401);
  });
});

describe('org minimal', () => {
  it('创建团队/组，列出组织并把用户归入组', async () => {
    const team = await getFastify().inject({
      method: 'POST',
      url: '/api/org-units',
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: { type: 'team', name: '产品研发团队' },
    });
    expect(team.statusCode).toBe(201);
    const teamBody = team.json<{ id: number; type: string }>();
    expect(teamBody.type).toBe('team');

    const group = await getFastify().inject({
      method: 'POST',
      url: '/api/org-units',
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: { type: 'group', name: '前端组', parent_id: teamBody.id },
    });
    expect(group.statusCode).toBe(201);
    const groupBody = group.json<{ id: number; type: string }>();
    expect(groupBody.type).toBe('group');

    const list = await getFastify().inject({
      method: 'GET',
      url: '/api/org-units',
      headers: { cookie: cookieFor(bossUserId, 'boss_user') },
    });
    expect(list.statusCode).toBe(200);
    const items = list.json<{ items: Array<{ id: number }> }>().items;
    expect(items.map((item) => item.id)).toEqual(
      expect.arrayContaining([teamId, teamBody.id, groupBody.id]),
    );

    const assign = await getFastify().inject({
      method: 'POST',
      url: `/api/org-units/${groupBody.id}/assign-user`,
      headers: {
        cookie: cookieFor(bossUserId, 'boss_user'),
        'content-type': 'application/json',
      },
      payload: { user_id: engineerUserId },
    });
    expect(assign.statusCode).toBe(204);

    const user = await db.pool.query<{ org_unit_id: number }>(
      'SELECT org_unit_id FROM app_user WHERE id = $1',
      [engineerUserId],
    );
    expect(user.rows[0]?.org_unit_id).toBe(groupBody.id);
  });
});
