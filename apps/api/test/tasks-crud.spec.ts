import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { Test } from '@nestjs/testing';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TasksCrudModule } from '../src/modules/tasks/crud/tasks-crud.module';
import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';

interface TestUser {
  id: number;
  username: string;
}

interface WorkTypeRow {
  id: number;
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: 'full' | 'sample';
}

interface TaskDetail {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  project_id: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: {
    code: string;
    category: string;
    name: string;
    fixed_points: number;
    default_days: number;
    accept_mode: string;
  };
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type: string | null;
  source_id: number | null;
  created_by: number;
  period_id: number;
  created_at: string;
  updated_at: string;
  month_allocs: Array<{
    month: string;
    plan_days: number;
    prepaid_points: number;
    settled: boolean;
  }>;
}

interface TaskPayload {
  title: string;
  category: 'A' | 'B' | 'C' | 'D' | 'W4';
  work_type_code: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  owner_id: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  dod: Array<{ name: string; criteria: string; evidence: string }>;
  is_cross_month?: boolean;
  month_allocs?: Array<{ month: string; plan_days: number }>;
  project_id?: number | null;
}

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'NODE_ENV'] as const;

let db: TestDatabase;
let app: NestFastifyApplication;
let fastify: FastifyInstance;

const envSnapshots = ENV_KEYS.map((key) => ({
  key,
  value: process.env[key] as string | undefined,
}));

function restoreEnv(): void {
  for (const { key, value } of envSnapshots) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

beforeAll(async () => {
  db = await createTestDatabase();

  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'test';

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule, TasksCrudModule],
  }).compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'tasks-crud-test' }),
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  fastify = app.getHttpAdapter().getInstance() as FastifyInstance;
}, 120000);

afterAll(async () => {
  await app?.close();
  restoreEnv();
  await db?.drop();
}, 120000);

beforeEach(async () => {
  await resetDb(db.pool);
});

function cookieFor(user: TestUser): string {
  const token = fastify.jwt.sign({
    sub: user.id,
    username: user.username,
    tv: 1,
  });
  return `rdw_session=${token}`;
}

function authHeaders(user: TestUser): Record<string, string> {
  return {
    cookie: cookieFor(user),
    'content-type': 'application/json',
    'x-requested-with': 'rdw',
  };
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
  dataScope = 'all',
): Promise<void> {
  await pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $1, $2)
     ON CONFLICT (code) DO NOTHING`,
    [code, dataScope],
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

async function insertOrgUnit(
  pool: TestDatabase['pool'],
  name: string,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO org_unit (type, name)
     VALUES ('group', $1)
     RETURNING id`,
    [name],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试组织失败');
  }
  return row.id;
}

async function setUserOrgUnit(
  pool: TestDatabase['pool'],
  userId: number,
  orgUnitId: number,
): Promise<void> {
  await pool.query('UPDATE app_user SET org_unit_id = $2 WHERE id = $1', [
    userId,
    orgUnitId,
  ]);
}

async function seedBoss(pool: TestDatabase['pool']): Promise<TestUser> {
  await ensurePermission(pool, 'task.create');
  await ensurePermission(pool, 'mywork.view');
  await ensureRole(pool, 'boss', 'all');
  await grantRolePermission(pool, 'boss', 'task.create');
  await grantRolePermission(pool, 'boss', 'mywork.view');
  const user = await insertUser(pool, `boss_${randomBytes(4).toString('hex')}`);
  await assignRole(pool, user.id, 'boss');
  return user;
}

async function seedEngineer(pool: TestDatabase['pool']): Promise<TestUser> {
  await ensurePermission(pool, 'task.create');
  await ensurePermission(pool, 'mywork.view');
  await ensureRole(pool, 'engineer', 'self');
  await grantRolePermission(pool, 'engineer', 'task.create');
  await grantRolePermission(pool, 'engineer', 'mywork.view');
  const user = await insertUser(
    pool,
    `engineer_${randomBytes(4).toString('hex')}`,
  );
  await assignRole(pool, user.id, 'engineer');
  return user;
}

