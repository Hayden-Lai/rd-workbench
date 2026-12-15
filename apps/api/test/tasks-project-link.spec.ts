import '@fastify/jwt';

import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';
import {
  createTestApp,
  type TestApp,
  type TestInjectionResponse,
} from './helpers/test-app';

interface TestUser {
  id: number;
  username: string;
}

interface TaskPayload {
  title: string;
  category: string;
  work_type_code: string;
  priority: string;
  owner_id: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  dod: Array<{ name: string; criteria: string; evidence: string }>;
  project_id?: number | null;
}

const WORK_TYPE_SNAPSHOT = JSON.stringify({
  code: 'WT_PROJECT_LINK',
  category: 'A',
  name: 'WT_PROJECT_LINK',
  fixed_points: 10,
  default_days: 10,
  accept_mode: 'full',
});

let db: TestDatabase | undefined;
let app: TestApp | undefined;
let fastify: FastifyInstance | undefined;

let pm: TestUser = { id: 0, username: '' };
let member: TestUser = { id: 0, username: '' };
let observer: TestUser = { id: 0, username: '' };
let otherMember: TestUser = { id: 0, username: '' };
let nonMember: TestUser = { id: 0, username: '' };

let periodId = 0;
let projectActive = 0;
let projectPaused = 0;
let projectDeleted = 0;
let projectForLimit = 0;

