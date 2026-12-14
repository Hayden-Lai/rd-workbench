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

let salesId!: number;
let sales2Id!: number;
let engineerId!: number;
let engineer2Id!: number;
let managerId!: number;
let viewerId!: number;

const SALES = 'vis_sales';
const SALES2 = 'vis_sales2';
const ENGINEER = 'vis_engineer';
const ENGINEER2 = 'vis_engineer2';
const MANAGER = 'vis_manager';
const VIEWER = 'vis_viewer';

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

async function createTicket(
  userId: number,
  username: string,
): Promise<{ id: number; ticketNo: string; status: string }> {
  const res = await inject('POST', '/api/support/tickets', userId, username, {
    customer: '客户 A',
    model: 'M1',
    fw_version: '1.0.0',
    issue: '设备无法启动',
    repro: '上电后无反应',
    expected_at: '2026-12-20T10:00:00+08:00',
    contact: '张三 13800000000',
    priority: 'P1',
    tier: 'S2',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number; ticketNo: string; status: string }>();
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['support.create', 'support.view', 'support.claim']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const salesRole = await seedRole('sales_ops', 'related');
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');
  const viewerRole = await seedRole('support_viewer', 'self');

  for (const roleId of [salesRole, engineerRole, managerRole, viewerRole]) {
    await grant(roleId, 'support.view');
  }
  await grant(salesRole, 'support.create');
  await grant(engineerRole, 'support.claim');
  // 保留原有用例：manager 在旧规则下可看未领取池，现改为需具备 support.claim
  await grant(managerRole, 'support.claim');

  const salesTeam = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '销售团队') RETURNING id`,
  );
  const rdTeam = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '研发团队') RETURNING id`,
  );
  const salesTeamId = salesTeam.rows[0]!.id;
  const rdTeamId = rdTeam.rows[0]!.id;

  salesId = await insertUser(SALES, salesRole, salesTeamId);
  sales2Id = await insertUser(SALES2, salesRole, salesTeamId);
  engineerId = await insertUser(ENGINEER, engineerRole, rdTeamId);
  engineer2Id = await insertUser(ENGINEER2, engineerRole, rdTeamId);
  managerId = await insertUser(MANAGER, managerRole, rdTeamId);
  viewerId = await insertUser(VIEWER, viewerRole, rdTeamId);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support visibility', () => {
  it('销售提单后研发与同团队可见，无关研发与其他销售 404', async () => {
    const ticket = await createTicket(salesId, SALES);

    // ① team 范围经理详情 200、列表含该单
    const managerGet = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      managerId,
      MANAGER,
    );
    expect(managerGet.statusCode).toBe(200);

    const managerList = await inject(
      'GET',
      '/api/support/tickets',
      managerId,
      MANAGER,
    );
    expect(managerList.statusCode).toBe(200);
    const listIds = managerList
      .json<{ items: Array<{ id: number }> }>()
      .items.map((item) => item.id);
    expect(listIds).toContain(ticket.id);

    // ② 研发工程师（self 范围）未领取时详情 200
    const engineerGet = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      engineerId,
      ENGINEER,
    );
    expect(engineerGet.statusCode).toBe(200);

    // ③ 工程师领取后，同团队经理详情 200
    const claim = await inject(
      'POST',
      `/api/support/tickets/${ticket.id}/transition`,
      engineerId,
      ENGINEER,
      { to: 'claimed' },
    );
    expect(claim.statusCode).toBe(200);

    const managerGetAfter = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      managerId,
      MANAGER,
    );
    expect(managerGetAfter.statusCode).toBe(200);

    // ④ 另一个与该单无关的 self 范围工程师在单被别人领取后详情 404
    const engineer2Get = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      engineer2Id,
      ENGINEER2,
    );
    expect(engineer2Get.statusCode).toBe(404);

    // ⑤ 另一个销售看不到（404）
    const sales2Get = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      sales2Id,
      SALES2,
    );
    expect(sales2Get.statusCode).toBe(404);
  });
});

describe('support visibility perms', () => {
  it('只有 support.view 的非销售用户看不到范围外未领取的单', async () => {
    const ticket = await createTicket(salesId, SALES);

    const viewerGet = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      viewerId,
      VIEWER,
    );
    expect(viewerGet.statusCode).toBe(404);

    const viewerList = await inject(
      'GET',
      '/api/support/tickets',
      viewerId,
      VIEWER,
    );
    expect(viewerList.statusCode).toBe(200);
    const listIds = viewerList
      .json<{ items: Array<{ id: number }> }>()
      .items.map((item) => item.id);
    expect(listIds).not.toContain(ticket.id);
  });

  it('有 support.claim 的工程师能看到未领取的单', async () => {
    const ticket = await createTicket(salesId, SALES);

    const engineerGet = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      engineerId,
      ENGINEER,
    );
    expect(engineerGet.statusCode).toBe(200);
  });
});
