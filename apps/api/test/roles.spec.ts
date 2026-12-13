import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { RequirePerm } from '../src/common/decorators/require-perm.decorator';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { hashPassword } from '../src/modules/auth/password';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { RolesModule } from '../src/modules/roles/roles.module';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface InsertRoleInput {
  code: string;
  name: string;
  dataScope: 'self' | 'group' | 'team' | 'related' | 'all';
  isDefault: boolean;
  isImmutable: boolean;
  isActive: boolean;
}

@Controller('probe')
class ProbeController {
  @RequirePerm('workbench.view')
  @Get('effect')
  async effect(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

@Module({
  imports: [DbModule, RbacModule, AuthModule, AuditModule, RolesModule],
  controllers: [ProbeController],
  providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
})
class RolesTestModule {}

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET'] as const;
type EnvKey = (typeof ENV_KEYS)[number];
const savedEnv: Partial<Record<EnvKey, string | undefined>> = {};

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
let passwordHash = '';
let bossRoleId!: number;
let bossUserId!: number;
let engineerRoleId!: number;
const permissionIds: Record<string, number> = {};

function getFastify(): FastifyInstance {
  return app.getHttpAdapter().getInstance();
}

async function insertPermission(code: string): Promise<number> {
  await db.pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );

  const result = await db.pool.query<IdRow>(
    'SELECT id FROM permission WHERE code = $1',
    [code],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error(`测试权限插入失败: ${code}`);
  }
  return row.id;
}

async function insertRole(input: InsertRoleInput): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $2, '', $3, $4, $5, $6)
     RETURNING id`,
    [
      input.code,
      input.name,
      input.dataScope,
      input.isDefault,
      input.isImmutable,
      input.isActive,
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error(`测试角色插入失败: ${input.code}`);
  }
  return row.id;
}

async function grantRolePermission(
  roleId: number,
  permissionCode: string,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id
       FROM permission
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
  );
}

async function insertUser(username: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, status, token_version)
     VALUES ($1, $2, $3, 'active', 1)
     RETURNING id`,
    [username, username, passwordHash],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error(`测试用户插入失败: ${username}`);
  }
  return row.id;
}

async function grantRoleToUser(
  userId: number,
  roleCode: string,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, false
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
}

async function insertAuditRole(roleId: number): Promise<void> {
  await db.pool.query(
    `INSERT INTO audit_log (actor_id, action, target_type, target_id)
     VALUES ($1, $2, 'role', $3)`,
    [null, 'role.update', String(roleId)],
  );
}

async function selectRole(
  roleId: number,
): Promise<{ id: number; is_active: boolean } | null> {
  const result = await db.pool.query<{ id: number; is_active: boolean }>(
    'SELECT id, is_active FROM role WHERE id = $1',
    [roleId],
  );
  return result.rows[0] ?? null;
}

function cookieForUser(
  userId: number,
  username: string,
  tokenVersion = 1,
): string {
  const fastify = getFastify();
  const token = fastify.jwt.sign({ sub: userId, username, tv: tokenVersion });
  return `rdw_session=${token}`;
}

function bossCookie(): string {
  return cookieForUser(bossUserId, 'boss_user');
}