function cookieFor(user: TestUser): string {
  if (!fastify) {
    throw new Error('Fastify 实例未初始化');
  }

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

async function postTask(
  user: TestUser,
  payload: TaskPayload,
): Promise<TestInjectionResponse> {
  if (!app) {
    throw new Error('测试应用未初始化');
  }

  return app.inject({
    method: 'POST',
    url: '/api/tasks',
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

async function patchTask(
  user: TestUser,
  taskId: number,
  payload: Record<string, unknown>,
): Promise<TestInjectionResponse> {
  if (!app) {
    throw new Error('测试应用未初始化');
  }

  return app.inject({
    method: 'PATCH',
    url: `/api/tasks/${taskId}`,
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

function taskPayload(
  overrides: Partial<TaskPayload> = {},
): TaskPayload {
  return {
    title: `任务-${Math.random().toString(36).slice(2, 10)}`,
    category: 'A',
    work_type_code: 'WT_PROJECT_LINK',
    priority: 'P1',
    owner_id: 0,
    start_date: '2099-01-01',
    due_date: '2099-01-10',
    plan_days: 5,
    dod: [{ name: '交付', criteria: '测试通过', evidence: '测试报告' }],
    ...overrides,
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
    `INSERT INTO app_user (username, display_name, password_hash, token_version, status)
     VALUES ($1, $1, $2, 1, 'active')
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
): Promise<void> {
  await pool.query(
    `INSERT INTO work_type
       (code, category, name, fixed_points, default_days, accept_mode, is_active)
     VALUES
       ($1, 'A', $1, 10, 10, 'full', true)`,
    [code],
  );
}

async function insertProject(
  pool: TestDatabase['pool'],
  input: {
    code: string;
    name: string;
    status: 'active' | 'paused' | 'completed' | 'cancelled';
    pmId: number;
    createdBy: number;
  },
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO project (code, name, status, pm_id, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [input.code, input.name, input.status, input.pmId, input.createdBy],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试项目失败');
  }
  return row.id;
}

async function insertProjectMember(
  pool: TestDatabase['pool'],
  projectId: number,
  userId: number,
  memberRole: 'member' | 'observer',
): Promise<void> {
  await pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role)
     VALUES ($1, $2, $3)`,
    [projectId, userId, memberRole],
  );
}

async function insertTaskDirect(
  pool: TestDatabase['pool'],
  input: {
    taskNo: string;
    projectId: number;
    ownerId: number;
    periodId: number;
    status?: string;
  },
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO task (
       task_no, title, owner_id, project_id, category, work_type_code,
       work_type_snapshot, fixed_points, priority, status, start_date, due_date,
       plan_days, progress, dod_snapshot, is_cross_month, is_sampled,
       source_type, source_id, created_by, period_id
     ) VALUES (
       $1, $2, $3, $4, 'A', 'WT_PROJECT_LINK',
       $5::jsonb, 10, 'P1', $6, '2099-01-01', '2099-01-02',
       1, 0, '[]'::jsonb, false, false,
       NULL, NULL, $3, $7
     )
     RETURNING id`,
    [
      input.taskNo,
      `直接任务-${input.taskNo}`,
      input.ownerId,
      input.projectId,
      WORK_TYPE_SNAPSHOT,
      input.status ?? 'draft',
      input.periodId,
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('直接插入任务失败');
  }
  return row.id;
}

async function seedTestData(): Promise<void> {
  if (!db) {
    throw new Error('测试数据库未初始化');
  }

  const pool = db.pool;

  await ensurePermission(pool, 'task.create');
  await ensurePermission(pool, 'task.update');
  await ensurePermission(pool, 'project.edit');

  await ensureRole(pool, 'manager', 'all');
  await ensureRole(pool, 'engineer', 'self');
  await ensureRole(pool, 'group_leader', 'self');

  await grantRolePermission(pool, 'manager', 'task.create');
  await grantRolePermission(pool, 'manager', 'task.update');
  await grantRolePermission(pool, 'manager', 'project.edit');
  await grantRolePermission(pool, 'engineer', 'task.create');
  await grantRolePermission(pool, 'group_leader', 'task.create');

  pm = await insertUser(pool, 'pm');
  member = await insertUser(pool, 'member');
  observer = await insertUser(pool, 'observer');
  otherMember = await insertUser(pool, 'other_member');
  nonMember = await insertUser(pool, 'non_member');

  await assignRole(pool, pm.id, 'manager');
  await assignRole(pool, member.id, 'group_leader');
  await assignRole(pool, observer.id, 'engineer');
  await assignRole(pool, otherMember.id, 'engineer');
  await assignRole(pool, nonMember.id, 'engineer');

  periodId = await insertPeriod(pool, '2099-01');
  await insertWorkType(pool, 'WT_PROJECT_LINK');

  projectActive = await insertProject(pool, {
    code: 'P1',
    name: 'P1',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectPaused = await insertProject(pool, {
    code: 'P2',
    name: 'P2',
    status: 'paused',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectDeleted = await insertProject(pool, {
    code: 'P3',
    name: 'P3',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectForLimit = await insertProject(pool, {
    code: 'P4',
    name: 'P4',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });

  await insertProjectMember(pool, projectActive, member.id, 'member');
  await insertProjectMember(pool, projectActive, observer.id, 'observer');
  await insertProjectMember(pool, projectActive, otherMember.id, 'member');

  await pool.query(
    'UPDATE project SET deleted_at = now() WHERE id = $1',
    [projectDeleted],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
});

afterAll(async () => {
  await app?.close();
  await db?.drop();
});

beforeEach(async () => {
  if (!db) {
    throw new Error('测试数据库未初始化');
  }
  await resetDb(db.pool);
  await seedTestData();
});

describe('task project link', () => {
  it('PM 给成员建 A 类任务挂项目 → 201 且 project_id 正确', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: member.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBe(
      projectActive,
    );
  });

  it('项目不存在 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: 99999 }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('所属项目不存在');
  });

  it('paused 项目 → 422', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: projectPaused }),
    );

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('B 类任务挂项目 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({
        owner_id: pm.id,
        project_id: projectActive,
        category: 'B',
      }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('只有 A 类任务可以归属项目');
  });

  it('负责人不是成员 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: nonMember.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('负责人必须是项目成员');
  });

  it('observer 当负责人 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: observer.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('负责人必须是项目成员');
  });

  it('普通成员给自己建 → 201', async () => {
    const res = await postTask(
      member,
      taskPayload({ owner_id: member.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBe(
      projectActive,
    );
  });

  it('普通成员给别的成员建（无 project.edit）→ 403', async () => {
    const res = await postTask(
      member,
      taskPayload({ owner_id: otherMember.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(403);
  });

  it('50 上限（SQL 先插 50 个任务）→ 422', async () => {
    if (!db) {
      throw new Error('测试数据库未初始化');
    }

    for (let i = 1; i <= 50; i += 1) {
      await insertTaskDirect(db.pool, {
        taskNo: `T-50-${i}`,
        projectId: projectForLimit,
        ownerId: pm.id,
        periodId,
      });
    }

    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: projectForLimit }),
    );

    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toBe('项目任务已达 50 个上限');
  });

  it('任务挂在 paused 项目后 PATCH 标题 → 422', async () => {
    if (!db) {
      throw new Error('测试数据库未初始化');
    }

    const taskId = await insertTaskDirect(db.pool, {
      taskNo: 'T-PAUSED-1',
      projectId: projectPaused,
      ownerId: pm.id,
      periodId,
    });

    const res = await patchTask(pm, taskId, { title: '新标题' });

    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toBe('项目已暂停，项目任务只读');
  });

  it('project_id=null 建任务行为与原来一致 → 201', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: null }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBeNull();
  });
});
