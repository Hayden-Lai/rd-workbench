import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { isWorkday } from '@rdw/shared';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let salesId!: number;
let engineerId!: number;
let engineer2Id!: number;
let managerId!: number;
let outsiderId!: number;

const SALES = 'flow_sales';
const ENGINEER = 'flow_engineer';
const ENGINEER2 = 'flow_engineer2';
const MANAGER = 'flow_manager';
const OUTSIDER = 'flow_outsider';
const MONTH = new Date().toISOString().slice(0, 7);

function workdaysAgo(days: number): string {
  const date = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  let count = 0;
  while (count < days) {
    date.setUTCDate(date.getUTCDate() - 1);
    if (isWorkday(date.toISOString().slice(0, 10), [], [])) {
      count += 1;
    }
  }
  return date.toISOString().slice(0, 10);
}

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
  orgUnitId: number | null = null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version, org_unit_id)
     VALUES ($1, $1, 'hash', 'active', $2, 0, $3)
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

async function createApprovedDemand(title: string): Promise<number> {
  const created = await inject('POST', '/api/content', salesId, SALES, {
    title,
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
  });
  expect(created.statusCode).toBe(201);
  const id = created.json<{ id: number }>().id;
  const reviewed = await inject(
    'POST',
    `/api/content/${id}/review`,
    managerId,
    MANAGER,
    { result: 'approve', reason: '可入池' },
  );
  expect(reviewed.statusCode).toBe(200);
  return id;
}

async function claimDemand(
  id: number,
  userId: number,
  username: string,
): Promise<void> {
  const res = await inject('POST', `/api/content/${id}/claim`, userId, username);
  expect(res.statusCode).toBe(200);
}

async function startDemand(
  id: number,
  userId: number,
  username: string,
): Promise<void> {
  const res = await inject('POST', `/api/content/${id}/start`, userId, username);
  expect(res.statusCode).toBe(200);
}

async function submitDemand(
  id: number,
  userId: number,
  username: string,
): Promise<void> {
  const res = await inject('POST', `/api/content/${id}/submit`, userId, username, {
    evidence: '初稿完成',
  });
  expect(res.statusCode).toBe(200);
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'content.request.create',
    'content.request.view',
    'content.request.claim',
    'content.request.assign',
    'content.request.review',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }
  const salesRole = await seedRole('sales_ops', 'related');
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');
  const outsiderRole = await seedRole('viewer', 'self');
  await grant(salesRole, 'content.request.create');
  await grant(salesRole, 'content.request.view');
  await grant(engineerRole, 'content.request.view');
  await grant(engineerRole, 'content.request.claim');
  await grant(managerRole, 'content.request.view');
  await grant(managerRole, 'content.request.review');
  await grant(managerRole, 'content.request.assign');
  await grant(managerRole, 'content.request.claim');
  await grant(outsiderRole, 'content.request.view');

  const teamInsert = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('team', '内容测试组', NULL) RETURNING id`,
  );
  const teamId = teamInsert.rows[0]!.id;

  salesId = await insertUser(SALES, salesRole, teamId);
  engineerId = await insertUser(ENGINEER, engineerRole);
  engineer2Id = await insertUser(ENGINEER2, engineerRole);
  managerId = await insertUser(MANAGER, managerRole, teamId);
  outsiderId = await insertUser(OUTSIDER, outsiderRole);

  await db.pool.query(
    `INSERT INTO period (month, status) VALUES ($1, 'active')`,
    [MONTH],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('content claim race', () => {
  it('两个并发认领仅一人成功', async () => {
    const demandId = await createApprovedDemand('并发认领需求');
    const [first, second] = await Promise.all([
      inject('POST', `/api/content/${demandId}/claim`, engineerId, ENGINEER),
      inject('POST', `/api/content/${demandId}/claim`, engineer2Id, ENGINEER2),
    ]);
    const codes = [first.statusCode, second.statusCode].sort();
    expect(codes).toEqual([200, 409]);

    const row = await db.pool.query<{ claimer_id: number }>(
      `SELECT claimer_id FROM content_demand WHERE id = $1`,
      [demandId],
    );
    expect([engineerId, engineer2Id]).toContain(row.rows[0]?.claimer_id);

    const audit = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM audit_log
        WHERE target_type = 'content_demand' AND target_id = $1
          AND action = 'content.claim'`,
      [String(demandId)],
    );
    expect(audit.rows[0]?.count).toBe(1);
  });
});

