import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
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

interface WorkTypeRef {
  id: number;
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: 'full' | 'sample';
  is_system: boolean;
  is_active: boolean;
}

interface WorkTypeItem extends WorkTypeRef {
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface WorkTypeInsertOptions {
  code: string;
  category?: string;
  name?: string;
  fixed_points?: number;
  default_days?: number;
  accept_mode?: 'full' | 'sample';
  is_system?: boolean;
  is_active?: boolean;
}

interface TaskInsertInput {
  taskNo: string;
  periodId: number;
  ownerId: number;
  createdBy: number;
  workTypeCode: string;
  fixedPoints: number;
  workTypeSnapshot: Record<string, unknown>;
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

function authHeaders(user: TestUser): Record<string, string> {
  return {
    cookie: cookieFor(user),
    'content-type': 'application/json',
    'x-requested-with': 'rdw',
  };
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

async function seedBoss(pool: TestDatabase['pool']): Promise<TestUser> {
  await ensurePermission(pool, 'config.admin');
  await ensureRole(pool, 'worktypes_boss');
  await grantRolePermission(pool, 'worktypes_boss', 'config.admin');
  const user = await insertUser(pool, 'worktypes_boss_user');
  await assignRole(pool, user.id, 'worktypes_boss');
  return user;
}

async function seedNonBoss(pool: TestDatabase['pool']): Promise<TestUser> {
  return insertUser(pool, 'worktypes_plain_user');
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  options: WorkTypeInsertOptions,
): Promise<WorkTypeRef> {
  const result = await pool.query<WorkTypeRef>(
    `INSERT INTO work_type
       (code, category, name, fixed_points, default_days, accept_mode, is_system, is_active)
     VALUES
       ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING
       id, code, category, name, fixed_points, default_days, accept_mode, is_system, is_active`,
    [
      options.code,
      options.category ?? 'A',
      options.name ?? options.code,
      options.fixed_points ?? 10,
      options.default_days ?? 1,
      options.accept_mode ?? 'full',
      options.is_system ?? false,
      options.is_active ?? true,
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入工作类型失败');
  }
  return row;
}

async function getWorkType(
  pool: TestDatabase['pool'],
  id: number,
): Promise<WorkTypeRef | undefined> {
  const result = await pool.query<WorkTypeRef>(
    `SELECT id, code, category, name, fixed_points, default_days, accept_mode, is_system, is_active
       FROM work_type
      WHERE id = $1`,
    [id],
  );
  return result.rows[0];
}

async function insertPeriod(
  pool: TestDatabase['pool'],
  month: string,
): Promise<{ id: number }> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status) VALUES ($1, 'active') RETURNING id`,
    [month],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试期间失败');
  }
  return row;
}

async function insertTask(
  pool: TestDatabase['pool'],
  input: TaskInsertInput,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO task (
       task_no,
       title,
       owner_id,
       category,
       work_type_code,
       work_type_snapshot,
       fixed_points,
       priority,
       status,
       start_date,
       due_date,
       plan_days,
       dod_snapshot,
       is_cross_month,
       is_sampled,
       created_by,
       period_id
     ) VALUES (
       $1, $2, $3, 'A', $4, $5::jsonb,
       $6, 'P1', 'active', '2099-01-01', '2099-01-05', 1,
       $7::jsonb, false, false, $8, $9
     )
     RETURNING id`,
    [
      input.taskNo,
      input.taskNo,
      input.ownerId,
      input.workTypeCode,
      JSON.stringify(input.workTypeSnapshot),
      input.fixedPoints,
      JSON.stringify({}),
      input.createdBy,
      input.periodId,
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试任务失败');
  }
  return row.id;
}

describe('work type delete', () => {
  it('系统类型 DELETE 返回 422，且记录仍存在', async () => {
    const boss = await seedBoss(db.pool);
    const workType = await insertWorkType(db.pool, {
      code: 'WT_SYS_DEL',
      is_system: true,
    });

    const res = await testApp.inject({
      method: 'DELETE',
      url: `/api/work-types/${workType.id}`,
      headers: authHeaders(boss),
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');

    const after = await getWorkType(db.pool, workType.id);
    expect(after).toBeDefined();
  });

  it('系统类型 PATCH 返回 422，且字段保持不变', async () => {
    const boss = await seedBoss(db.pool);
    const workType = await insertWorkType(db.pool, {
      code: 'WT_SYS_UPD',
      name: '系统类型',
      fixed_points: 7,
      is_system: true,
    });

    const res = await testApp.inject({
      method: 'PATCH',
      url: `/api/work-types/${workType.id}`,
      headers: authHeaders(boss),
      payload: JSON.stringify({ name: '改名失败', fixed_points: 99 }),
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_ROLE_IMMUTABLE');

    const after = await getWorkType(db.pool, workType.id);
    expect(after?.name).toBe('系统类型');
    expect(after?.fixed_points).toBe(7);
  });

  it('自定义类型未被引用时 DELETE 返回 204', async () => {
    const boss = await seedBoss(db.pool);
    const workType = await insertWorkType(db.pool, {
      code: 'WT_CUSTOM_FREE',
      is_system: false,
    });

    const res = await testApp.inject({
      method: 'DELETE',
      url: `/api/work-types/${workType.id}`,
      headers: authHeaders(boss),
    });

    expect(res.statusCode).toBe(204);

    const after = await getWorkType(db.pool, workType.id);
    expect(after).toBeUndefined();
  });

  it('自定义类型被 task 引用时 DELETE 返回 422', async () => {
    const boss = await seedBoss(db.pool);
    const workType = await insertWorkType(db.pool, {
      code: 'WT_CUSTOM_REF',
      is_system: false,
    });
    const period = await insertPeriod(db.pool, '2099-01');
    await insertTask(db.pool, {
      taskNo: `WT_REF_${randomBytes(6).toString('hex')}`,
      periodId: period.id,
      ownerId: boss.id,
      createdBy: boss.id,
      workTypeCode: workType.code,
      fixedPoints: workType.fixed_points,
      workTypeSnapshot: { code: workType.code, fixed_points: workType.fixed_points },
    });

    const res = await testApp.inject({
      method: 'DELETE',
      url: `/api/work-types/${workType.id}`,
      headers: authHeaders(boss),
    });

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');

    const after = await getWorkType(db.pool, workType.id);
    expect(after).toBeDefined();
  });
});

describe('work type snapshot', () => {
  it('修改工作类型分值后，已有任务快照不变，列表返回新分值', async () => {
    const boss = await seedBoss(db.pool);
    const workType = await insertWorkType(db.pool, {
      code: 'WT_SNAP',
      category: 'A',
      fixed_points: 10,
      default_days: 1,
      accept_mode: 'full',
      is_system: false,
    });
    const period = await insertPeriod(db.pool, '2099-01');
    const snapshot = {
      code: 'WT_SNAP',
      fixed_points: 10,
      default_days: 1,
      accept_mode: 'full',
    };
    const taskNo = `WT_SNAP_TASK_${randomBytes(6).toString('hex')}`;

    await insertTask(db.pool, {
      taskNo,
      periodId: period.id,
      ownerId: boss.id,
      createdBy: boss.id,
      workTypeCode: workType.code,
      fixedPoints: workType.fixed_points,
      workTypeSnapshot: snapshot,
    });

    const patchRes = await testApp.inject({
      method: 'PATCH',
      url: `/api/work-types/${workType.id}`,
      headers: authHeaders(boss),
      payload: JSON.stringify({ fixed_points: 20 }),
    });
    expect(patchRes.statusCode).toBe(200);

    const taskResult = await db.pool.query<{ work_type_snapshot: Record<string, unknown> }>(
      'SELECT work_type_snapshot FROM task WHERE task_no = $1',
      [taskNo],
    );
    expect(taskResult.rows[0]?.work_type_snapshot).toEqual(snapshot);

    const listRes = await testApp.inject({
      method: 'GET',
      url: '/api/work-types?category=A',
      headers: readHeaders(boss),
    });
    expect(listRes.statusCode).toBe(200);

    const body = listRes.json<{ items: WorkTypeItem[] }>();
    const found = body.items.find((item) => item.id === workType.id);
    expect(found?.fixed_points).toBe(20);
  });
});

describe('work type list', () => {
  it('按 category 筛选返回正确结果', async () => {
    const boss = await seedBoss(db.pool);
    await insertWorkType(db.pool, { code: 'WT_LIST_A1', category: 'A' });
    await insertWorkType(db.pool, { code: 'WT_LIST_A2', category: 'A' });
    await insertWorkType(db.pool, { code: 'WT_LIST_B1', category: 'B' });

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types?category=A',
      headers: readHeaders(boss),
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: WorkTypeItem[] }>();
    expect(body.items).toHaveLength(2);
    for (const item of body.items) {
      expect(item.category).toBe('A');
    }
  });

  it('返回字段包含 accept_mode 和 default_days', async () => {
    const boss = await seedBoss(db.pool);
    await insertWorkType(db.pool, {
      code: 'WT_LIST_FIELDS',
      category: 'A',
      accept_mode: 'sample',
      default_days: 2,
    });

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types?category=A',
      headers: readHeaders(boss),
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: WorkTypeItem[] }>();
    const item = body.items[0];
    expect(item?.accept_mode).toBe('sample');
    expect(item?.default_days).toBe(2);
  });

  it('分页参数生效', async () => {
    const boss = await seedBoss(db.pool);
    for (let index = 1; index <= 5; index += 1) {
      await insertWorkType(db.pool, {
        code: `PAGE_${String(index).padStart(2, '0')}`,
        category: 'A',
      });
    }

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types?page=1&pageSize=2',
      headers: readHeaders(boss),
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      items: WorkTypeItem[];
      page: number;
      pageSize: number;
      total: number;
    }>();
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(2);
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(2);
    expect(body.items[0]?.code).toBe('PAGE_01');
    expect(body.items[1]?.code).toBe('PAGE_02');
  });

  it('非 BOSS 返回 403', async () => {
    const plainUser = await seedNonBoss(db.pool);

    const res = await testApp.inject({
      method: 'GET',
      url: '/api/work-types',
      headers: readHeaders(plainUser),
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});
