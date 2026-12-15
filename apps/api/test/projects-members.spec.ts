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

let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let eEId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'pm2_boss';
const MANAGER = 'pm2_manager';
const GROUP_LEADER = 'pm2_group_leader';
const EA = 'pm2_ea';
const EB = 'pm2_eb';
const EC = 'pm2_ec';
const ED = 'pm2_ed';
const EE = 'pm2_ee';
const SALES = 'pm2_sales';
const OTHER_PM = 'pm2_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
  method: 'GET' | 'POST' | 'DELETE',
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
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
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

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId?: number,
): Promise<number> {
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
  if (orgUnitId !== undefined) {
    await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
      orgUnitId,
      id,
    ]);
  }
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
  startDate: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-M-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      startDate,
      progress,
      periodId,
    ],
  );
  return result.rows[0]!.id;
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
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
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
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, group1Id);
  eAId = await insertUser(EA, engineerRole, group1Id);
  eBId = await insertUser(EB, engineerRole, group1Id);
  eCId = await insertUser(EC, engineerRole, group2Id);
  eDId = await insertUser(ED, engineerRole, group2Id);
  eEId = await insertUser(EE, engineerRole, group2Id);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole, group2Id);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-101', '项目成员管理测试P1', 'P1', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-102', '项目成员管理测试P2', 'P2', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-103', '项目成员管理测试P3', 'P3', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-104', '项目成员管理测试P4', 'P4', 'M', 'P2', 'completed', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p4Id = p4Result.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'observer')`,
    [p1Id, eCId],
  );

  await insertTask(p1Id, eBId, 20, 'active', 50, '2025-01-01');
  await insertTask(p1Id, eCId, 15, 'accepted', 0, '2025-01-02');
  await insertTask(p1Id, eAId, 5, 'cancelled', 0, '2025-01-03');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects members', () => {
  it('member-options 不含 sales、含 eA', async () => {
    const res = await call(
      'GET',
      '/api/projects/member-options',
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number; display_name: string }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).not.toContain(salesId);
    expect(ids).toContain(eAId);
  });

  it('options：eA 是 P1 的 PM 时含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toContain(p1Id);
  });

  it('options：eC 为 observer 时不含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eCId, EC);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p1Id);
  });

  it('options：paused 项目不含', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p3Id);
  });

  it('options：manager 含全部 active', async () => {
    const res = await call('GET', '/api/projects/options', managerId, MANAGER);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).toContain(p1Id);
    expect(ids).toContain(p2Id);
  });

  it('PM eA 加 eE → 201', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(201);
    const body = res.json<{ members: Array<{ user_id: number }> }>();
    expect(body.members.map((member) => member.user_id)).toContain(eEId);
  });

  it('重复加 → 409', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('加 sales → 400', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: salesId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('eB（普通成员）加人 → 403', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eBId,
      EB,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD（非成员）加人 → 404', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eDId,
      ED,
      { user_id: eCId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('删除 PM → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eAId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除有 active 任务的成员 → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eBId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除只有 accepted 任务的成员 → 204', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eCId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(204);
  });

  it('删除非成员 → 404', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eDId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：成员看到 fixed_points 数字', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eBId, EB);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(typeof first.fixed_points).toBe('number');
  });

  it('tasks：组长（只读）看到 null', async () => {
    const res = await call(
      'GET',
      `/api/projects/${p1Id}/tasks`,
      groupLeaderId,
      GROUP_LEADER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(first.fixed_points).toBeNull();
  });

  it('tasks：eD → 404', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eDId, ED);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：sales → 403', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, salesId, SALES);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('completed 项目加成员 → 422', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p4Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});

