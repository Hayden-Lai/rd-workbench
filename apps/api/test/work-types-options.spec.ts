import '@fastify/jwt';

import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type TestApp } from './helpers/test-app';
import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';

let db: TestDatabase;
let testApp: TestApp;
let fastify: FastifyInstance;

interface TestUser {
  id: number;
  username: string;
}

interface WorkTypeOptionItem {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: 'full' | 'sample';
  dod_template: Array<{
    deliverable: string;
    criteria: string;
    evidence_req: string;
  }>;
}

beforeAll(async () => {
  db = await createTestDatabase();
  testApp = await createTestApp({ databaseUrl: db.url });
  fastify = testApp.app.getHttpAdapter().getInstance() as FastifyInstance;
}, 120000);

afterAll(async () => {
  await testApp?.close();
  await db?.drop();
}, 120000);

beforeEach(async () => {
  await resetDb(db.pool);
});

function cookieFor(user: TestUser): string {
  const token = fastify.jwt.sign({ sub: user.id, username: user.username, tv: 1 });
  return `rdw_session=${token}`;
}

function readHeaders(user: TestUser): Record<string, string> {
  return { cookie: cookieFor(user) };
}

async function ensurePermission(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function ensureRole(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $1, 'all')
     ON CONFLICT (code) DO NOTHING`,
    [code],
  );
}

async function grantRolePermission(
  pool: TestDatabase['pool'],
  roleCode: string,
  permissionCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT r.id, p.id
       FROM role r
       JOIN permission p ON p.code = $2
      WHERE r.code = $1
     ON CONFLICT DO NOTHING`,
    [roleCode, permissionCode],
  );
}

async function insertUser(
  pool: TestDatabase['pool'],
  username: string,
): Promise<TestUser> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $1, $2, 1)
     RETURNING id`,
    [username, 'unused-hash'],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

async function assignRole(
  pool: TestDatabase['pool'],
  userId: number,
  roleCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
}

async function seedEngineer(pool: TestDatabase['pool']): Promise<TestUser> {
  await ensurePermission(pool, 'task.create');
  await ensureRole(pool, 'worktypes_engineer');
  await grantRolePermission(pool, 'worktypes_engineer', 'task.create');
  const user = await insertUser(pool, 'worktypes_engineer_user');
  await assignRole(pool, user.id, 'worktypes_engineer');
  return user;
}

async function seedPlainUser(pool: TestDatabase['pool']): Promise<TestUser> {
  return insertUser(pool, 'worktypes_plain_user');
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  options: {
    code: string;
    category?: string;
    name?: string;
    fixed_points?: number;
    default_days?: number;
    accept_mode?: 'full' | 'sample';
    is_active?: boolean;
  },
): Promise<void> {
  await pool.query(
    `INSERT INTO work_type
       (code, category, name, fixed_points, default_days, accept_mode, is_system, is_active)
     VALUES
       ($1, $2, $3, $4, $5, $6, false, $7)`,
    [
      options.code,
      options.category ?? 'A',
      options.name ?? options.code,
      options.fixed_points ?? 10,
      options.default_days ?? 1,
      options.accept_mode ?? 'full',
      options.is_active ?? true,
    ],
  );
}

async function insertDodTemplate(
  pool: TestDatabase['pool'],
  options: {
    workTypeCode: string;
    name?: string;
    deliverables?: string[];
    criteria?: string[];
    evidenceReq?: string[];
    isDefault?: boolean;
  },
): Promise<void> {
  await pool.query(
    `INSERT INTO dod_template
       (work_type_code, name, deliverables, criteria, evidence_req, is_default)
     VALUES
       ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6)`,
    [
      options.workTypeCode,
      options.name ?? `${options.workTypeCode} 默认 DoD`,
      JSON.stringify(options.deliverables ?? ['交付物']),
      JSON.stringify(options.criteria ?? ['验收标准']),
      JSON.stringify(options.evidenceReq ?? ['证据要求']),
      options.isDefault ?? true,
    ],
  );
}

describe('work type options', () => {
  it('只有 task.create 的工程师调用 200，且只返回 active 工作类型', async () => {
    const engineer = await seedEngineer(db.pool);
    await insertWorkType(db.pool, { code: 'OPT_ACTIVE_A', category: 'A' });
    await insertWorkType(db.pool, { code: 'OPT_ACTIVE_B', category: 'B' });
    await insertWorkType(db.pool, {
      code: 'OPT_INACTIVE',
      category: 'A',
      is_active: false,
    });

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types/options',
      headers: readHeaders(engineer),
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: WorkTypeOptionItem[] }>();
    expect(body.items.map((item) => item.code)).toEqual([
      'OPT_ACTIVE_A',
      'OPT_ACTIVE_B',
    ]);
    for (const item of body.items) {
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('code');
      expect(item).toHaveProperty('name');
      expect(item).toHaveProperty('category');
      expect(item).toHaveProperty('fixed_points');
      expect(item).toHaveProperty('default_days');
      expect(item).toHaveProperty('accept_mode');
      expect(item).toHaveProperty('dod_template');
      expect(item).not.toHaveProperty('is_system');
      expect(item).not.toHaveProperty('is_active');
      expect(item).not.toHaveProperty('created_at');
      expect(item).not.toHaveProperty('updated_at');
    }
  });

  it('options 返回 dod_template 表中的默认 DoD，且不再引用 work_type.dod_template 列', async () => {
    const engineer = await seedEngineer(db.pool);
    await insertWorkType(db.pool, { code: 'OPT_DOD_A', category: 'A' });
    await insertDodTemplate(db.pool, {
      workTypeCode: 'OPT_DOD_A',
      deliverables: ['需求说明', '可运行系统'],
      criteria: ['需求覆盖率≥85%'],
      evidenceReq: ['需求说明链接', '演示截图'],
      isDefault: true,
    });

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types/options',
      headers: readHeaders(engineer),
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: WorkTypeOptionItem[] }>();
    const item = body.items.find((entry) => entry.code === 'OPT_DOD_A');
    expect(item).toBeDefined();
    expect(item?.dod_template).toEqual([
      {
        deliverable: '需求说明',
        criteria: '需求覆盖率≥85%',
        evidence_req: '需求说明链接',
      },
      {
        deliverable: '可运行系统',
        criteria: '需求覆盖率≥85%',
        evidence_req: '演示截图',
      },
    ]);
  });

  it('无 task.create 的用户调用 403', async () => {
    const plainUser = await seedPlainUser(db.pool);

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types/options',
      headers: readHeaders(plainUser),
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('同一工程师调用 GET /api/work-types 仍 403', async () => {
    const engineer = await seedEngineer(db.pool);

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types',
      headers: readHeaders(engineer),
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});