describe('content scoring', () => {
  it('100% 生成 C 类任务并走验收发布确认', async () => {
    const demandId = await createApprovedDemand('单人内容需求');
    await claimDemand(demandId, engineerId, ENGINEER);
    await startDemand(demandId, engineerId, ENGINEER);
    await submitDemand(demandId, engineerId, ENGINEER);

    const tasks = await db.pool.query<{
      id: number;
      fixed_points: number;
      status: string;
      category: string;
    }>(
      `SELECT id, fixed_points, status, category FROM task
        WHERE source_type = 'content_demand' AND source_id = $1`,
      [demandId],
    );
    expect(tasks.rowCount).toBe(1);
    expect(tasks.rows[0]).toMatchObject({ category: 'C', fixed_points: 10 });

    const publishBlocked = await inject(
      'POST',
      `/api/content/${demandId}/publish`,
      engineerId,
      ENGINEER,
    );
    expect(publishBlocked.statusCode).toBe(422);

    await db.pool.query(`UPDATE task SET status = 'accepted' WHERE id = $1`, [
      tasks.rows[0]?.id,
    ]);
    const published = await inject(
      'POST',
      `/api/content/${demandId}/publish`,
      engineerId,
      ENGINEER,
    );
    expect(published.statusCode).toBe(200);
    expect(published.json<{ status: string }>().status).toBe('published');

    const confirmed = await inject(
      'POST',
      `/api/content/${demandId}/confirm`,
      salesId,
      SALES,
    );
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json<{ status: string }>().status).toBe('confirmed');
  });

  it('60/40 分成生成两条任务 6 分与 4 分', async () => {
    const demandId = await createApprovedDemand('合作内容需求');
    await db.pool.query(
      `UPDATE content_demand SET collaborator_id = $2, collaborator_share = 40 WHERE id = $1`,
      [demandId, engineer2Id],
    );
    await claimDemand(demandId, engineerId, ENGINEER);
    await startDemand(demandId, engineerId, ENGINEER);
    await submitDemand(demandId, engineerId, ENGINEER);

    const tasks = await db.pool.query<{ owner_id: number; fixed_points: number }>(
      `SELECT owner_id, fixed_points FROM task
        WHERE source_type = 'content_demand' AND source_id = $1
        ORDER BY fixed_points DESC`,
      [demandId],
    );
    expect(tasks.rowCount).toBe(2);
    expect(tasks.rows[0]).toMatchObject({ owner_id: engineerId, fixed_points: 6 });
    expect(tasks.rows[1]).toMatchObject({
      owner_id: engineer2Id,
      fixed_points: 4,
    });
  });

  it('非法分成比例拒绝', async () => {
    const demandId = await createApprovedDemand('非法分成需求');
    await db.pool.query(
      `UPDATE content_demand SET collaborator_id = $2, collaborator_share = 100 WHERE id = $1`,
      [demandId, engineer2Id],
    );
    await claimDemand(demandId, engineerId, ENGINEER);
    await startDemand(demandId, engineerId, ENGINEER);
    const res = await inject(
      'POST',
      `/api/content/${demandId}/submit`,
      engineerId,
      ENGINEER,
      { evidence: '初稿' },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});

describe('content overdue query', () => {
  it('2 与 5 个工作日超时查询返回正确列表', async () => {
    const threeDays = await createApprovedDemand('超时三天需求');
    const sixDays = await createApprovedDemand('超时六天需求');
    const threeAgo = workdaysAgo(3);
    const sixAgo = workdaysAgo(6);
    await db.pool.query(
      `UPDATE content_demand SET updated_at = $2::date + time '12:00' WHERE id = $1`,
      [threeDays, threeAgo],
    );
    await db.pool.query(
      `UPDATE content_demand SET updated_at = $2::date + time '12:00' WHERE id = $1`,
      [sixDays, sixAgo],
    );

    const review = await inject(
      'GET',
      '/api/content/overdue/review',
      managerId,
      MANAGER,
    );
    expect(review.statusCode).toBe(200);
    const reviewIds = review.json<Array<{ id: number }>>().map((item) => item.id);
    expect(reviewIds).toContain(threeDays);
    expect(reviewIds).toContain(sixDays);

    const upgrade = await inject(
      'GET',
      '/api/content/overdue/upgrade',
      managerId,
      MANAGER,
    );
    expect(upgrade.statusCode).toBe(200);
    const upgradeIds = upgrade.json<Array<{ id: number }>>().map((item) => item.id);
    expect(upgradeIds).toContain(sixDays);
    expect(upgradeIds).not.toContain(threeDays);
  });

  it('无权限与非法状态被拒绝', async () => {
    const demandId = await createApprovedDemand('权限测试需求');
    const forbidden = await inject(
      'POST',
      `/api/content/${demandId}/claim`,
      outsiderId,
      OUTSIDER,
    );
    expect(forbidden.statusCode).toBe(403);

    await claimDemand(demandId, engineerId, ENGINEER);
    const invalid = await inject(
      'POST',
      `/api/content/${demandId}/publish`,
      engineerId,
      ENGINEER,
    );
    expect(invalid.statusCode).toBe(422);
    expect(invalid.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});
