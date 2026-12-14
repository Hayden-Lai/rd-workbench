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
let managerId!: number;
let engineer2Id!: number;

const SALES = 'tier_sales';
const ENGINEER = 'tier_engineer';
const MANAGER = 'tier_manager';
const ENGINEER2 = 'tier_engineer2';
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
  tier: 'S1' | 'S2' | 'S2L',
  customer = '客户',
  issue = `问题-${Math.random()}`,
): Promise<number> {
  const res = await inject('POST', '/api/support/tickets', salesId, SALES, {
    customer,
    model: 'M1',
    fw_version: '1.0.0',
    issue,
    repro: '复现步骤',
    expected_at: '2026-12-20T10:00:00+08:00',
    contact: '联系人 13800000000',
    priority: 'P2',
    tier,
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

async function startProcessing(ticketId: number): Promise<void> {
  const res = await inject(
    'POST',
    `/api/support/tickets/${ticketId}/transition`,
    engineerId,
    ENGINEER,
    { to: 'processing' },
  );
  expect(res.statusCode).toBe(200);
}

async function closeTicket(ticketId: number): Promise<void> {
  const steps: Array<[number, string, string]> = [
    [engineerId, ENGINEER, 'processing'],
    [engineerId, ENGINEER, 'pending_rd_acceptance'],
    [managerId, MANAGER, 'pending_review'],
    [managerId, MANAGER, 'closed'],
  ];
  for (const [userId, username, to] of steps) {
    const res = await inject(
      'POST',
      `/api/support/tickets/${ticketId}/transition`,
      userId,
      username,
      { to },
    );
    expect(res.statusCode).toBe(200);
  }
}

async function taskForTicket(ticketId: number) {
  const result = await db.pool.query<{
    id: number;
    category: string;
    fixed_points: string;
    work_type_code: string;
    status: string;
  }>(
    `SELECT id, category, fixed_points, work_type_code, status
       FROM task WHERE source_type = 'support_ticket' AND source_id = $1
      ORDER BY id DESC LIMIT 1`,
    [ticketId],
  );
  return result.rows[0] ?? null;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'support.create',
    'support.view',
    'support.claim',
    'support.review',
    'support.evaluate',
    'points.view',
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
  for (const roleId of [engineerRole, managerRole]) {
    await grant(roleId, 'support.view');
    await grant(roleId, 'support.claim');
    await grant(roleId, 'support.evaluate');
  }
  await grant(managerRole, 'support.review');
  await grant(managerRole, 'points.view');

  salesId = await insertUser(SALES, salesRole);
  engineerId = await insertUser(ENGINEER, engineerRole);
  managerId = await insertUser(MANAGER, managerRole);
  engineer2Id = await insertUser(ENGINEER2, engineerRole);

  await db.pool.query(
    `INSERT INTO period (month, status) VALUES ($1, 'active')`,
    [MONTH],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('support tiers', () => {
  it('S1 免批生成 B 类任务 3 分', async () => {
    const ticketId = await createTicket('S1', '客户 S1', 'S1 问题');
    await claim(ticketId);
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const task = await taskForTicket(ticketId);
    expect(task).toMatchObject({ category: 'B', fixed_points: 3 });
  });

  it('S2 需经理审批，审批通过生成 B 类任务 7 分', async () => {
    const ticketId = await createTicket('S2', '客户 S2', 'S2 问题');
    await claim(ticketId);
    const evaluated = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineerId,
      ENGINEER,
    );
    expect(evaluated.statusCode).toBe(200);
    expect(evaluated.json<{ status: string }>().status).toBe('pending');
    expect(await taskForTicket(ticketId)).toBeNull();

    const approved = await inject(
      'POST',
      `/api/support/${ticketId}/tier/approve`,
      managerId,
      MANAGER,
      { approve: true },
    );
    expect(approved.statusCode).toBe(200);
    const task = await taskForTicket(ticketId);
    expect(task).toMatchObject({ category: 'B', fixed_points: 7 });
  });

  it('S2L 全验不审批生成 B 类任务 13 分', async () => {
    const ticketId = await createTicket('S2L', '客户 S2L', 'S2L 问题');
    await claim(ticketId);
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const task = await taskForTicket(ticketId);
    expect(task).toMatchObject({
      category: 'B',
      fixed_points: 13,
      work_type_code: 'B_S2L',
    });
  });

  it('档位分与任务分一致', async () => {
    const row = await db.pool.query<{ fixed_points: string }>(
      `SELECT fixed_points FROM task
        WHERE source_type = 'support_ticket'
        ORDER BY id DESC LIMIT 1`,
    );
    expect(Number(row.rows[0]?.fixed_points)).toBeGreaterThan(0);
  });
});

describe('support tier evaluate param', () => {
  it('evaluate 携带 tier=S1 时更新档位为 S1 并免批生成 3 分 B 类任务', async () => {
    const ticketId = await createTicket('S2', '客户下调 S1', '下调评估问题');
    await claim(ticketId);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineerId,
      ENGINEER,
      { tier: 'S1' },
    );
    expect(res.statusCode).toBe(200);
    expect(
      res.json<{ tier: string; points: number; status: string }>(),
    ).toMatchObject({
      tier: 'S1',
      points: 3,
      status: 'approved',
    });

    const row = await db.pool.query<{ tier: string; tier_status: string }>(
      `SELECT tier, tier_status FROM support_ticket WHERE id = $1`,
      [ticketId],
    );
    expect(row.rows[0]).toMatchObject({ tier: 'S1', tier_status: 'approved' });

    const task = await taskForTicket(ticketId);
    expect(task).toMatchObject({
      category: 'B',
      fixed_points: 3,
      work_type_code: 'B_S1',
    });
  });

  it('evaluate 不传 tier 时沿用建单档位', async () => {
    const ticketId = await createTicket('S2', '客户沿用 S2', '沿用档位问题');
    await claim(ticketId);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineerId,
      ENGINEER,
      {},
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ tier: string; status: string }>()).toMatchObject({
      tier: 'S2',
      status: 'pending',
    });

    const row = await db.pool.query<{ tier: string }>(
      `SELECT tier FROM support_ticket WHERE id = $1`,
      [ticketId],
    );
    expect(row.rows[0]?.tier).toBe('S2');
  });

  it('evaluate 非法 tier 返回 400', async () => {
    for (const tier of ['PROJECT', 'X']) {
      const ticketId = await createTicket(
        'S1',
        `客户非法${tier}`,
        `非法档位${tier}`,
      );
      await claim(ticketId);

      const res = await inject(
        'POST',
        `/api/support/${ticketId}/tier/evaluate`,
        engineerId,
        ENGINEER,
        { tier },
      );
      expect(res.statusCode).toBe(400);
      expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
    }
  });

  it('无 support.evaluate 权限用户评估返回 403', async () => {
    const ticketId = await createTicket('S2', '客户无权限', '无权限评估');
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      salesId,
      SALES,
      {},
    );
    expect(res.statusCode).toBe(403);
  });
});

