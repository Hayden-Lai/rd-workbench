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

let leader1Id!: number;
let e1Id!: number;
let e2Id!: number;
let mgrId!: number;
let s1Id!: number;
let xId!: number;
let bossId!: number;
let relId!: number;
let managerNoOrgId!: number;
let groupNoOrgId!: number;

let d1 = 0;
let d2 = 0;
let d3 = 0;
let d4 = 0;
let d5 = 0;

const LEADER1 = 'scope_leader1';
const E1 = 'scope_e1';
const E2 = 'scope_e2';
const MGR = 'scope_mgr';
const S1 = 'scope_s1';
const X = 'scope_x';
const BOSS = 'scope_boss';
const REL = 'scope_rel';
const MANAGER_NOORG = 'scope_manager_noorg';
const GROUP_NOORG = 'scope_group_noorg';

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

async function createDemand(
  userId: number,
  username: string,
  title: string,
): Promise<number> {
  const res = await inject('POST', '/api/content', userId, username, {
    title,
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number }>().id;
}

async function listIds(userId: number, username: string): Promise<number[]> {
  const res = await inject('GET', '/api/content', userId, username);
  expect(res.statusCode).toBe(200);
  return res
    .json<{ items: Array<{ id: number }> }>()
    .items.map((item) => item.id)
    .sort((a, b) => a - b);
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'content.request.create',
    'content.request.view',
    'content.request.assign',
    'content.request.review',
    'content.request.claim',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const leaderRole = await seedRole('scope_group_leader', 'group');
  const selfRole = await seedRole('scope_engineer', 'self');
  const managerRole = await seedRole('scope_manager', 'team');
  const salesRole = await seedRole('scope_sales', 'self');
  const bossRole = await seedRole('scope_boss', 'all');
  const relatedRole = await seedRole('scope_sales_rel', 'related');

  for (const roleId of [leaderRole, selfRole, managerRole, salesRole, bossRole]) {
    await grant(roleId, 'content.request.create');
    await grant(roleId, 'content.request.view');
  }
  await grant(relatedRole, 'content.request.view');
  await grant(leaderRole, 'content.request.assign');
  await grant(managerRole, 'content.request.review');
  await grant(selfRole, 'content.request.claim');

  const teamT = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('team', 'T', NULL) RETURNING id`,
  );
  const T = teamT.rows[0]!.id;
  const groupG1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', 'G1', $1) RETURNING id`,
    [T],
  );
  const G1 = groupG1.rows[0]!.id;
  const groupG2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', 'G2', $1) RETURNING id`,
    [T],
  );
  const G2 = groupG2.rows[0]!.id;
  const teamT2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('team', 'T2', NULL) RETURNING id`,
  );
  const T2 = teamT2.rows[0]!.id;

  leader1Id = await insertUser(LEADER1, leaderRole, G1);
  e1Id = await insertUser(E1, selfRole, G1);
  e2Id = await insertUser(E2, selfRole, G2);
  mgrId = await insertUser(MGR, managerRole, T);
  s1Id = await insertUser(S1, salesRole, null);
  xId = await insertUser(X, selfRole, T2);
  bossId = await insertUser(BOSS, bossRole, null);
  relId = await insertUser(REL, relatedRole, G2);
  managerNoOrgId = await insertUser(MANAGER_NOORG, managerRole, null);
  groupNoOrgId = await insertUser(GROUP_NOORG, leaderRole, null);

  d1 = await createDemand(e1Id, E1, '范围需求 d1');
  d2 = await createDemand(e2Id, E2, '范围需求 d2');
  d3 = await createDemand(s1Id, S1, '范围需求 d3');
  await db.pool.query(
    `UPDATE content_demand SET claimer_id = $2 WHERE id = $1`,
    [d3, e1Id],
  );
  d4 = await createDemand(xId, X, '范围需求 d4');
  d5 = await createDemand(s1Id, S1, '范围需求 d5');
  await db.pool.query(
    `UPDATE content_demand SET collaborator_id = $2 WHERE id = $1`,
    [d5, relId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('content scope', () => {
  it('leader1 组范围只看到组内提交或处理的需求', async () => {
    const ids = await listIds(leader1Id, LEADER1);
    expect(ids).toEqual([d1, d3].sort((a, b) => a - b));
  });

  it('mgr 团队范围看到 T 下属成员提交或协作的需求', async () => {
    const ids = await listIds(mgrId, MGR);
    expect(ids).toEqual([d1, d2, d3, d5].sort((a, b) => a - b));
  });

  it('self/related 范围按提出人、处理人、协作人过滤', async () => {
    expect(await listIds(e1Id, E1)).toEqual([d1, d3].sort((a, b) => a - b));
    expect(await listIds(e2Id, E2)).toEqual([d2]);
    expect(await listIds(s1Id, S1)).toEqual([d3, d5].sort((a, b) => a - b));
    expect(await listIds(relId, REL)).toEqual([d5]);
    expect(await listIds(xId, X)).toEqual([d4]);
    expect(await listIds(bossId, BOSS)).toEqual(
      [d1, d2, d3, d4, d5].sort((a, b) => a - b),
    );
  });

  it('越范围单条详情返回 404', async () => {
    const res = await inject('GET', `/api/content/${d2}`, leader1Id, LEADER1);
    expect(res.statusCode).toBe(404);
  });

  it('越范围单条写操作返回 404', async () => {
    const res = await inject(
      'POST',
      `/api/content/${d2}/assign`,
      leader1Id,
      LEADER1,
      { assigneeId: leader1Id },
    );
    expect(res.statusCode).toBe(404);
  });

  it('范围内处理人可查看详情', async () => {
    const res = await inject('GET', `/api/content/${d3}`, e1Id, E1);
    expect(res.statusCode).toBe(200);
  });

  it('团队范围越权详情返回 404', async () => {
    const res = await inject('GET', `/api/content/${d4}`, mgrId, MGR);
    expect(res.statusCode).toBe(404);
  });

  it('工作队列例外：无 org 评审人可评估 SUBMITTED，之后详情与重复评审越范围 404', async () => {
    const demandId = await createDemand(e2Id, E2, '无组织评审队列需求');
    const review = await inject(
      'POST',
      `/api/content/${demandId}/review`,
      managerNoOrgId,
      MANAGER_NOORG,
      { result: 'approve', reason: '可入池' },
    );
    expect(review.statusCode).toBe(200);

    const detail = await inject(
      'GET',
      `/api/content/${demandId}`,
      managerNoOrgId,
      MANAGER_NOORG,
    );
    expect(detail.statusCode).toBe(404);

    const reviewAgain = await inject(
      'POST',
      `/api/content/${demandId}/review`,
      managerNoOrgId,
      MANAGER_NOORG,
      { result: 'approve', reason: '重复评估' },
    );
    expect(reviewAgain.statusCode).toBe(404);
  });

  it('工作队列例外：已被他人认领的范围外需求对无 org 评审人 404', async () => {
    const demandId = await createDemand(e2Id, E2, '认领后越权限需求');
    const approve = await inject(
      'POST',
      `/api/content/${demandId}/review`,
      managerNoOrgId,
      MANAGER_NOORG,
      { result: 'approve', reason: '可入池' },
    );
    expect(approve.statusCode).toBe(200);

    const claim = await inject(
      'POST',
      `/api/content/${demandId}/claim`,
      e1Id,
      E1,
    );
    expect(claim.statusCode).toBe(200);

    const detail = await inject(
      'GET',
      `/api/content/${demandId}`,
      managerNoOrgId,
      MANAGER_NOORG,
    );
    expect(detail.statusCode).toBe(404);

    const reviewAgain = await inject(
      'POST',
      `/api/content/${demandId}/review`,
      managerNoOrgId,
      MANAGER_NOORG,
      { result: 'approve', reason: '越权限评估' },
    );
    expect(reviewAgain.statusCode).toBe(404);
  });

  it('self 范围工程师可认领 POOLED，不能认领范围外已认领需求', async () => {
    const demandId = await createDemand(e2Id, E2, '工程师认领队列需求');
    const approve = await inject(
      'POST',
      `/api/content/${demandId}/review`,
      managerNoOrgId,
      MANAGER_NOORG,
      { result: 'approve', reason: '可入池' },
    );
    expect(approve.statusCode).toBe(200);

    const claim = await inject(
      'POST',
      `/api/content/${demandId}/claim`,
      e1Id,
      E1,
    );
    expect(claim.statusCode).toBe(200);

    const outOfScopeClaim = await inject(
      'POST',
      `/api/content/${demandId}/claim`,
      xId,
      X,
    );
    expect(outOfScopeClaim.statusCode).toBe(404);
  });

  it('空成员集合的 group 范围列表退化为 self', async () => {
    const ownDemandId = await createDemand(
      groupNoOrgId,
      GROUP_NOORG,
      '空组织组自我需求',
    );
    const ids = await listIds(groupNoOrgId, GROUP_NOORG);
    expect(ids).toEqual([ownDemandId]);
  });
});