beforeAll(async () => {
  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  passwordHash = await hashPassword('TestPass123');

  const moduleRef = await Test.createTestingModule({
    imports: [RolesTestModule],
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

  permissionIds.roleManage = await insertPermission('role.manage');
  permissionIds.configAdmin = await insertPermission('config.admin');
  permissionIds.workbenchView = await insertPermission('workbench.view');

  bossRoleId = await insertRole({
    code: 'boss',
    name: 'BOSS',
    dataScope: 'all',
    isDefault: true,
    isImmutable: true,
    isActive: true,
  });

  engineerRoleId = await insertRole({
    code: 'engineer',
    name: '工程师',
    dataScope: 'self',
    isDefault: true,
    isImmutable: false,
    isActive: true,
  });

  await grantRolePermission(bossRoleId, 'role.manage');
  await grantRolePermission(bossRoleId, 'config.admin');
  await grantRolePermission(bossRoleId, 'workbench.view');
  await grantRolePermission(engineerRoleId, 'workbench.view');

  bossUserId = await insertUser('boss_user');
  await grantRoleToUser(bossUserId, 'boss');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  restoreEnv();
}, 120000);

describe('role immutable', () => {
  it('BOSS 角色不可编辑，返回 422 RULE_ROLE_IMMUTABLE', async () => {
    const res = await getFastify().inject({
      method: 'PATCH',
      url: `/api/roles/${bossRoleId}`,
      headers: {
        cookie: bossCookie(),
        'content-type': 'application/json',
      },
      payload: { name: 'BOSS 改' },
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');
  });

  it('BOSS 角色不可恢复默认，返回 422 RULE_ROLE_IMMUTABLE', async () => {
    const res = await getFastify().inject({
      method: 'POST',
      url: `/api/roles/${bossRoleId}/restore-default`,
      headers: {
        cookie: bossCookie(),
        'content-type': 'application/json',
      },
      payload: {},
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');
  });

  it('BOSS 角色不可删除，返回 422 RULE_ROLE_IMMUTABLE', async () => {
    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/roles/${bossRoleId}`,
      headers: { cookie: bossCookie() },
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');
  });

  it('默认角色可编辑并可恢复默认', async () => {
    const patchRes = await getFastify().inject({
      method: 'PATCH',
      url: `/api/roles/${engineerRoleId}`,
      headers: {
        cookie: bossCookie(),
        'content-type': 'application/json',
      },
      payload: { name: '工程师新名称', permissions: [] },
    });
    expect(patchRes.statusCode).toBe(200);

    const emptied = await getFastify().inject({
      method: 'GET',
      url: `/api/roles/${engineerRoleId}`,
      headers: { cookie: bossCookie() },
    });
    expect(emptied.statusCode).toBe(200);
    expect(emptied.json<{ permissions: string[] }>().permissions).toEqual([]);

    const restoreRes = await getFastify().inject({
      method: 'POST',
      url: `/api/roles/${engineerRoleId}/restore-default`,
      headers: {
        cookie: bossCookie(),
        'content-type': 'application/json',
      },
      payload: {},
    });
    expect(restoreRes.statusCode).toBe(200);

    const restored = await getFastify().inject({
      method: 'GET',
      url: `/api/roles/${engineerRoleId}`,
      headers: { cookie: bossCookie() },
    });
    expect(restored.statusCode).toBe(200);
    expect(
      restored.json<{ name: string; permissions: string[] }>(),
    ).toMatchObject({
      name: '工程师新名称',
      permissions: ['workbench.view'],
    });
  });

  it('默认角色不可删除，返回 422 RULE_ROLE_IMMUTABLE', async () => {
    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/roles/${engineerRoleId}`,
      headers: { cookie: bossCookie() },
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');
  });
});

describe('custom role delete', () => {
  it('有在岗用户时删除返回 409 CONFLICT_ROLE_IN_USE', async () => {
    const roleId = await insertRole({
      code: 'custom_in_use',
      name: '有用户角色',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });
    const userId = await insertUser('custom_in_use_user');
    await grantRoleToUser(userId, 'custom_in_use');

    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/roles/${roleId}`,
      headers: { cookie: bossCookie() },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_ROLE_IN_USE');
  });

  it('有历史数据时删除改为停用，角色仍存在且 is_active=false', async () => {
    const roleId = await insertRole({
      code: 'custom_history',
      name: '有历史角色',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });
    await insertAuditRole(roleId);

    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/roles/${roleId}`,
      headers: { cookie: bossCookie() },
    });

    expect(res.statusCode).toBe(204);

    const role = await selectRole(roleId);
    expect(role).not.toBeNull();
    expect(role?.is_active).toBe(false);
  });

  it('无用户无历史数据时删除成功，角色不存在', async () => {
    const roleId = await insertRole({
      code: 'custom_clean',
      name: '可删除角色',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });

    const res = await getFastify().inject({
      method: 'DELETE',
      url: `/api/roles/${roleId}`,
      headers: { cookie: bossCookie() },
    });

    expect(res.statusCode).toBe(204);
    expect(await selectRole(roleId)).toBeNull();
  });
});

describe('role change effect', () => {
  it('修改角色权限后，相关用户有效权限在下一请求生效', async () => {
    const roleId = await insertRole({
      code: 'perm_effect_role',
      name: '权限生效角色',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });
    const userId = await insertUser('perm_effect_user');
    await grantRoleToUser(userId, 'perm_effect_role');

    const cookie = cookieForUser(userId, 'perm_effect_user');

    const first = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/effect',
      headers: { cookie },
    });
    expect(first.statusCode).toBe(403);

    const patchRes = await getFastify().inject({
      method: 'PATCH',
      url: `/api/roles/${roleId}`,
      headers: {
        cookie: bossCookie(),
        'content-type': 'application/json',
      },
      payload: { permissions: ['workbench.view'] },
    });
    expect(patchRes.statusCode).toBe(200);

    const second = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/effect',
      headers: { cookie },
    });
    expect(second.statusCode).toBe(200);
  });

  it('尝试移除最后一个 BOSS 的 role.manage 返回 422 RULE_LAST_BOSS', async () => {
    const targetRoleId = await insertRole({
      code: 'rule_last_boss_target',
      name: '最后 BOSS 保护目标',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });

    const manageRoleId = await insertRole({
      code: 'guardian_role_manage',
      name: '仍有角色管理权的操作者',
      dataScope: 'self',
      isDefault: false,
      isImmutable: false,
      isActive: true,
    });
    await grantRolePermission(manageRoleId, 'role.manage');
    const guardianUserId = await insertUser('guardian_user');
    await grantRoleToUser(guardianUserId, 'guardian_role_manage');

    await db.pool.query(
      `DELETE FROM role_permission
        WHERE role_id = $1
          AND permission_id = $2`,
      [bossRoleId, permissionIds.roleManage],
    );

    try {
      const res = await getFastify().inject({
        method: 'PATCH',
        url: `/api/roles/${targetRoleId}`,
        headers: {
          cookie: cookieForUser(guardianUserId, 'guardian_user'),
          'content-type': 'application/json',
        },
        payload: { permissions: ['workbench.view'] },
      });

      expect(res.statusCode).toBe(422);
      expect(res.json<{ code: string }>().code).toBe('RULE_LAST_BOSS');
    } finally {
      await grantRolePermission(bossRoleId, 'role.manage');
    }
  });
});