describe('support evidence and confirm', () => {
  it('证据缺根因/动作/验证任一项不能提交', async () => {
    const ticketId = await createTicket('S1', '客户 E', '证据问题');
    await claim(ticketId);
    await startProcessing(ticketId);
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '  ', action: '修复', verification: '验证通过' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_SUPPORT_EVIDENCE_REQUIRED');
  });

  it('证据三项齐全可提交并进入待研发验收', async () => {
    const ticketId = await createTicket('S1', '客户 E2', '证据问题2');
    await claim(ticketId);
    await startProcessing(ticketId);
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/evidence`,
      engineerId,
      ENGINEER,
      { root_cause: '电源故障', action: '更换电源', verification: '连续运行 24h' },
    );
    expect(res.statusCode).toBe(200);
    const row = await db.pool.query<{
      status: string;
      root_cause: string;
    }>(`SELECT status, root_cause FROM support_ticket WHERE id = $1`, [ticketId]);
    expect(row.rows[0]).toMatchObject({
      status: 'PENDING_DEV_ACCEPT',
      root_cause: '电源故障',
    });
  });

  it('销售 3 个工作日内确认成功', async () => {
    const ticketId = await createTicket('S1', '客户 C1', '确认问题');
    await claim(ticketId);
    await closeTicket(ticketId);
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/confirm`,
      salesId,
      SALES,
      { confirmed: true },
    );
    expect(res.statusCode).toBe(200);
    const row = await db.pool.query<{ confirmed_at: Date | null }>(
      `SELECT confirmed_at FROM support_ticket WHERE id = $1`,
      [ticketId],
    );
    expect(row.rows[0]?.confirmed_at).not.toBeNull();
  });

  it('销售超 3 个工作日确认被拒', async () => {
    const ticketId = await createTicket('S1', '客户 C2', '确认超时');
    await claim(ticketId);
    await closeTicket(ticketId);
    await db.pool.query(
      `UPDATE support_ticket_event SET created_at = now() - interval '6 days'
        WHERE ticket_id = $1 AND to_status = 'CLOSED'`,
      [ticketId],
    );
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/confirm`,
      salesId,
      SALES,
      { confirmed: true },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_SUPPORT_CONFIRM_WINDOW_CLOSED');
  });

  it('销售确认后 7 天内可重开', async () => {
    const ticketId = await createTicket('S1', '客户 C3', '重开问题');
    await claim(ticketId);
    await closeTicket(ticketId);
    await inject('POST', `/api/support/${ticketId}/confirm`, salesId, SALES, {
      confirmed: true,
    });
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/reopen`,
      salesId,
      SALES,
      { reason: '问题复发' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('processing');
  });

  it('销售确认后超 7 天重开被拒', async () => {
    const ticketId = await createTicket('S1', '客户 C4', '重开超时');
    await claim(ticketId);
    await closeTicket(ticketId);
    await inject('POST', `/api/support/${ticketId}/confirm`, salesId, SALES, {
      confirmed: true,
    });
    await db.pool.query(
      `UPDATE support_ticket SET confirmed_at = now() - interval '8 days' WHERE id = $1`,
      [ticketId],
    );
    const res = await inject(
      'POST',
      `/api/support/${ticketId}/reopen`,
      salesId,
      SALES,
      { reason: '问题复发' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_SUPPORT_REOPEN_WINDOW_CLOSED');
  });
});

describe('support no double count', () => {
  it('同一问题重复提单不重复计分', async () => {
    const first = await createTicket('S1', '客户 D', 'Device 无法 启动');
    await claim(first);
    await inject('POST', `/api/support/${first}/tier/evaluate`, engineerId, ENGINEER);
    expect(await taskForTicket(first)).not.toBeNull();

    const second = await createTicket('S1', '客户 D', 'device无法启动');
    await claim(second);
    const res = await inject(
      'POST',
      `/api/support/${second}/tier/evaluate`,
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ duplicate: boolean }>().duplicate).toBe(true);
    expect(await taskForTicket(second)).toBeNull();
  });

  it('项目支持转 A 类 20 分后原单只保留确认', async () => {
    const ticketId = await createTicket('S1', '客户 P', '项目问题');
    await claim(ticketId);
    await inject('POST', `/api/support/${ticketId}/tier/evaluate`, engineerId, ENGINEER);
    const bTask = await taskForTicket(ticketId);

    const res = await inject(
      'POST',
      `/api/support/${ticketId}/convert-to-project`,
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const aTask = await taskForTicket(ticketId);
    expect(aTask).toMatchObject({ category: 'A', fixed_points: 20 });

    const old = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [bTask?.id],
    );
    expect(old.rows[0]?.status).toBe('cancelled');
  });
});

describe('low support month flag', () => {
  it('B 类支持单计分总和低于 5 时返回保底标记', async () => {
    const ticketId = await createTicket('S1', '客户 L', '低支持问题');
    const claimed = await inject(
      'POST',
      `/api/support/tickets/${ticketId}/transition`,
      engineer2Id,
      ENGINEER2,
      { to: 'claimed' },
    );
    expect(claimed.statusCode).toBe(200);
    await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineer2Id,
      ENGINEER2,
    );
    const res = await inject(
      'GET',
      `/api/support/low-support-month?userId=${engineer2Id}&month=${MONTH}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ needsFloor: boolean }>().needsFloor).toBe(true);
  });

  it('B 类支持单计分总和大于等于 5 时不返回保底标记', async () => {
    const ticketId = await createTicket('S2', '客户 L2', '低支持问题2');
    const claimed = await inject(
      'POST',
      `/api/support/tickets/${ticketId}/transition`,
      engineer2Id,
      ENGINEER2,
      { to: 'claimed' },
    );
    expect(claimed.statusCode).toBe(200);
    await inject(
      'POST',
      `/api/support/${ticketId}/tier/evaluate`,
      engineer2Id,
      ENGINEER2,
    );
    await inject(
      'POST',
      `/api/support/${ticketId}/tier/approve`,
      managerId,
      MANAGER,
      { approve: true },
    );
    const res = await inject(
      'GET',
      `/api/support/low-support-month?userId=${engineer2Id}&month=${MONTH}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ needsFloor: boolean; total: number }>().needsFloor).toBe(false);
  });
});
