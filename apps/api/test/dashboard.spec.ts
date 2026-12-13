import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let engineer1Id!: number;
let engineer2Id!: number;
let leaderId!: number;
let managerId!: number;
let bossId!: number;
let salesId!: number;
let periodId!: number;

let overdueTaskId!: number;
let acceptedTaskId!: number;
let pendingTaskId!: number;
let otherTaskId!: number;

const ENGINEER1 = 'db_engineer1';
const ENGINEER2 = 'db_engineer2';
const LEADER = 'db_leader';
const MANAGER = 'db_manager';
const BOSS = 'db_boss';
const SALES = 'db_sales';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function get(
  url: string,
  userId: number,
  username: string,
) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: { cookie: cookie(userId, username) },
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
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
  orgUnitId: number,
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
  status: string;
  dueDate: string;
  priority?: string;
  points?: number;
}): Promise<number> {
  const taskNo = `DS-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, $4, $5, $6,
        '2026-12-01', $7, 1, 0, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      options.ownerId,
      options.points ?? 10,
      options.priority ?? 'P2',
      options.status,
      options.dueDate,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['workbench.view', 'team_plan.view', 'points.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all');
  const salesRole = await seedRole('sales_ops', 'related');
  for (const roleId of [engineerRole, leaderRole, managerRole, bossRole, salesRole]) {
    await grant(roleId, 'workbench.view');
    await grant(roleId, 'points.view');
  }
  for (const roleId of [leaderRole, managerRole, bossRole]) {
    await grant(roleId, 'team_plan.view');
  }

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '工作台测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;
  const group1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '工作台一组', $1) RETURNING id`,
    [teamId],
  );
  const group2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '工作台二组', $1) RETURNING id`,
    [teamId],
  );

  engineer1Id = await insertUser(ENGINEER1, engineerRole, group1.rows[0]!.id);
  engineer2Id = await insertUser(ENGINEER2, engineerRole, group2.rows[0]!.id);
  leaderId = await insertUser(LEADER, leaderRole, group1.rows[0]!.id);
  managerId = await insertUser(MANAGER, managerRole, teamId);
  bossId = await insertUser(BOSS, bossRole, teamId);
  salesId = await insertUser(SALES, salesRole, teamId);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  overdueTaskId = await insertTask({
    ownerId: engineer1Id,
    status: 'active',
    dueDate: '2026-12-05',
    priority: 'P2',
  });
  acceptedTaskId = await insertTask({
    ownerId: engineer1Id,
    status: 'accepted',
    dueDate: '2026-12-10',
    priority: 'P1',
    points: 10,
  });
  pendingTaskId = await insertTask({
    ownerId: engineer1Id,
    status: 'pending',
    dueDate: '2026-12-20',
    priority: 'P0',
    points: 5,
  });
  otherTaskId = await insertTask({
    ownerId: engineer2Id,
    status: 'active',
    dueDate: '2026-12-15',
  });

  await db.pool.query(
    `INSERT INTO acceptance (task_id, reviewer_id, result, mode, decided_at)
     VALUES ($1, $2, 'pass', 'full', '2026-12-10T10:00:00Z')`,
    [acceptedTaskId, managerId],
  );
  await db.pool.query(
    `INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
     VALUES ($1, '2026-12', 5, 4)`,
    [overdueTaskId],
  );
  await db.pool.query(
    `INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
     VALUES ($1, '2026-12', 3, 2)`,
    [otherTaskId],
  );

  await db.pool.query(
    `INSERT INTO support_ticket
       (ticket_no, customer, issue, submitter_id, priority, tier, status)
     VALUES ('DS-SUP-1', '客户 A', '问题', $1, 'P2', 'S1', 'PENDING_DEV_ACCEPT')`,
    [salesId],
  );
  await db.pool.query(
    `INSERT INTO content_demand
       (demand_no, title, kind, submitter_id, status)
     VALUES ('DS-CON-1', '内容需求', 'ARTICLE', $1, 'UNDER_REVIEW')`,
    [salesId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('dashboard metrics', () => {
  it('工程师/经理/BOSS 返回四张指标卡', async () => {
    const engineer = await get('/api/dashboard/metrics?month=2026-12', engineer1Id, ENGINEER1);
    expect(engineer.statusCode).toBe(200);
    const e = engineer.json<{ role: string; cards: Record<string, number> }>();
    expect(e.role).toBe('engineer');
    expect(Object.keys(e.cards).sort()).toEqual(
      ['completed', 'monthTasks', 'pendingAcceptance', 'points'].sort(),
    );
    expect(e.cards).toMatchObject({
      monthTasks: 3,
      completed: 1,
      points: 10,
      pendingAcceptance: 1,
    });

    const manager = await get('/api/dashboard/metrics?month=2026-12', managerId, MANAGER);
    const m = manager.json<{ role: string; cards: Record<string, number> }>();
    expect(m.role).toBe('manager');
    expect(m.cards).toMatchObject({
      teamTasks: 4,
      completionRate: 25,
      pendingAcceptance: 1,
    });

    const boss = await get('/api/dashboard/metrics?month=2026-12', bossId, BOSS);
    const b = boss.json<{ role: string; cards: Record<string, number> }>();
    expect(b.role).toBe('boss');
    expect(b.cards).toMatchObject({
      companyTasks: 4,
      completionRate: 25,
      pendingAcceptance: 1,
    });
  });
});

describe('dashboard sales redaction', () => {
  it('销售指标卡只含支持单/内容需求，不含分数/验收/结算字段', async () => {
    const metrics = await get('/api/dashboard/metrics?month=2026-12', salesId, SALES);
    expect(metrics.statusCode).toBe(200);
    const body = metrics.json<{ role: string; cards: Record<string, number> }>();
    expect(body.role).toBe('sales_ops');
    expect(Object.keys(body.cards).sort()).toEqual(
      ['supportTickets', 'pendingConfirm', 'contentDemands', 'pendingProcess'].sort(),
    );
    expect(body.cards).toMatchObject({
      supportTickets: 1,
      pendingConfirm: 1,
      contentDemands: 1,
      pendingProcess: 1,
    });

    const serialized = JSON.stringify(body).toLowerCase();
    expect(serialized).not.toContain('points');
    expect(serialized).not.toContain('acceptance');
    expect(serialized).not.toContain('settlement');

    const tasks = await get('/api/dashboard/tasks?month=2026-12', salesId, SALES);
    expect(tasks.statusCode).toBe(200);
    const tasksSerialized = JSON.stringify(tasks.json()).toLowerCase();
    expect(tasksSerialized).not.toContain('points');
    expect(tasksSerialized).not.toContain('acceptance');
    expect(tasksSerialized).not.toContain('settlement');
  });
});

describe('team load scope', () => {
  it('组长本组、经理团队、BOSS 全部；工程师/销售 403', async () => {
    const leader = await get('/api/dashboard/team-load?month=2026-12', leaderId, LEADER);
    expect(leader.statusCode).toBe(200);
    const leaderIds = leader.json<Array<{ user_id: number }>>().map((row) => row.user_id);
    expect(leaderIds).toContain(engineer1Id);
    expect(leaderIds).not.toContain(engineer2Id);

    const manager = await get('/api/dashboard/team-load?month=2026-12', managerId, MANAGER);
    const managerIds = manager.json<Array<{ user_id: number }>>().map((row) => row.user_id);
    expect(managerIds).toContain(engineer1Id);
    expect(managerIds).toContain(engineer2Id);

    const boss = await get('/api/dashboard/team-load?month=2026-12', bossId, BOSS);
    expect(boss.statusCode).toBe(200);
    expect(boss.json<unknown[]>().length).toBeGreaterThanOrEqual(managerIds.length);

    const engineer = await get('/api/dashboard/team-load?month=2026-12', engineer1Id, ENGINEER1);
    expect(engineer.statusCode).toBe(403);

    const sales = await get('/api/dashboard/team-load?month=2026-12', salesId, SALES);
    expect(sales.statusCode).toBe(403);
  });
});

describe('dashboard tasks', () => {
  it('默认按逾期→截止日→优先级排序，并按数据范围过滤', async () => {
    const res = await get(
      '/api/dashboard/tasks?month=2026-12&page=1&pageSize=10',
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(200);
    const items = res.json<{ items: Array<{ id: number; due_date: string }> }>().items;
    expect(items).toHaveLength(4);
    expect(items[0]?.id).toBe(overdueTaskId);
    expect(items.map((item) => item.id)).toContain(pendingTaskId);
    const restDue = items.slice(1).map((item) => item.due_date);
    expect([...restDue].sort()).toEqual(restDue);

    const engineer = await get(
      '/api/dashboard/tasks?month=2026-12&page=1&pageSize=10',
      engineer1Id,
      ENGINEER1,
    );
    const own = engineer.json<{ items: Array<{ owner_id: number }> }>().items;
    expect(own).toHaveLength(3);
    expect(own.every((item) => item.owner_id === engineer1Id)).toBe(true);

    const other = await get(
      '/api/dashboard/tasks?month=2026-12&page=1&pageSize=10',
      engineer2Id,
      ENGINEER2,
    );
    const otherItems = other.json<{ items: Array<{ id: number }> }>().items;
    expect(otherItems).toHaveLength(1);
    expect(otherItems[0]?.id).toBe(otherTaskId);
  });
});
