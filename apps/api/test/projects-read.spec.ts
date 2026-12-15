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

let bossId!: number;
let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'proj_boss';
const MANAGER = 'proj_manager';
const GROUP_LEADER = 'proj_group_leader';
const EA = 'proj_ea';
const EB = 'proj_eb';
const EC = 'proj_ec';
const ED = 'proj_ed';
const SALES = 'proj_sales';
const OTHER_PM = 'proj_other_pm';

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

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, ownerId, projectId, fixedPoints, status, progress, periodId],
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

  bossId = await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eCId = await insertUser(EC, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole);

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
    eCId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    otherPmId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-001', '研发工作台', '研发工作台项目', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-002', '网关项目', '网关项目', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, deleted_at)
     VALUES
       ('PRJ-003', '已删除项目', '已删除项目', 'M', 'P2', 'active', $1, $1, '[]'::jsonb, CURRENT_TIMESTAMP)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-004', '进度算例二', '进度算例二项目', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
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

  // P1 进度算例 1
  await insertTask(p1Id, eAId, 20, 'accepted', 0);
  await insertTask(p1Id, eAId, 10, 'active', 50);
  await insertTask(p1Id, eAId, 5, 'cancelled', 0);

  // P4 进度算例 2
  await insertTask(p4Id, eAId, 20, 'accepted', 0);
  await insertTask(p4Id, eAId, 10, 'active', 50);
  await insertTask(p4Id, eAId, 5, 'cancelled', 0);
  await insertTask(p4Id, eAId, 5, 'rejected', 0);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects read', () => {
  it('sales 访问项目列表返回 403', async () => {
    const res = await get(salesId, SALES, '/api/projects');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales 访问项目详情返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员列表不含 P1', async () => {
    const res = await get(eDId, ED, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.some((item) => item.id === p1Id)).toBe(false);
  });

  it('eD 非成员访问 P1 详情返回 404', async () => {
    const res = await get(eDId, ED, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 为 PM 时 can_manage=true', async () => {
    const res = await get(eAId, EA, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(true);
    expect(body.show_points).toBe(true);
  });

  it('eB 普通成员 can_manage=false、show_points=true', async () => {
    const res = await get(eBId, EB, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(true);
  });

  it('eC observer show_points=false', async () => {
    const res = await get(eCId, EC, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(false);
  });

  it('组长看得到 eA 的项目且 can_manage=false、show_points=false', async () => {
    const listRes = await get(groupLeaderId, GROUP_LEADER, '/api/projects');
    expect(listRes.statusCode).toBe(200);
    const listBody = listRes.json<{ items: Array<{ id: number }> }>();
    expect(listBody.items.some((item) => item.id === p1Id)).toBe(true);

    const detailRes = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}`,
    );
    expect(detailRes.statusCode).toBe(200);
    const body = detailRes.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(false);
  });

  it('manager 看全部项目', async () => {
    const res = await get(managerId, MANAGER, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([p1Id, p2Id]),
    );
  });

  it('boss 看全部项目', async () => {
    const res = await get(bossId, BOSS, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([p1Id, p2Id]),
    );
  });

  it('软删项目所有人 404', async () => {
    const res = await get(eAId, EA, `/api/projects/${p3Id}`);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled', async () => {
    const res = await get(eAId, EA, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      progress: number;
      task_total: number;
      task_accepted: number;
    }>();
    expect(body.progress).toBe(83);
    expect(body.task_total).toBe(2);
    expect(body.task_accepted).toBe(1);
  });

  it('进度算例 2：再加 5 分 rejected', async () => {
    const res = await get(eAId, EA, `/api/projects/${p4Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      progress: number;
      task_total: number;
      task_accepted: number;
    }>();
    expect(body.progress).toBe(71);
    expect(body.task_total).toBe(3);
    expect(body.task_accepted).toBe(1);
  });

  it('keyword 按 code 筛选', async () => {
    const res = await get(
      managerId,
      MANAGER,
      `/api/projects?keyword=${encodeURIComponent('PRJ-001')}`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('keyword 按 name 筛选', async () => {
    const res = await get(
      managerId,
      MANAGER,
      `/api/projects?keyword=${encodeURIComponent('研发')}`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('status 筛选', async () => {
    const res = await get(managerId, MANAGER, '/api/projects?status=active');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('非法 status 返回 400', async () => {
    const res = await get(managerId, MANAGER, '/api/projects?status=invalid');
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('非法 id 返回 400', async () => {
    const res = await get(managerId, MANAGER, '/api/projects/abc');
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});
