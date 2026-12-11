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
import type { QueryResult, QueryResultRow } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import {
  Public,
  RequirePerm,
} from '../src/common/decorators/require-perm.decorator';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { DbModule } from '../src/db/db.module';
import { DbService } from '../src/db/db.service';
import { DB_POOL } from '../src/db/db.tokens';
import { AuthModule } from '../src/modules/auth/auth.module';
import { hashPassword } from '../src/modules/auth/password';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

@Controller('probe')
class ProbeController {
  @Public()
  @Get('public')
  async publicRoute(): Promise<{ ok: boolean }> {
    return { ok: true };
  }

  @Get('default-deny')
  async defaultDeny(): Promise<{ ok: boolean }> {
    return { ok: true };
  }

  @RequirePerm('task.accept')
  @Get('accept')
  async accept(): Promise<{ ok: boolean }> {
    return { ok: true };
  }

  @RequirePerm('task.accept')
  @Get('cache')
  async cache(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

@Module({
  imports: [DbModule, RbacModule, AuthModule],
  controllers: [ProbeController],
  providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
})
class RbacTestModule {}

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
let permittedUser!: { id: number; username: string };
let deniedUser!: { id: number; username: string };
let refreshUser!: { id: number; username: string };

function getFastify(): FastifyInstance {
  return app.getHttpAdapter().getInstance();
}

async function insertPermission(code: string): Promise<void> {
  await db.pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function insertRole(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $2, 'self')
     ON CONFLICT (code) DO NOTHING`,
    [code, code],
  );
}

async function grantRolePermission(
  roleCode: string,
  permissionCode: string,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT r.id, p.id
       FROM role r
       JOIN permission p ON p.code = $2
      WHERE r.code = $1
     ON CONFLICT DO NOTHING`,
    [roleCode, permissionCode],
  );
}

async function insertPermissionOverride(
  userId: number,
  permissionCode: string,
  effect: 'grant' | 'revoke',
): Promise<void> {
  await db.pool.query(
    `INSERT INTO user_permission_override (user_id, permission_id, effect)
     SELECT $1, id, $2
       FROM permission
      WHERE code = $3`,
    [userId, effect, permissionCode],
  );
}

async function insertUser(
  username: string,
): Promise<{ id: number; username: string }> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $2, $3, 1)
     RETURNING id`,
    [username, username, passwordHash],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

async function grantRoleToUser(userId: number, roleCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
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

beforeAll(async () => {
  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  passwordHash = await hashPassword('TestPass123');

  const moduleRef = await Test.createTestingModule({
    imports: [RbacTestModule],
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

  await insertPermission('task.accept');
  await insertRole('task_accept_role');
  await insertRole('task_denied_role');
  await grantRolePermission('task_accept_role', 'task.accept');

  permittedUser = await insertUser('permitted_user');
  deniedUser = await insertUser('denied_user');
  refreshUser = await insertUser('refresh_user');

  await insertPermissionOverride(permittedUser.id, 'task.accept', 'grant');
  await grantRoleToUser(deniedUser.id, 'task_denied_role');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  restoreEnv();
}, 120000);

describe('guard', () => {
  it('未登录访问受保护路由返回 401', async () => {
    const res = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/accept',
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ code: string }>().code).toBe('AUTH_UNAUTHENTICATED');
  });

  it('缺少权限返回 403', async () => {
    const res = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/accept',
      headers: {
        cookie: cookieForUser(deniedUser.id, deniedUser.username),
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('拥有权限返回 200', async () => {
    const res = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/accept',
      headers: {
        cookie: cookieForUser(permittedUser.id, permittedUser.username),
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ ok: boolean }>()).toEqual({ ok: true });
  });
});

describe('perm refresh', () => {
  it('角色变更后下一请求生效', async () => {
    const cookie = cookieForUser(refreshUser.id, refreshUser.username);

    const first = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/accept',
      headers: { cookie },
    });
    expect(first.statusCode).toBe(403);

    await grantRoleToUser(refreshUser.id, 'task_accept_role');

    const second = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/accept',
      headers: { cookie },
    });
    expect(second.statusCode).toBe(200);
  });

  it('同一请求内权限缓存', async () => {
    type QueryMethod = (
      text: string,
      params?: readonly unknown[],
    ) => Promise<QueryResult<QueryResultRow>>;

    const dbService = app.get(DbService);
    const target = dbService as unknown as { query: QueryMethod };
    const originalQuery = target.query.bind(dbService);
    let permissionQueryCount = 0;

    const querySpy = vi
      .spyOn(target, 'query')
      .mockImplementation(async (text: string, params?: readonly unknown[]) => {
        if (text.includes('FROM user_role')) {
          permissionQueryCount += 1;
        }
        return originalQuery(text, params);
      });

    try {
      const res = await getFastify().inject({
        method: 'GET',
        url: '/api/probe/cache',
        headers: {
          cookie: cookieForUser(permittedUser.id, permittedUser.username),
        },
      });

      expect(res.statusCode).toBe(200);
      expect(permissionQueryCount).toBe(1);
    } finally {
      querySpy.mockRestore();
    }
  });
});

describe('default deny', () => {
  it('无 @RequirePerm 且无 @Public 的路由默认拒绝', async () => {
    const res = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/default-deny',
      headers: {
        cookie: cookieForUser(permittedUser.id, permittedUser.username),
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('@Public 路由无需登录', async () => {
    const res = await getFastify().inject({
      method: 'GET',
      url: '/api/probe/public',
    });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ ok: boolean }>()).toEqual({ ok: true });
  });
});