async function seedGroupLeader(pool: TestDatabase['pool']): Promise<TestUser> {
  await ensurePermission(pool, 'task.create');
  await ensurePermission(pool, 'mywork.view');
  await ensureRole(pool, 'group_leader', 'group');
  await grantRolePermission(pool, 'group_leader', 'task.create');
  await grantRolePermission(pool, 'group_leader', 'mywork.view');
  const user = await insertUser(
    pool,
    `leader_${randomBytes(4).toString('hex')}`,
  );
  await assignRole(pool, user.id, 'group_leader');
  return user;
}

async function insertPeriod(
  pool: TestDatabase['pool'],
  month: string,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'active')
     RETURNING id`,
    [month],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试期间失败');
  }
  return row.id;
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  code: string,
  options: {
    category?: string;
    fixed_points?: number;
    default_days?: number;
    accept_mode?: 'full' | 'sample';
  } = {},
): Promise<WorkTypeRow> {
  const result = await pool.query<WorkTypeRow>(
    `INSERT INTO work_type
       (code, category, name, fixed_points, default_days, accept_mode, is_system, is_active)
     VALUES
       ($1, $2, $3, $4, $5, $6, false, true)
     RETURNING
       id, code, category, name, fixed_points, default_days, accept_mode`,
    [
      code,
      options.category ?? 'A',
      code,
      options.fixed_points ?? 10,
      options.default_days ?? 10,
      options.accept_mode ?? 'full',
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入工作类型失败');
  }
  return row;
}

function taskPayload(overrides: Partial<TaskPayload> = {}): TaskPayload {
  return {
    title: `任务-${randomBytes(4).toString('hex')}`,
    category: 'A',
    work_type_code: 'WT_TEST',
    priority: 'P1',
    owner_id: 0,
    start_date: '2099-01-01',
    due_date: '2099-01-10',
    plan_days: 5,
    dod: [{ name: '交付', criteria: '测试通过', evidence: '测试报告' }],
    ...overrides,
  };
}

async function postTask(
  user: TestUser,
  payload: TaskPayload,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'POST',
    url: '/api/tasks',
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

async function patchTask(
  user: TestUser,
  id: number,
  payload: Record<string, unknown>,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'PATCH',
    url: `/api/tasks/${id}`,
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

describe('task requires dod', () => {
  it('A 类任务缺少 dod 且无默认 DoD 模板返回 422 RULE_DOD_REQUIRED', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_A_NO_DOD', {
      category: 'A',
    });

    const res = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
        dod: [],
      }),
    );

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_DOD_REQUIRED');
  });

  it('编辑 A 类任务提交空 dod 且无默认 DoD 模板返回 422 RULE_DOD_REQUIRED', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_A_EDIT_NO_DOD', {
      category: 'A',
    });

    const createdRes = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
      }),
    );
    expect(createdRes.statusCode).toBe(201);
    const created = createdRes.json<TaskDetail>();

    const patchRes = await patchTask(boss, created.id, { dod: [] });
    expect(patchRes.statusCode).toBe(422);
    expect(patchRes.json<{ code: string }>().code).toBe('RULE_DOD_REQUIRED');
  });
});

describe('task locked fields', () => {
  it('任务生效后修改开发周期字段返回 422 RULE_TASK_STATE_INVALID', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_LOCKED', {
      category: 'A',
    });

    const createdRes = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
      }),
    );
    expect(createdRes.statusCode).toBe(201);
    const created = createdRes.json<TaskDetail>();

    await db.pool.query(`UPDATE task SET status = 'active' WHERE id = $1`, [
      created.id,
    ]);

    const patchRes = await patchTask(boss, created.id, {
      start_date: '2099-02-01',
      due_date: '2099-02-10',
      plan_days: 6,
    });
    expect(patchRes.statusCode).toBe(422);
    expect(patchRes.json<{ code: string }>().code).toBe(
      'RULE_TASK_STATE_INVALID',
    );

    const ownerPatchRes = await patchTask(boss, created.id, {
      owner_id: boss.id,
    });
    expect(ownerPatchRes.statusCode).toBe(422);
    expect(ownerPatchRes.json<{ code: string }>().code).toBe(
      'RULE_TASK_STATE_INVALID',
    );
  });
});

describe('task no unique', () => {
  it('并发创建同类别任务时 task_no 不重复', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_UNIQUE', {
      category: 'A',
    });

    const responses = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        postTask(
          boss,
          taskPayload({
            title: `并发任务-${index}`,
            owner_id: boss.id,
            work_type_code: workType.code,
          }),
        ),
      ),
    );

    for (const res of responses) {
      expect(res.statusCode).toBe(201);
    }

    const result = await db.pool.query<{
      total: number;
      distinct_count: number;
    }>(
      `SELECT count(*)::int AS total,
              count(DISTINCT task_no)::int AS distinct_count
         FROM task
        WHERE category = 'A'`,
    );
    expect(result.rows[0]?.total).toBe(20);
    expect(result.rows[0]?.distinct_count).toBe(20);

    const patterns = await db.pool.query<{ task_no: string }>(
      `SELECT task_no FROM task WHERE category = 'A' ORDER BY task_no`,
    );
    for (const row of patterns.rows) {
      expect(row.task_no).toMatch(/^A-\d+$/);
    }
  });
});

describe('self created draft', () => {
  it('工程师创建 C 类任务后状态为 draft', async () => {
    const engineer = await seedEngineer(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_C_DRAFT', {
      category: 'C',
    });

    const res = await postTask(
      engineer,
      taskPayload({
        category: 'C',
        owner_id: engineer.id,
        work_type_code: workType.code,
        dod: [],
      }),
    );

    expect(res.statusCode).toBe(201);
    const body = res.json<TaskDetail>();
    expect(body.status).toBe('draft');
    expect(body.category).toBe('C');
  });
});

describe('task create snapshot', () => {
  it('创建任务成功且包含 work_type 快照、dod 快照与固定分', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_SNAPSHOT', {
      category: 'A',
      fixed_points: 12,
      default_days: 8,
      accept_mode: 'sample',
    });
    const dod = [
      { name: '设计', criteria: '评审通过', evidence: '评审记录' },
      { name: '实现', criteria: '测试通过', evidence: '测试报告' },
    ];

    const res = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
        dod,
      }),
    );

    expect(res.statusCode).toBe(201);
    const body = res.json<TaskDetail>();
    expect(body.fixed_points).toBe(12);
    expect(body.work_type_snapshot).toEqual({
      code: 'WT_SNAPSHOT',
      category: 'A',
      name: 'WT_SNAPSHOT',
      fixed_points: 12,
      default_days: 8,
      accept_mode: 'sample',
    });
    expect(body.dod_snapshot).toEqual(dod);
  });
});

describe('task edit', () => {
  it('draft 状态任务可以编辑可编辑字段', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_EDIT', {
      category: 'A',
    });

    const createdRes = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
      }),
    );
    expect(createdRes.statusCode).toBe(201);
    const created = createdRes.json<TaskDetail>();

    const res = await patchTask(boss, created.id, {
      title: '更新后的标题',
      priority: 'P0',
      progress: 20,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<TaskDetail>();
    expect(body.title).toBe('更新后的标题');
    expect(body.priority).toBe('P0');
    expect(body.progress).toBe(20);
  });

  it('非跨月任务编辑时携带 month_allocs 返回 VALIDATION_FAILED', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_NO_CROSS_EDIT', {
      category: 'A',
    });

    const createdRes = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
      }),
    );
    expect(createdRes.statusCode).toBe(201);
    const created = createdRes.json<TaskDetail>();

    const res = await patchTask(boss, created.id, {
      month_allocs: [{ month: '2099-01', plan_days: 1 }],
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});

describe('task detail data scope', () => {
  it('工程师仅可查看自己负责的任务，越权返回 404', async () => {
    const engineer1 = await seedEngineer(db.pool);
    const engineer2 = await seedEngineer(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_SCOPE', {
      category: 'C',
    });

    const createdRes = await postTask(
      engineer1,
      taskPayload({
        category: 'C',
        owner_id: engineer1.id,
        work_type_code: workType.code,
        dod: [],
      }),
    );
    expect(createdRes.statusCode).toBe(201);
    const created = createdRes.json<TaskDetail>();

    const ownRes = await app.inject({
      method: 'GET',
      url: `/api/tasks/${created.id}`,
      headers: { cookie: cookieFor(engineer1) },
    });
    expect(ownRes.statusCode).toBe(200);

    const otherRes = await app.inject({
      method: 'GET',
      url: `/api/tasks/${created.id}`,
      headers: { cookie: cookieFor(engineer2) },
    });
    expect(otherRes.statusCode).toBe(404);
    expect(otherRes.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('组长与成员同属一个 org_unit 时仍可查看本组任务', async () => {
    const leader = await seedGroupLeader(db.pool);
    const member = await insertUser(
      db.pool,
      `member_${randomBytes(4).toString('hex')}`,
    );
    const unitId = await insertOrgUnit(
      db.pool,
      `unit_${randomBytes(4).toString('hex')}`,
    );
    await setUserOrgUnit(db.pool, leader.id, unitId);
    await setUserOrgUnit(db.pool, member.id, unitId);

    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_GROUP_SAME', {
      category: 'C',
    });

    const createRes = await postTask(
      leader,
      taskPayload({
        category: 'C',
        owner_id: member.id,
        work_type_code: workType.code,
        dod: [],
      }),
    );
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json<TaskDetail>();

    const getRes = await app.inject({
      method: 'GET',
      url: `/api/tasks/${created.id}`,
      headers: { cookie: cookieFor(leader) },
    });
    expect(getRes.statusCode).toBe(200);
    expect(getRes.json<TaskDetail>().owner_id).toBe(member.id);
  });
});

describe('task cross month', () => {
  it('跨月任务按 0.1 舍入计算预分且不超过 80%', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_CROSS', {
      category: 'A',
      fixed_points: 10,
      default_days: 10,
    });

    const res = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
        plan_days: 10,
        is_cross_month: true,
        month_allocs: [
          { month: '2099-01', plan_days: 5 },
          { month: '2099-02', plan_days: 5 },
        ],
      }),
    );

    expect(res.statusCode).toBe(201);
    const body = res.json<TaskDetail>();
    expect(body.month_allocs).toHaveLength(2);
    const totalPrepaid = body.month_allocs.reduce(
      (total, item) => total + item.prepaid_points,
      0,
    );
    expect(totalPrepaid).toBeLessThanOrEqual(8);
  });

  it('跨月预分超过 80% 上限返回 VALIDATION_FAILED', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_CROSS_CAP', {
      category: 'A',
      fixed_points: 10,
      default_days: 7,
    });

    const res = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
        plan_days: 7,
        is_cross_month: true,
        month_allocs: [
          { month: '2099-01', plan_days: 0.5 },
          { month: '2099-02', plan_days: 0.5 },
          { month: '2099-03', plan_days: 6 },
        ],
      }),
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('跨月各月人天总和与 plan_days 不一致返回 VALIDATION_FAILED', async () => {
    const boss = await seedBoss(db.pool);
    await insertPeriod(db.pool, '2099-01');
    const workType = await insertWorkType(db.pool, 'WT_CROSS_BAD', {
      category: 'A',
      fixed_points: 10,
      default_days: 10,
    });

    const res = await postTask(
      boss,
      taskPayload({
        owner_id: boss.id,
        work_type_code: workType.code,
        plan_days: 10,
        is_cross_month: true,
        month_allocs: [
          { month: '2099-01', plan_days: 4 },
          { month: '2099-02', plan_days: 4 },
        ],
      }),
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});
