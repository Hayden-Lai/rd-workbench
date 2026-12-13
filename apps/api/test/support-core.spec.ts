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
let managerId!: number;

const SALES = 'sp_sales';
const SALES2 = 'sp_sales2';
const ENGINEER = 'sp_engineer';
const MANAGER = 'sp_manager';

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
  customer = '客户 A',
): Promise<{ id: number; ticketNo: string; status: string }> {
  const res = await inject('POST', '/api/support/tickets', userId, username, {
    customer,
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

async function transition(
  ticketId: number,
  userId: number,
  username: string,
  to: string,
  note?: string,
) {
  return inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    userId,
    username,
    { to, note },
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'support.create',
    'support.view',
    'support.claim',
    'support.assign',
    'support.review',
    'support.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const salesRole = await seedRole('sales_ops', 'related');
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');
  for (const roleId of [salesRole, engineerRole, managerRole]) {
    await grant(roleId, 'support.view');
  }
  await grant(salesRole, 'support.create');
  await grant(salesRole, 'support.delete');
  await grant(engineerRole, 'support.claim');
  await grant(managerRole, 'support.review');
  await grant(managerRole, 'support.claim');
  await grant(managerRole, 'support.assign');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '支持测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;

  salesId = await insertUser(SALES, salesRole, teamId);
  sales2Id = await insertUser(SALES2, salesRole, teamId);
  engineerId = await insertUser(ENGINEER, engineerRole, teamId);
  managerId = await insertUser(MANAGER, managerRole, teamId);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support sales view', () => {
  it('销售提单、只看自己、他人 404、响应不含内部字段', async () => {
    const created = await createTicket(salesId, SALES);
    expect(created.ticketNo).toMatch(/^ST-\d{8}-[0-9A-F]{4}$/);
    expect(created.status).toBe('pending_evaluation');

    const keys = Object.keys(created);
    expect(keys).not.toContain('rootCause');
    expect(keys).not.toContain('action');
    expect(keys).not.toContain('verification');
    expect(keys).not.toContain('assigneeId');
    expect(keys).toContain('ticketNo');

    const other = await createTicket(sales2Id, SALES2, '客户 B');

    const list = await inject('GET', '/api/support/tickets', salesId, SALES);
    expect(list.statusCode).toBe(200);
    const items = list.json<{ items: Array<{ id: number }> }>().items;
    expect(items.map((item) => item.id)).toContain(created.id);
    expect(items.map((item) => item.id)).not.toContain(other.id);

    const foreign = await inject(
      'GET',
      `/api/support/tickets/${other.id}`,
      salesId,
      SALES,
    );
    expect(foreign.statusCode).toBe(404);
  });
});

describe('support state machine', () => {
  it('合法链路成功，非法流转 422，关闭 7 天内可重开、超期拒绝', async () => {
    const ticket = await createTicket(salesId, SALES);

    const illegal = await transition(
      ticket.id,
      engineerId,
      ENGINEER,
      'processing',
    );
    expect(illegal.statusCode).toBe(422);
    expect(illegal.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');

    expect((await transition(ticket.id, engineerId, ENGINEER, 'claimed')).statusCode).toBe(200);
    expect((await transition(ticket.id, engineerId, ENGINEER, 'processing')).statusCode).toBe(200);
    expect(
      (await transition(ticket.id, engineerId, ENGINEER, 'pending_rd_acceptance')).statusCode,
    ).toBe(200);
    expect(
      (await transition(ticket.id, managerId, MANAGER, 'pending_review')).statusCode,
    ).toBe(200);
    expect((await transition(ticket.id, managerId, MANAGER, 'closed')).statusCode).toBe(200);

    const reopen = await transition(ticket.id, salesId, SALES, 'processing');
    expect(reopen.statusCode).toBe(200);

    const old = await createTicket(salesId, SALES, '客户 C');
    for (const [userId, username, to] of [
      [engineerId, ENGINEER, 'claimed'],
      [engineerId, ENGINEER, 'processing'],
      [engineerId, ENGINEER, 'pending_rd_acceptance'],
      [managerId, MANAGER, 'pending_review'],
      [managerId, MANAGER, 'closed'],
    ] as const) {
      expect((await transition(old.id, userId, username, to)).statusCode).toBe(200);
    }
    await db.pool.query(
      `UPDATE support_ticket_event SET created_at = now() - interval '8 days'
        WHERE ticket_id = $1 AND to_status = 'CLOSED'`,
      [old.id],
    );
    const expired = await transition(old.id, salesId, SALES, 'processing');
    expect(expired.statusCode).toBe(422);
  });
});

describe('support events', () => {
  it('创建与状态变更写事件和审计', async () => {
    const ticket = await createTicket(salesId, SALES, '客户 D');
    expect(
      (await transition(ticket.id, engineerId, ENGINEER, 'claimed')).statusCode,
    ).toBe(200);

    const events = await inject(
      'GET',
      `/api/support/tickets/${ticket.id}/events`,
      salesId,
      SALES,
    );
    expect(events.statusCode).toBe(200);
    const rows = events.json<Array<{
      eventType: string;
      fromStatus: string | null;
      toStatus: string;
    }>>();
    expect(rows[0]).toMatchObject({ eventType: 'created', fromStatus: null });
    expect(rows[1]).toMatchObject({
      eventType: 'status_changed',
      fromStatus: 'pending_evaluation',
      toStatus: 'claimed',
    });

    const audit = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM audit_log
        WHERE target_type = 'support_ticket' AND target_id = $1`,
      [String(ticket.id)],
    );
    expect(audit.rows[0]?.count).toBeGreaterThanOrEqual(2);
  });
});
