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

let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eDId!: number;
let salesId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let p5Id!: number;
let periodId!: number;

const BOSS = 'status_boss';
const MANAGER = 'status_manager';
const GROUP_LEADER = 'status_group_leader';
const EA = 'status_ea';
const EB = 'status_eb';
const ED = 'status_ed';
const SALES = 'status_sales';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function get(userId: number, username: string, url: string) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: {
      cookie: cookie(userId, username),
    },
  });
}

async function post(
  userId: number,
  username: string,
  url: string,
  payload?: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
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

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertProject(
  code: string,
  name: string,
  status: string,
  pmId: number,
  deliverablesJson: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ($1, $2, '项目描述', 'M', 'P2', $3, $4, $4, $5::jsonb)
     RETURNING id`,
    [code, name, status, pmId, deliverablesJson],
  );
  return result.rows[0]!.id;
}

let taskSeq = 0;

async function insertTask(projectId: number, status: string): Promise<number> {
  taskSeq += 1;
  const taskNo = `STA-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, eAId, projectId, 10, status, status === 'active' ? 50 : 100, periodId],
  );
  return result.rows[0]!.id;
}

function firstItem<T>(items: T[]): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error('期望列表至少包含一个元素');
  }
  return first;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  await insertUser(BOSS, bossRole);
  await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    groupLeaderId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eAId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eBId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const deliverablesAllDone = '[{"text":"需求文档","done":true}]';
  const deliverablesOneUndone = '[{"text":"接口文档","done":false}]';

  p1Id = await insertProject('PRJ-A1', '项目P1', 'active', eAId, deliverablesAllDone);
  p2Id = await insertProject('PRJ-A2', '项目P2', 'active', eAId, deliverablesAllDone);
  p3Id = await insertProject('PRJ-A3', '项目P3', 'active', eAId, deliverablesOneUndone);
  p4Id = await insertProject('PRJ-A4', '项目P4', 'completed', eAId, '[]');
  p5Id = await insertProject('PRJ-A5', '项目P5', 'active', eAId, deliverablesAllDone);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );

  await insertTask(p1Id, 'accepted');
  await insertTask(p3Id, 'accepted');
  await insertTask(p5Id, 'active');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status a', () => {
  it('无任务项目 complete 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p2Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('项目没有任务');
  });

  it('有 active 任务 complete 返回 422 且文案含 1 个任务未验收', async () => {
    const res = await post(eAId, EA, `/api/projects/${p5Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('1 个任务未验收');
  });

  it('任务全 accepted 但 deliverables 有未勾选返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p3Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('交付 DoD 还有 1 项未勾选');
  });

  it('active 项目 reopen 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/reopen`, {
      reason: '测试',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('只有已完成的项目可以重开');
  });

  it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/complete`, {
      reason: '所有任务已完成',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('completed');

    const logsRes = await get(eAId, EA, `/api/projects/${p1Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
  });

  it('eB 普通成员 complete 返回 403', async () => {
    const res = await post(eBId, EB, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员 complete 返回 404', async () => {
    const res = await post(eDId, ED, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('completed 项目 reopen 不带 reason 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`);
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`, {
      reason: '有任务被申诉推翻',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('active');

    const logsRes = await get(eAId, EA, `/api/projects/${p4Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string; reason: string }>;
    }>();
    expect(logs.items.length).toBeGreaterThanOrEqual(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('completed');
    expect(first.to_status).toBe('active');
    expect(first.reason).toBe('有任务被申诉推翻');
  });

  it('sales status-logs 返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}/status-logs`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长只读可以读 status-logs', async () => {
    const res = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}/status-logs`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<Record<string, unknown>> }>();
    expect(Array.isArray(body.items)).toBe(true);
  });
});
