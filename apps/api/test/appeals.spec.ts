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

let engineerId!: number;
let engineer2Id!: number;
let leaderId!: number;
let managerId!: number;
let bossId!: number;
let periodDecId!: number;
let periodNovId!: number;

const ENGINEER = 'ap_engineer';
const ENGINEER2 = 'ap_engineer2';
const LEADER = 'ap_leader';
const MANAGER = 'ap_manager';
const BOSS = 'ap_boss';
const REASON = '结算分值与我本月的实际交付不一致';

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

async function createAppeal(
  userId: number,
  username: string,
  periodId: number,
  type = 'settlement',
): Promise<{ id: number; status: string }> {
  const res = await inject('POST', '/api/appeals', userId, username, {
    type,
    target: { periodId, userId },
    reason: REASON,
  });
  expect(res.statusCode).toBe(201);
  return res.json<{ id: number; status: string }>();
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['appeal.view', 'appeal.handle', 'score.adjust']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all');
  for (const roleId of [engineerRole, leaderRole, managerRole, bossRole]) {
    await grant(roleId, 'appeal.view');
  }
  await grant(engineerRole, 'appeal.handle');
  await grant(leaderRole, 'appeal.handle');
  await grant(managerRole, 'appeal.handle');
  await grant(managerRole, 'score.adjust');
  await grant(bossRole, 'appeal.handle');
  await grant(bossRole, 'score.adjust');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '申诉测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;
  const group1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '申诉一组', $1) RETURNING id`,
    [teamId],
  );
  const group2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '申诉二组', $1) RETURNING id`,
    [teamId],
  );

  engineerId = await insertUser(ENGINEER, engineerRole, group1.rows[0]!.id);
  leaderId = await insertUser(LEADER, leaderRole, group1.rows[0]!.id);
  managerId = await insertUser(MANAGER, managerRole, teamId);
  bossId = await insertUser(BOSS, bossRole, teamId);
  engineer2Id = await insertUser(ENGINEER2, engineerRole, group2.rows[0]!.id);

  const dec = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodDecId = dec.rows[0]!.id;
  const nov = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-11', 'active') RETURNING id`,
  );
  periodNovId = nov.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO rule_param (key, value, effective_month)
     VALUES ('appeal_window_days', '3'::jsonb, '2026-11')`,
  );

  await db.pool.query(
    `INSERT INTO settlement_batch (period_id, status, version, published_by, published_at)
     VALUES ($1, 'published', 1, $2, '2026-12-12T02:00:00Z')`,
    [periodDecId, managerId],
  );
  await db.pool.query(
    `INSERT INTO settlement_batch (period_id, status, version, published_by, published_at)
     VALUES ($1, 'published', 1, $2, '2026-11-01T02:00:00Z')`,
    [periodNovId, managerId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('appeal window', () => {
  it('窗口内可申诉，窗口外返回 RULE_APPEAL_WINDOW_CLOSED', async () => {
    const inside = await inject('POST', '/api/appeals', engineerId, ENGINEER, {
      type: 'settlement',
      target: { periodId: periodDecId, userId: engineerId },
      reason: REASON,
    });
    expect(inside.statusCode).toBe(201);
    expect(inside.json<{ status: string }>().status).toBe('pending');

    const outside = await inject('POST', '/api/appeals', engineerId, ENGINEER, {
      type: 'settlement',
      target: { periodId: periodNovId, userId: engineerId },
      reason: REASON,
    });
    expect(outside.statusCode).toBe(422);
    expect(outside.json<{ code: string }>().code).toBe('RULE_APPEAL_WINDOW_CLOSED');
  });
});

describe('T-20', () => {
  it('组长无 score.adjust 建议调分 → escalated，不结案', async () => {
    const appeal = await createAppeal(
      engineerId,
      ENGINEER,
      periodDecId,
      'score_adjust',
    );
    const handled = await inject(
      'POST',
      `/api/appeals/${appeal.id}/handle`,
      leaderId,
      LEADER,
      { action: 'sustain', result: '建议给该任务加分 2 分' },
    );
    expect(handled.statusCode).toBe(200);
    expect(handled.json<{ status: string; escalated: boolean; handler_id: number | null }>()).toMatchObject({
      status: 'escalated',
      escalated: true,
      handler_id: null,
    });
  });
});

describe('appeal self handle', () => {
  it('申诉人不能处理自己的申诉；首个有权人处理即生效', async () => {
    const appeal = await createAppeal(engineerId, ENGINEER, periodDecId);

    const self = await inject(
      'POST',
      `/api/appeals/${appeal.id}/handle`,
      engineerId,
      ENGINEER,
      { action: 'sustain', result: '自己处理' },
    );
    expect(self.statusCode).toBe(403);
    expect(self.json<{ code: string }>().code).toBe('PERM_SELF_REVIEW');

    const handled = await inject(
      'POST',
      `/api/appeals/${appeal.id}/handle`,
      managerId,
      MANAGER,
      { action: 'sustain', result: '同意申诉' },
    );
    expect(handled.statusCode).toBe(200);
    expect(handled.json<{ status: string }>().status).toBe('sustained');

    const again = await inject(
      'POST',
      `/api/appeals/${appeal.id}/handle`,
      managerId,
      MANAGER,
      { action: 'reject', result: '重复处理' },
    );
    expect(again.statusCode).toBe(422);
  });
});

describe('appeal override', () => {
  it('BOSS 可覆盖已处理结果为 overridden', async () => {
    const appeal = await createAppeal(engineerId, ENGINEER, periodDecId);
    await inject('POST', `/api/appeals/${appeal.id}/handle`, managerId, MANAGER, {
      action: 'reject',
      result: '驳回',
    });

    const overridden = await inject(
      'POST',
      `/api/appeals/${appeal.id}/override`,
      bossId,
      BOSS,
      { result: '复核后改判成立' },
    );
    expect(overridden.statusCode).toBe(200);
    expect(overridden.json<{ status: string }>().status).toBe('overridden');
  });
});

describe('appeal list scope', () => {
  it('按 self/group/team/all 过滤', async () => {
    await createAppeal(engineer2Id, ENGINEER2, periodDecId);

    const self = await inject('GET', '/api/appeals?page=1&pageSize=50', engineerId, ENGINEER);
    const selfItems = self.json<{ items: Array<{ applicant_id: number }> }>().items;
    expect(selfItems.every((item) => item.applicant_id === engineerId)).toBe(true);

    const leader = await inject('GET', '/api/appeals?page=1&pageSize=50', leaderId, LEADER);
    const leaderItems = leader.json<{ items: Array<{ applicant_id: number }> }>().items;
    expect(leaderItems.some((item) => item.applicant_id === engineerId)).toBe(true);
    expect(leaderItems.some((item) => item.applicant_id === engineer2Id)).toBe(false);

    const manager = await inject('GET', '/api/appeals?page=1&pageSize=50', managerId, MANAGER);
    const managerItems = manager.json<{ items: Array<{ applicant_id: number }> }>().items;
    expect(managerItems.some((item) => item.applicant_id === engineer2Id)).toBe(true);

    const boss = await inject('GET', '/api/appeals?page=1&pageSize=50', bossId, BOSS);
    expect(boss.json<{ total: number }>().total).toBeGreaterThanOrEqual(
      managerItems.length,
    );
  });
});

describe('appeal columns', () => {
  it('新建申诉后 reason 写入列且 target 不含 reason', async () => {
    const appeal = await createAppeal(engineerId, ENGINEER, periodDecId);

    const row = await db.pool.query<{
      reason: string | null;
      target: Record<string, unknown>;
    }>('SELECT reason, target FROM appeal WHERE id = $1', [appeal.id]);

    expect(row.rows[0]?.reason).toBe(REASON);
    expect(row.rows[0]?.target.reason).toBeUndefined();
  });

  it('处理后 decided_at 非空', async () => {
    const appeal = await createAppeal(engineerId, ENGINEER, periodDecId);

    await inject('POST', `/api/appeals/${appeal.id}/handle`, managerId, MANAGER, {
      action: 'sustain',
      result: '同意申诉',
    });

    const row = await db.pool.query<{ decided_at: Date | null }>(
      'SELECT decided_at FROM appeal WHERE id = $1',
      [appeal.id],
    );
    expect(row.rows[0]?.decided_at).not.toBeNull();
  });

  it('旧数据 target.reason 兼容读取', async () => {
    const inserted = await db.pool.query<IdRow>(
      `INSERT INTO appeal (type, applicant_id, target, status, escalated, created_at, updated_at)
       VALUES ('settlement', $1, $2::jsonb, 'open', false, now(), now())
       RETURNING id`,
      [engineerId, JSON.stringify({ reason: '旧数据申诉原因兼容测试', periodId: periodDecId, userId: engineerId })],
    );
    const id = inserted.rows[0]!.id;

    const res = await inject('GET', '/api/appeals?page=1&pageSize=100', engineerId, ENGINEER);
    expect(res.statusCode).toBe(200);

    const items = res.json<{ items: Array<{ id: number; reason: string }> }>().items;
    const item = items.find((entry) => entry.id === id);
    expect(item?.reason).toBe('旧数据申诉原因兼容测试');
  });
});

describe('appeal decided_at', () => {
  it('组长无 score.adjust 处理 score_adjust 申诉后 decided_at 为空', async () => {
    const appeal = await createAppeal(
      engineerId,
      ENGINEER,
      periodDecId,
      'score_adjust',
    );

    await inject('POST', `/api/appeals/${appeal.id}/handle`, leaderId, LEADER, {
      action: 'sustain',
      result: '建议加 2 分',
    });

    const row = await db.pool.query<{ status: string; decided_at: Date | null }>(
      'SELECT status, decided_at FROM appeal WHERE id = $1',
      [appeal.id],
    );
    expect(row.rows[0]?.status).toBe('escalated');
    expect(row.rows[0]?.decided_at).toBeNull();
  });

  it('有权限者随后处理同一申诉后 decided_at 非空', async () => {
    const appeal = await createAppeal(
      engineerId,
      ENGINEER,
      periodDecId,
      'score_adjust',
    );

    await inject('POST', `/api/appeals/${appeal.id}/handle`, leaderId, LEADER, {
      action: 'sustain',
      result: '建议加 2 分',
    });

    const handled = await inject(
      'POST',
      `/api/appeals/${appeal.id}/handle`,
      managerId,
      MANAGER,
      { action: 'sustain', result: '同意申诉' },
    );
    expect(handled.statusCode).toBe(200);
    expect(handled.json<{ status: string }>().status).toBe('sustained');

    const row = await db.pool.query<{ decided_at: Date | null }>(
      'SELECT decided_at FROM appeal WHERE id = $1',
      [appeal.id],
    );
    expect(row.rows[0]?.decided_at).not.toBeNull();
  });

  it('BOSS override 后 decided_at 非空', async () => {
    const appeal = await createAppeal(engineerId, ENGINEER, periodDecId);

    const overridden = await inject(
      'POST',
      `/api/appeals/${appeal.id}/override`,
      bossId,
      BOSS,
      { result: '复核后改判成立' },
    );
    expect(overridden.statusCode).toBe(200);
    expect(overridden.json<{ status: string }>().status).toBe('overridden');

    const row = await db.pool.query<{ decided_at: Date | null }>(
      'SELECT decided_at FROM appeal WHERE id = $1',
      [appeal.id],
    );
    expect(row.rows[0]?.decided_at).not.toBeNull();
  });
});
