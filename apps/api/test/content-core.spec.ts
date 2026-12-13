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

let sales1Id!: number;
let sales2Id!: number;
let managerId!: number;
let bossId!: number;

const SALES1 = 'content_sales1';
const SALES2 = 'content_sales2';
const MANAGER = 'content_manager';
const BOSS = 'content_boss';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST' | 'PATCH',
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

async function createDemand(
  userId: number,
  username: string,
  title: string,
): Promise<{ id: number; status: string; refs: string[] }> {
  const res = await inject('POST', '/api/content', userId, username, {
    title,
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: ['https://example.com/a'],
    format: '图文',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number; status: string; refs: string[] }>();
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'content.request.create',
    'content.request.view',
    'content.request.review',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }
  const salesRole = await seedRole('sales_ops', 'related');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all');
  for (const roleId of [salesRole, managerRole, bossRole]) {
    await grant(roleId, 'content.request.create');
    await grant(roleId, 'content.request.view');
  }
  await grant(salesRole, 'content.request.review');
  await grant(managerRole, 'content.request.review');
  await grant(bossRole, 'content.request.review');

  sales1Id = await insertUser(SALES1, salesRole);
  sales2Id = await insertUser(SALES2, salesRole);
  managerId = await insertUser(MANAGER, managerRole);
  bossId = await insertUser(BOSS, bossRole);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('content submit', () => {
  it('销售提交、评估前修改与撤回', async () => {
    const demand = await createDemand(sales1Id, SALES1, '内容需求一');
    expect(demand.status).toBe('submitted');
    expect(demand.refs).toEqual(['https://example.com/a']);

    const detail = await inject(
      'GET',
      `/api/content/${demand.id}`,
      sales1Id,
      SALES1,
    );
    expect(detail.statusCode).toBe(200);
    expect(detail.json<{ title: string; kind: string }>()).toMatchObject({
      title: '内容需求一',
      kind: 'ARTICLE',
    });

    const patched = await inject(
      'PATCH',
      `/api/content/${demand.id}`,
      sales1Id,
      SALES1,
      { title: '内容需求一（改）' },
    );
    expect(patched.statusCode).toBe(200);
    expect(patched.json<{ title: string }>().title).toBe('内容需求一（改）');

    const withdrawn = await inject(
      'POST',
      `/api/content/${demand.id}/withdraw`,
      sales1Id,
      SALES1,
    );
    expect(withdrawn.statusCode).toBe(200);
    expect(withdrawn.json<{ status: string }>().status).toBe('withdrawn');
  });
});

describe('content permissions', () => {
  it('提交人不能评估自己的需求', async () => {
    const demand = await createDemand(sales1Id, SALES1, '自审需求');
    const res = await inject(
      'POST',
      `/api/content/${demand.id}/review`,
      sales1Id,
      SALES1,
      { result: 'approve', reason: '通过' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_SELF_REVIEW');
  });

  it('无评估权限返回 403', async () => {
    const demand = await createDemand(sales1Id, SALES1, '无权限评估');
    const noReviewRole = await seedRole('no_review_content', 'self');
    await grant(noReviewRole, 'content.request.view');
    const userId = await insertUser('content_noreview', noReviewRole);
    const res = await inject(
      'POST',
      `/api/content/${demand.id}/review`,
      userId,
      'content_noreview',
      { result: 'approve', reason: '通过' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('self 只看自己，all 看全部', async () => {
    await createDemand(sales2Id, SALES2, '销售二需求');
    const self = await inject('GET', '/api/content', sales1Id, SALES1);
    expect(self.statusCode).toBe(200);
    const selfItems = self.json<{ items: Array<{ submitterId: number }> }>().items;
    expect(selfItems.every((item) => item.submitterId === sales1Id)).toBe(true);

    const all = await inject('GET', '/api/content', bossId, BOSS);
    const allItems = all.json<{ items: Array<{ submitterId: number }> }>().items;
    const submitters = new Set(allItems.map((item) => item.submitterId));
    expect(submitters.has(sales1Id)).toBe(true);
    expect(submitters.has(sales2Id)).toBe(true);
  });
});

describe('content review', () => {
  it('通过入池并写事件与审计，拒绝可追溯', async () => {
    const approved = await createDemand(sales1Id, SALES1, '待通过需求');
    const pass = await inject(
      'POST',
      `/api/content/${approved.id}/review`,
      managerId,
      MANAGER,
      { result: 'approve', reason: '内容合适' },
    );
    expect(pass.statusCode).toBe(200);
    expect(pass.json<{ status: string }>().status).toBe('pooled');

    const events = await db.pool.query<{
      from_status: string;
      to_status: string;
      comment: string;
    }>(
      `SELECT from_status, to_status, comment FROM content_demand_event
        WHERE demand_id = $1 ORDER BY id DESC LIMIT 1`,
      [approved.id],
    );
    expect(events.rows[0]).toMatchObject({
      from_status: 'SUBMITTED',
      to_status: 'POOLED',
    });
    expect(events.rows[0]?.comment).toContain('内容合适');

    const audit = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM audit_log
        WHERE target_type = 'content_demand' AND target_id = $1
          AND action = 'content.review'`,
      [String(approved.id)],
    );
    expect(audit.rows[0]?.count).toBe(1);

    const rejected = await createDemand(sales1Id, SALES1, '待拒绝需求');
    const reject = await inject(
      'POST',
      `/api/content/${rejected.id}/review`,
      managerId,
      MANAGER,
      { result: 'reject', reason: '受众不清' },
    );
    expect(reject.statusCode).toBe(200);
    expect(reject.json<{ status: string }>().status).toBe('rejected');
  });
});
