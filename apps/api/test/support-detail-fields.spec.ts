import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface SupportDetailView {
  submitterId?: number;
  tierStatus?: string | null;
  confirmedAt?: string | null;
  rootCause?: string | null;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let salesId!: number;
let managerId!: number;

const SALES = 'sdf_sales';
const MANAGER = 'sdf_manager';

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

async function createTicket(
  userId: number,
  username: string,
): Promise<{ id: number }> {
  const res = await inject('POST', '/api/support/tickets', userId, username, {
    customer: '详情字段客户',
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
  return res.json<{ id: number }>();
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['support.create', 'support.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const salesRole = await seedRole('sales_ops', 'self');
  const managerRole = await seedRole('manager', 'team');
  await grant(salesRole, 'support.create');
  await grant(salesRole, 'support.view');
  await grant(managerRole, 'support.view');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '支持详情测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;

  salesId = await insertUser(SALES, salesRole, teamId);
  managerId = await insertUser(MANAGER, managerRole, teamId);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support detail fields', () => {
  it('经理详情含三个字段，销售详情含 submitterId/confirmedAt 且不含 rootCause', async () => {
    const ticket = await createTicket(salesId, SALES);

    const managerRes = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      managerId,
      MANAGER,
    );
    expect(managerRes.statusCode).toBe(200);
    const managerDetail = managerRes.json<SupportDetailView>();
    expect(managerDetail.submitterId).toBe(salesId);
    expect(managerDetail).toHaveProperty('tierStatus');
    expect(managerDetail).toHaveProperty('confirmedAt');

    const salesRes = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}`,
      salesId,
      SALES,
    );
    expect(salesRes.statusCode).toBe(200);
    const salesDetail = salesRes.json<SupportDetailView>();
    expect(salesDetail.submitterId).toBe(salesId);
    expect(salesDetail).toHaveProperty('confirmedAt');
    expect(salesDetail).not.toHaveProperty('rootCause');
    expect(salesDetail).not.toHaveProperty('tierStatus');
  });
});
