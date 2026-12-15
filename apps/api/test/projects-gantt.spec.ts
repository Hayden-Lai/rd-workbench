import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface SetPredecessorResponse {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

interface GanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

interface GanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: GanttTask[];
}

interface ErrorResponse {
  code: string;
  message?: string;
}

let db: TestDatabase;
let app: TestApp;
let fastify: FastifyInstance;

let p1Id: number;
let p2Id: number;
let taskAId: number;
let taskBId: number;
let taskCId: number;
let taskDId: number;
let eAId: number;
let eBId: number;
let eDId: number;
let groupLeaderId: number;
let salesId: number;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'PUT',
  url: string,
  userId: number,
  username: string,
  body?: unknown,
) {
  return app.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { payload: JSON.stringify(body) } : {}),
  });
}

async function insertOrgUnit(
  orgType: string,
  name: string,
  parentId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [orgType, name, parentId],
  );
  return result.rows[0]!.id;
}

async function ensurePermission(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO permission (code)
     VALUES ($1)
     ON CONFLICT (code) DO NOTHING`,
    [code],
  );
}

async function createRole(code: string, dataScope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, dataScope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, permissionCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
  );
}

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, $3, 0)
     RETURNING id`,
    [username, roleId, orgUnitId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertProject(
  code: string,
  name: string,
  pmId: number,
  createdBy: number,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project (code, name, pm_id, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [code, name, pmId, createdBy],
  );
  return result.rows[0]!.id;
}

async function getLegalPeriodStatus(): Promise<string> {
  const result = await db.pool.query<{ def: string }>(
    `SELECT pg_get_constraintdef(oid) AS def
       FROM pg_constraint
      WHERE conrelid = 'period'::regclass
        AND conname = 'period_status_check'`,
  );
  const def = result.rows[0]?.def;
  if (def) {
    const values = [...def.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
    if (values.length > 0) {
      return values[0]!;
    }
  }
  return 'active';
}

async function insertPeriod(month: string): Promise<number> {
  const status = await getLegalPeriodStatus();
  const result = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status)
     VALUES ($1, $2)
     RETURNING id`,
    [month, status],
  );
  return result.rows[0]!.id;
}

interface InsertTaskInput {
  taskNo: string;
  title: string;
  ownerId: number;
  projectId: number;
  status: string;
  startDate: string;
  dueDate: string;
  createdBy: number;
  periodId: number;
  predecessorTaskId?: number | null;
  predecessorLagDays?: number;
}

async function insertTask(input: InsertTaskInput): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code,
        work_type_snapshot, fixed_points, priority, status, start_date, due_date,
        plan_days, progress, dod_snapshot, is_cross_month, is_sampled,
        created_by, period_id, predecessor_task_id, predecessor_lag_days)
     VALUES
       ($1, $2, $3, $4, 'A', 'DEV', '{}'::jsonb, 0, 'P2', $5, $6, $7,
        1, 0, '[]'::jsonb, false, false, $8, $9, $10::bigint, $11::integer)
     RETURNING id`,
    [
      input.taskNo,
      input.title,
      input.ownerId,
      input.projectId,
      input.status,
      input.startDate,
      input.dueDate,
      input.createdBy,
      input.periodId,
      input.predecessorTaskId ?? null,
      input.predecessorLagDays ?? 0,
    ],
  );
  return result.rows[0]!.id;
}

describe('projects gantt', () => {
  beforeAll(async () => {
    db = await createTestDatabase();
    app = await createTestApp({ databaseUrl: db.url });
    fastify = app.app.getHttpAdapter().getInstance() as unknown as FastifyInstance;

    await ensurePermission('*');
    await ensurePermission('project.view');
    await ensurePermission('project.create');
    await ensurePermission('project.edit');
    await ensurePermission('project.delete');

    const bossRoleId = await createRole('boss', 'all');
    const managerRoleId = await createRole('manager', 'team');
    const groupLeaderRoleId = await createRole('group_leader', 'group');
    const engineerRoleId = await createRole('engineer', 'self');
    const salesRoleId = await createRole('sales', 'related');

    await grant(bossRoleId, '*');
    await grant(managerRoleId, 'project.view');
    await grant(managerRoleId, 'project.create');
    await grant(managerRoleId, 'project.edit');
    await grant(managerRoleId, 'project.delete');
    await grant(groupLeaderRoleId, 'project.view');
    await grant(engineerRoleId, 'project.view');

    const devGroupId = await insertOrgUnit('group', '研发一组', null);
    const devSubTeamId = await insertOrgUnit('group', '研发一组A', devGroupId);
    const otherGroupId = await insertOrgUnit('group', '其他组', null);

    await insertUser('boss', bossRoleId, devGroupId);
    await insertUser('manager', managerRoleId, devGroupId);
    groupLeaderId = await insertUser('group_leader', groupLeaderRoleId, devGroupId);
    eAId = await insertUser('eA', engineerRoleId, devSubTeamId);
    eBId = await insertUser('eB', engineerRoleId, devSubTeamId);
    eDId = await insertUser('eD', engineerRoleId, otherGroupId);
    salesId = await insertUser('sales', salesRoleId, otherGroupId);

    p1Id = await insertProject('P1', '项目一', eAId, eAId);
    p2Id = await insertProject('P2', '项目二', eDId, eDId);

    await db.pool.query(
      `INSERT INTO project_member (project_id, user_id, member_role)
       VALUES ($1, $2, 'member')`,
      [p1Id, eBId],
    );

    const periodId = await insertPeriod('2025-01');

    taskAId = await insertTask({
      taskNo: 'GT-01',
      title: '任务A',
      ownerId: eAId,
      projectId: p1Id,
      status: 'active',
      startDate: '2025-01-01',
      dueDate: '2025-01-10',
      createdBy: eAId,
      periodId,
    });

    taskBId = await insertTask({
      taskNo: 'GT-02',
      title: '任务B',
      ownerId: eAId,
      projectId: p1Id,
      status: 'todo',
      startDate: '2025-01-11',
      dueDate: '2025-01-20',
      createdBy: eAId,
      periodId,
    });

    taskCId = await insertTask({
      taskNo: 'GT-03',
      title: '任务C',
      ownerId: eAId,
      projectId: p1Id,
      status: 'cancelled',
      startDate: '2025-01-21',
      dueDate: '2025-01-25',
      createdBy: eAId,
      periodId,
    });

    taskDId = await insertTask({
      taskNo: 'GT-04',
      title: '任务D',
      ownerId: eDId,
      projectId: p2Id,
      status: 'active',
      startDate: '2025-02-01',
      dueDate: '2025-02-10',
      createdBy: eDId,
      periodId,
    });
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 2 },
    );

    expect(res.statusCode).toBe(200);
    expect(res.json<SetPredecessorResponse>()).toEqual({
      task_id: taskBId,
      predecessor_task_id: taskAId,
      predecessor_lag_days: 2,
    });

    const ganttRes = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAId,
      'eA',
    );
    expect(ganttRes.statusCode).toBe(200);

    const gantt = ganttRes.json<GanttResponse>();
    const taskB = gantt.tasks.find((task) => task.id === taskBId);
    expect(taskB).toBeDefined();
    expect(taskB!.predecessor_task_id).toBe(taskAId);
    expect(taskB!.predecessor_lag_days).toBe(2);
  });

  it('清除前置 → null', async () => {
    await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 1 },
    );

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: null },
    );

    expect(res.statusCode).toBe(200);
    expect(res.json<SetPredecessorResponse>()).toEqual({
      task_id: taskBId,
      predecessor_task_id: null,
      predecessor_lag_days: 0,
    });
  });

  it('跨项目前置 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskDId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('自身 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskBId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('A→B 后再设 B→A 成环 → 400', async () => {
    const prepare = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId },
    );
    expect(prepare.statusCode).toBe(200);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskAId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskBId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('lag 6 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 6 },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('普通成员设置 → 403', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eBId,
      'eB',
      { predecessor_task_id: taskAId },
    );

    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });

  it('非成员 → 404', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eDId,
      'eD',
      { predecessor_task_id: taskAId },
    );

    expect(res.statusCode).toBe(404);
    expect(res.json<ErrorResponse>().code).toBe('NOT_FOUND');
  });

  it('gantt 不含 cancelled 任务', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAId,
      'eA',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.tasks.find((task) => task.id === taskCId)).toBeUndefined();
  });

  it('组长只读可看 gantt', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      groupLeaderId,
      'group_leader',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.can_manage).toBe(false);
    expect(gantt.tasks.length).toBeGreaterThan(0);
  });

  it('sales → 403', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      salesId,
      'sales',
    );

    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });
});
