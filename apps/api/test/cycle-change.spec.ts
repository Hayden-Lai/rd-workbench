import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { CycleChangeService } from '../src/modules/cycle-change/cycle-change.service';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
let cycleService!: CycleChangeService;

let engineerId!: number;
let leaderId!: number;
let managerId!: number;
let periodId!: number;

let taskLimitId!: number;
let taskManagerId!: number;
let taskMainId!: number;
let taskRecomputeId!: number;
let taskLeaderId!: number;
let taskAcceptedId!: number;
let taskCancelledId!: number;

const ENGINEER = 'cc_engineer';
const LEADER = 'cc_leader';
const MANAGER = 'cc_manager';
const REASON_20 = '业务需求调整需要延后交付两周时间并同步客户';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string, immutable = false): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, $3, true)
     RETURNING id`,
    [code, scope, immutable],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id,
        org_unit_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, $3, 0)
     RETURNING id`,
    [username, roleId, orgUnitId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertTask(options: {
  ownerId: number;
  status?: string;
  planDays?: number;
  fixedPoints?: number;
  crossMonth?: boolean;
  dueDate?: string;
}): Promise<number> {
  const taskNo = `CC-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, $4, 'P2', $5,
        '2026-12-01', $6, $7, 0, '[]'::jsonb, $8, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      options.ownerId,
      options.fixedPoints ?? 10,
      options.status ?? 'active',
      options.dueDate ?? '2026-12-20',
      options.planDays ?? 5,
      options.crossMonth ?? false,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

async function insertAlloc(taskId: number, month: string, planDays: number, prepaid = 0): Promise<void> {
  await db.pool.query(
    `INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
     VALUES ($1, $2, $3, $4)`,
    [taskId, month, planDays, prepaid],
  );
}

async function insertRequest(
  taskId: number,
  applicantId: number,
  approverId: number,
  status: 'pending' | 'approved' | 'rejected',
  daysAgo = 0,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO cycle_change_request
       (task_id, applicant_id, approver_id, before, after, reason, status,
        count_no, created_at, updated_at)
     VALUES
       ($1, $2, $3, '{}'::jsonb, '{}'::jsonb, $4, $5, 1,
        now() - ($6 || ' days')::interval, now())
     RETURNING id`,
    [taskId, applicantId, approverId, REASON_20, status, String(daysAgo)],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
  cycleService = app.app.get(CycleChangeService);

  for (const code of [
    'task.create',
    'mywork.view',
    'cycle.approve',
    'cycle.adjust',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all', true);
  for (const roleId of [engineerRole, leaderRole, managerRole, bossRole]) {
    await grant(roleId, 'task.create');
    await grant(roleId, 'mywork.view');
  }
  await grant(leaderRole, 'cycle.approve');
  await grant(managerRole, 'cycle.approve');
  await grant(managerRole, 'cycle.adjust');
  await grant(bossRole, 'cycle.approve');
  await grant(bossRole, 'cycle.adjust');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '周期测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;
  const group = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '周期测试组', $1) RETURNING id`,
    [teamId],
  );
  const groupId = group.rows[0]!.id;

  engineerId = await insertUser(ENGINEER, engineerRole, groupId);
  leaderId = await insertUser(LEADER, leaderRole, groupId);
  managerId = await insertUser(MANAGER, managerRole, teamId);
  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  taskLimitId = await insertTask({ ownerId: engineerId });
  taskManagerId = await insertTask({ ownerId: managerId });
  taskMainId = await insertTask({ ownerId: engineerId, crossMonth: true });
  await insertAlloc(taskMainId, '2026-12', 3);
  await insertAlloc(taskMainId, '2027-01', 2);
  taskRecomputeId = await insertTask({ ownerId: engineerId, crossMonth: true });
  await insertAlloc(taskRecomputeId, '2026-12', 3);
  await insertAlloc(taskRecomputeId, '2027-01', 2);
  taskLeaderId = await insertTask({ ownerId: leaderId });
  taskAcceptedId = await insertTask({ ownerId: engineerId, status: 'accepted' });
  taskCancelledId = await insertTask({ ownerId: engineerId, status: 'cancelled' });

  for (const status of ['pending', 'approved', 'rejected'] as const) {
    await insertRequest(taskLimitId, engineerId, leaderId, status);
  }
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('cycle limits', () => {
  it('第 4 次申请被拒；负责人不能直接调整自己的任务', async () => {
    const res = await inject(
      'POST',
      '/api/cycle-change/requests',
      engineerId,
      ENGINEER,
      {
        taskId: taskLimitId,
        reason: REASON_20,
        newStartDate: '2026-12-02',
        newDueDate: '2026-12-23',
        newPlanDays: 5,
      },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_CYCLE_LIMIT_REACHED');

    const direct = await inject(
      'POST',
      '/api/cycle-change/direct-adjust',
      managerId,
      MANAGER,
      {
        taskId: taskManagerId,
        reason: REASON_20,
        newStartDate: '2026-12-02',
        newDueDate: '2026-12-23',
        newPlanDays: 5,
      },
    );
    expect(direct.statusCode).toBe(422);
    expect(direct.json<{ code: string }>().code).toBe('RULE_CYCLE_SELF_ADJUST');
  });
});

describe('cycle approver', () => {
  it('审批人按规则选择；不能审批自己的申请；超时请求可查询', async () => {
    const created = await inject(
      'POST',
      '/api/cycle-change/requests',
      engineerId,
      ENGINEER,
      {
        taskId: taskMainId,
        reason: REASON_20,
        newStartDate: '2026-12-02',
        newDueDate: '2026-12-23',
        newPlanDays: 5,
      },
    );
    expect(created.statusCode).toBe(201);
    expect(created.json<{ approver_id: number }>().approver_id).toBe(leaderId);

    const approved = await inject(
      'POST',
      `/api/cycle-change/requests/${created.json<{ id: number }>().id}/approve`,
      leaderId,
      LEADER,
      { decision: 'approve' },
    );
    expect(approved.statusCode).toBe(200);
    expect(approved.json<{ status: string }>().status).toBe('approved');

    const selfRequest = await insertRequest(taskLeaderId, leaderId, leaderId, 'pending');
    const self = await inject(
      'POST',
      `/api/cycle-change/requests/${selfRequest}/approve`,
      leaderId,
      LEADER,
      { decision: 'approve' },
    );
    expect(self.statusCode).toBe(403);
    expect(self.json<{ code: string }>().code).toBe('PERM_SELF_REVIEW');

    await insertRequest(taskMainId, engineerId, leaderId, 'pending', 5);
    const overdue = await cycleService.pendingOverdue(new Date());
    expect(overdue.length).toBeGreaterThanOrEqual(1);
  });
});

describe('cycle recompute', () => {
  it('批准后重算 D_m 与分摊，各月之和等于新计划人天，并写变更日志', async () => {
    const created = await inject(
      'POST',
      '/api/cycle-change/requests',
      engineerId,
      ENGINEER,
      {
        taskId: taskRecomputeId,
        reason: REASON_20,
        newStartDate: '2026-12-02',
        newDueDate: '2026-12-25',
        newPlanDays: 7,
        newMonthAlloc: [
          { month: '2026-12', planDays: 4 },
          { month: '2027-01', planDays: 3 },
        ],
      },
    );
    expect(created.statusCode).toBe(201);
    const requestId = created.json<{ id: number }>().id;

    const approved = await inject(
      'POST',
      `/api/cycle-change/requests/${requestId}/approve`,
      leaderId,
      LEADER,
      { decision: 'approve' },
    );
    expect(approved.statusCode).toBe(200);

    const task = await db.pool.query<{
      plan_days: number;
      due_date: string;
    }>(`SELECT plan_days, due_date FROM task WHERE id = $1`, [taskRecomputeId]);
    expect(Number(task.rows[0]?.plan_days)).toBe(7);

    const alloc = await db.pool.query<{ month: string; plan_days: number }>(
      `SELECT month, plan_days FROM task_month_alloc WHERE task_id = $1 ORDER BY month`,
      [taskRecomputeId],
    );
    const sum = alloc.rows.reduce((total, row) => total + Number(row.plan_days), 0);
    expect(sum).toBe(7);

    const log = await db.pool.query<{ before: unknown; after: unknown }>(
      `SELECT before, after FROM task_change_log
        WHERE task_id = $1 AND type = 'cycle_change'
        ORDER BY id DESC LIMIT 1`,
      [taskRecomputeId],
    );
    expect(log.rows).toHaveLength(1);
    expect(log.rows[0]?.after).toMatchObject({ planDays: 7 });
  });
});

describe('cycle blocked states', () => {
  it('已验收/已取消任务不能申请', async () => {
    for (const taskId of [taskAcceptedId, taskCancelledId]) {
      const res = await inject(
        'POST',
        '/api/cycle-change/requests',
        engineerId,
        ENGINEER,
        {
          taskId,
          reason: REASON_20,
          newStartDate: '2026-12-02',
          newDueDate: '2026-12-23',
          newPlanDays: 5,
        },
      );
      expect(res.statusCode).toBe(422);
      expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
    }
  });
});
