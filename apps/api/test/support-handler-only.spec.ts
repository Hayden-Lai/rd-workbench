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
let engineerId!: number;
let engineer2Id!: number;
let managerId!: number;

const SALES = 'handler_sales';
const ENGINEER = 'handler_engineer_a';
const ENGINEER2 = 'handler_engineer_b';
const MANAGER = 'handler_manager';
const MONTH = new Date().toISOString().slice(0, 7);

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

async function createTicket(
  customer = '客户',
  issue = `问题-${Math.random()}`,
): Promise<number> {
  const res = await inject('POST', '/api/support/tickets', salesId, SALES, {
    customer,
    model: 'M1',
    fw_version: '1.0.0',
    issue,
    repro: '复现步骤',
    expected_at: new Date(Date.now() + 86400_000).toISOString(),
    contact: '联系人 13800000000',
    priority: 'P2',
    tier: 'S1',
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number }>().id;
}

async function claim(ticketId: number): Promise<void> {
  const res = await inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    engineerId,
    ENGINEER,
    { to: 'claimed' },
  );
  expect(res.statusCode).toBe(200);
}

async function transition(
  ticketId: number,
  userId: number,
  username: string,
  to: string,
) {
  return inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    userId,
    username,
    { to },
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
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const salesRole = await seedRole('sales_ops', 'related');
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');

  await grant(salesRole, 'support.create');
  await grant(salesRole, 'support.view');

  for (const roleId of [engineerRole]) {
    await grant(roleId, 'support.view');
    await grant(roleId, 'support.claim');
  }

  await grant(managerRole, 'support.view');
  await grant(managerRole, 'support.assign');
  await grant(managerRole, 'support.claim');

  salesId = await insertUser(SALES, salesRole);
  engineerId = await insertUser(ENGINEER, engineerRole);
  engineer2Id = await insertUser(ENGINEER2, engineerRole);
  managerId = await insertUser(MANAGER, managerRole);

  await db.pool.query(
    `INSERT INTO period (month, status) VALUES ($1, 'active')`,
    [MONTH],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support handler only', () => {
  it('工程师 A 认领并开始处理成功', async () => {
    const ticketId = await createTicket('客户 HA', '工程师A开始处理问题');
    await claim(ticketId);

    const res = await transition(ticketId, engineerId, ENGINEER, 'processing');
    expect(res.statusCode).toBe(200);

    const row = await db.pool.query<{ status: string; assignee_id: number }>(
      `SELECT status, assignee_id FROM support_ticket WHERE id = $1`,
      [ticketId],
    );
    expect(row.rows[0]).toMatchObject({
      status: 'IN_PROGRESS',
      assignee_id: engineerId,
    });
  });

  it('同样有 support.claim 的工程师 B 对 A 的单开始处理返回 403', async () => {
    const ticketId = await createTicket('客户 HB', 'B 开始处理被拒问题');
    await claim(ticketId);

    const res = await transition(ticketId, engineer2Id, ENGINEER2, 'processing');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('有 support.assign 的组长对 A 的单开始处理返回 403', async () => {
    const ticketId = await createTicket('客户 HC', '组长开始处理被拒问题');
    await claim(ticketId);

    const res = await transition(ticketId, managerId, MANAGER, 'processing');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('B 对 A 处理中的单提交证据返回 403', async () => {
    const ticketId = await createTicket('客户 HD', 'B 交证据被拒问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineer2Id,
      ENGINEER2,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长（support.assign）提交证据返回 403', async () => {
    const ticketId = await createTicket('客户 HE', '组长交证据被拒问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      managerId,
      MANAGER,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('A 提交证据成功进入 pending_rd_acceptance', async () => {
    const ticketId = await createTicket('客户 HF', 'A 交证据成功问题');
    await claim(ticketId);
    expect(
      (await transition(ticketId, engineerId, ENGINEER, 'processing')).statusCode,
    ).toBe(200);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '电源故障', action: '更换电源', verification: '连续运行 24h' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('pending_rd_acceptance');

    const row = await db.pool.query<{
      status: string;
      root_cause: string;
    }>(`SELECT status, root_cause FROM support_ticket WHERE id = $1`, [ticketId]);
    expect(row.rows[0]).toMatchObject({
      status: 'PENDING_DEV_ACCEPT',
      root_cause: '电源故障',
    });
  });

  it('非处理中状态提交证据返回 422 RULE_TASK_STATE_INVALID', async () => {
    const ticketId = await createTicket('客户 HG', '非处理中交证据问题');
    await claim(ticketId);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '根因', action: '动作', verification: '验证' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});
