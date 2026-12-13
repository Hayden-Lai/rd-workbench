import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  inject,
  it,
} from 'vitest';
import { APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { registerTypeParsers } from '../src/db/type-parsers';
import { AuthModule } from '../src/modules/auth/auth.module';
import { ParamsModule } from '../src/modules/params/params.module';
import { hashPassword } from '../src/modules/auth/password';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { runMigrations } from '../scripts/migrate';

const databaseUrl = (() => {
  try {
    return inject('TEST_DATABASE_URL');
  } catch {
    return process.env.TEST_DATABASE_URL;
  }
})();

const hasDb = typeof databaseUrl === 'string' && databaseUrl.length > 0;
const realMigrationsDir = join(process.cwd(), 'migrations');
const SCHEMA_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

function uniqueSchemaName(): string {
  return `params_${randomBytes(8).toString('hex')}`;
}

function assertSafeSchemaName(schema: string): void {
  if (!SCHEMA_NAME_PATTERN.test(schema)) {
    throw new Error(`非法 schema 名：${schema}`);
  }
}

async function createTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query('CREATE SCHEMA ' + schema);
}

async function dropTestSchema(pool: pg.Pool, schema: string): Promise<void> {
  assertSafeSchemaName(schema);
  await pool.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
}

function schemaPool(schema: string): pg.Pool {
  assertSafeSchemaName(schema);
  return new pg.Pool({
    connectionString: databaseUrl,
    options: '-c search_path=' + schema,
  });
}

function toMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(month: string, delta: number): string {
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1 + delta;
  const total = year * 12 + monthIndex;
  const newYear = Math.floor(total / 12);
  const newMonth = (total % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, '0')}`;
}

const envKeys = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'NODE_ENV'] as const;
type EnvKey = (typeof envKeys)[number];
const savedEnv: Partial<Record<EnvKey, string | undefined>> = {};

for (const key of envKeys) {
  savedEnv[key] = process.env[key];
}

function restoreEnv(): void {
  for (const key of envKeys) {
    const saved = savedEnv[key];
    if (saved === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved;
    }
  }
}

describe.skipIf(!hasDb)('params 集成', () => {
  const schema = uniqueSchemaName();
  let adminPool: pg.Pool;
  let pool: pg.Pool;
  let app: NestFastifyApplication;
  let fastify: FastifyInstance;
  let passwordHash: string;
  let adminUser: { id: number; username: string };
  let deniedUser: { id: number; username: string };

  function getFastify(): FastifyInstance {
    return fastify;
  }

  function cookieForUser(
    userId: number,
    username: string,
    tokenVersion = 1,
  ): string {
    const token = getFastify().jwt.sign({
      sub: userId,
      username,
      tv: tokenVersion,
    });
    return 'rdw_session=' + token;
  }

  function adminCookie(): string {
    return cookieForUser(adminUser.id, adminUser.username);
  }

  function deniedCookie(): string {
    return cookieForUser(deniedUser.id, deniedUser.username);
  }

  async function clearParams(): Promise<void> {
    await pool.query('DELETE FROM rule_param');
    await pool.query('DELETE FROM rule_version');
  }

  async function insertParam(
    key: string,
    value: unknown,
    effectiveMonth: string,
  ): Promise<void> {
    await pool.query(
      `INSERT INTO rule_param (key, value, effective_month)
       VALUES ($1, $2::jsonb, $3)`,
      [key, JSON.stringify(value), effectiveMonth],
    );
  }

  beforeAll(async () => {
    registerTypeParsers();

    adminPool = new pg.Pool({ connectionString: databaseUrl });
    await createTestSchema(adminPool, schema);
    pool = schemaPool(schema);
    await runMigrations(pool, realMigrationsDir);

    process.env.DATABASE_URL = databaseUrl;
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    process.env.APP_SECRET = randomBytes(32).toString('hex');
    process.env.NODE_ENV = 'test';

    const moduleRef = await Test.createTestingModule({
      imports: [DbModule, RbacModule, AuthModule, ParamsModule],
      providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
    })
      .overrideProvider(DB_POOL)
      .useValue(pool)
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ genReqId: () => 'test-request-id' }),
    );
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    fastify = app.getHttpAdapter().getInstance();
    passwordHash = await hashPassword('TestPass123');

    await pool.query(
      `INSERT INTO permission (code)
       VALUES ($1)
       ON CONFLICT (code) DO NOTHING`,
      ['config.admin'],
    );

    const adminResult = await pool.query<{ id: number }>(
      `INSERT INTO app_user (username, display_name, password_hash, token_version)
       VALUES ($1, $2, $3, 1)
       RETURNING id`,
      ['params_admin', 'params_admin', passwordHash],
    );
    const adminRow = adminResult.rows[0];
    if (!adminRow) {
      throw new Error('创建 admin 测试用户失败');
    }
    adminUser = { id: adminRow.id, username: 'params_admin' };

    // config.admin 属于硬规则不可个人授予，这里用普通角色承载。
    const adminRole = await pool.query<{ id: number }>(
      `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
       VALUES ('config_admin', '配置管理员', '', 'all', false, false, true)
       RETURNING id`,
    );
    const adminRoleId = adminRole.rows[0]!.id;
    await pool.query(
      `INSERT INTO role_permission (role_id, permission_id)
       SELECT $1, id FROM permission WHERE code = $2
       ON CONFLICT DO NOTHING`,
      [adminRoleId, 'config.admin'],
    );
    await pool.query(
      `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
      [adminUser.id, adminRoleId],
    );

    const deniedResult = await pool.query<{ id: number }>(
      `INSERT INTO app_user (username, display_name, password_hash, token_version)
       VALUES ($1, $2, $3, 1)
       RETURNING id`,
      ['params_denied', 'params_denied', passwordHash],
    );
    const deniedRow = deniedResult.rows[0];
    if (!deniedRow) {
      throw new Error('创建 denied 测试用户失败');
    }
    deniedUser = { id: deniedRow.id, username: 'params_denied' };
  }, 120000);

  afterAll(async () => {
    await app?.close();
    await dropTestSchema(adminPool, schema);
    await adminPool?.end();
    restoreEnv();
  }, 120000);

  describe('param effective month', () => {
    beforeEach(async () => {
      await clearParams();
    });

    it('按月返回最大生效参数集，更早月份回退默认值', async () => {
      const current = toMonth(new Date());
      const older = shiftMonth(current, -2);
      const beforeAllRows = shiftMonth(current, -3);

      await insertParam('sample_rate', 0.1, older);
      await insertParam('sample_rate', 0.3, current);

      const olderRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + older,
        headers: { cookie: adminCookie() },
      });
      expect(olderRes.statusCode).toBe(200);
      const olderBody = olderRes.json<{ sample_rate: number }>();
      expect(olderBody.sample_rate).toBe(0.1);

      const currentRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + current,
        headers: { cookie: adminCookie() },
      });
      expect(currentRes.statusCode).toBe(200);
      const currentBody = currentRes.json<{ sample_rate: number }>();
      expect(currentBody.sample_rate).toBe(0.3);

      const beforeRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + beforeAllRows,
        headers: { cookie: adminCookie() },
      });
      expect(beforeRes.statusCode).toBe(200);
      const beforeBody = beforeRes.json<{
        sample_rate: number;
        a_target?: unknown;
      }>();
      expect(beforeBody.sample_rate).toBe(0.2);
      expect(beforeBody.a_target).toBeDefined();
    });

    it('修改默认下一考核月生效，不追溯当前月', async () => {
      const current = toMonth(new Date());
      const next = shiftMonth(current, 1);

      const putRes = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason: '测试原因长度至少十个字符',
          confirm: true,
          params: { sample_rate: 25 },
        },
      });
      expect(putRes.statusCode).toBe(200);
      const putBody = putRes.json<{
        versionNo: number;
        effectiveMonth: string;
      }>();
      expect(putBody.effectiveMonth).toBe(next);

      const currentRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + current,
        headers: { cookie: adminCookie() },
      });
      expect(currentRes.statusCode).toBe(200);
      const currentBody = currentRes.json<{ sample_rate: number }>();
      expect(currentBody.sample_rate).toBe(0.2);

      const nextRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + next,
        headers: { cookie: adminCookie() },
      });
      expect(nextRes.statusCode).toBe(200);
      const nextBody = nextRes.json<{ sample_rate: number }>();
      expect(nextBody.sample_rate).toBe(25);
    });
  });

  describe('param change audit', () => {
    beforeEach(async () => {
      await clearParams();
    });

    it('缺少 reason 返回 422', async () => {
      const res = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          confirm: true,
          params: { acceptance_window_workdays: 5 },
        },
      });

      expect(res.statusCode).toBe(422);
      expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
    });

    it('confirm=false 返回 422', async () => {
      const res = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason: '审计理由至少十个字',
          confirm: false,
          params: { acceptance_window_workdays: 5 },
        },
      });

      expect(res.statusCode).toBe(422);
      expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
    });

    it('成功更新后写入审计，before/after 包含旧新值', async () => {
      const current = toMonth(new Date());
      const next = shiftMonth(current, 1);

      await insertParam('legacy_param', 1, next);

      const reason = '审计理由至少十个字符';
      const putRes = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason,
          confirm: true,
          effectiveMonth: next,
          params: { acceptance_window_workdays: 5 },
        },
      });
      expect(putRes.statusCode).toBe(200);
      const putBody = putRes.json<{
        versionNo: number;
        effectiveMonth: string;
      }>();
      expect(putBody.versionNo).toBeTypeOf('number');
      expect(putBody.effectiveMonth).toBe(next);

      const auditResult = await pool.query<{
        target_id: string | null;
        reason: string | null;
        before: Record<string, unknown> | null;
        after: Record<string, unknown> | null;
      }>(
        `SELECT target_id, reason, before, after
           FROM audit_log
          WHERE action = $1
            AND target_type = $2
          ORDER BY id DESC
          LIMIT 1`,
        ['param.update', 'rule_param'],
      );
      const audit = auditResult.rows[0];
      expect(audit).toBeDefined();
      if (!audit) return;

      expect(audit.target_id).toBe(String(putBody.versionNo));
      expect(audit.reason).toBe(reason);
      expect(audit.before).toMatchObject({ legacy_param: 1 });
      expect(audit.after).toMatchObject({ acceptance_window_workdays: 5 });
    });
  });

  describe('window params', () => {
    beforeEach(async () => {
      await clearParams();
    });

    it('写入窗口参数后生效月返回新值，当前月保持不变', async () => {
      const current = toMonth(new Date());
      const next = shiftMonth(current, 1);

      const windowParams = {
        evidence_deadline_workday: 1,
        acceptance_window_workdays: 5,
        settlement_window_workdays: 2,
        appeal_window_workdays: 3,
        cycle_change_review_workdays: 2,
        settlement_overdue_workdays: 5,
        content_eval_remind_workdays: 2,
        content_eval_escalate_workdays: 5,
        support_confirm_workdays: 3,
      };

      const putRes = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason: '窗口参数测试原因至少十个字',
          confirm: true,
          effectiveMonth: next,
          params: windowParams,
        },
      });
      expect(putRes.statusCode).toBe(200);
      expect(putRes.json<{ effectiveMonth: string }>().effectiveMonth).toBe(next);

      const nextRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + next,
        headers: { cookie: adminCookie() },
      });
      expect(nextRes.statusCode).toBe(200);
      const nextBody = nextRes.json<Record<string, unknown>>();
      for (const [key, value] of Object.entries(windowParams)) {
        expect(nextBody[key]).toBe(value);
      }

      const currentRes = await getFastify().inject({
        method: 'GET',
        url: '/api/params?month=' + current,
        headers: { cookie: adminCookie() },
      });
      expect(currentRes.statusCode).toBe(200);
      const currentBody = currentRes.json<Record<string, unknown>>();
      expect(currentBody.acceptance_window_workdays).toBeUndefined();
    });

    it('acceptance_window_workdays 为 0 或负数返回 422', async () => {
      const current = toMonth(new Date());
      const next = shiftMonth(current, 1);

      for (const invalidValue of [0, -1]) {
        const res = await getFastify().inject({
          method: 'PUT',
          url: '/api/params',
          headers: {
            cookie: adminCookie(),
            'content-type': 'application/json',
            'x-requested-with': 'rdw',
          },
          payload: {
            reason: '窗口参数范围测试原因十个字',
            confirm: true,
            effectiveMonth: next,
            params: { acceptance_window_workdays: invalidValue },
          },
        });
        expect(res.statusCode).toBe(422);
        expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
      }
    });

    it('百分比参数超范围返回 422', async () => {
      const current = toMonth(new Date());
      const next = shiftMonth(current, 1);

      const res = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: adminCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason: '百分比范围测试原因十个字',
          confirm: true,
          effectiveMonth: next,
          params: { sample_rate: 101 },
        },
      });
      expect(res.statusCode).toBe(422);
      expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
    });
  });

  describe('params permission', () => {
    it('无权限用户调用 PUT /api/params 返回 403', async () => {
      const res = await getFastify().inject({
        method: 'PUT',
        url: '/api/params',
        headers: {
          cookie: deniedCookie(),
          'content-type': 'application/json',
          'x-requested-with': 'rdw',
        },
        payload: {
          reason: '无权限用户测试原因十个字',
          confirm: true,
          params: { acceptance_window_workdays: 2 },
        },
      });

      expect(res.statusCode).toBe(403);
      expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
    });
  });
});

describe.runIf(!hasDb)('params（无数据库）', () => {
  it('集成测试未运行：无可用 PG18', () => {
    console.warn('集成测试未运行：无可用 PG18');
  });
});
