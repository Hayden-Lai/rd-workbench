import { randomBytes } from 'node:crypto';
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
let leaderId!: number;
let managerId!: number;
let bossId!: number;
let periodId!: number;
let sampledTaskId!: number;

const ENGINEER = 'st_engineer';
const LEADER = 'st_leader';
const MANAGER = 'st_manager';
const BOSS = 'st_boss';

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
  orgUnitId: number | null,
  kpiRoleId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id,
        org_unit_id, kpi_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, $3, $4, 0)
     RETURNING id`,
    [username, roleId, orgUnitId, kpiRoleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertTask(options: {
  category: string;
  fixedPoints: number;
  status?: string;
  sampled?: boolean;
  accepted?: boolean;
}): Promise<number> {
  const taskNo = `ST-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, is_sampled, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A_S', '{}'::jsonb, $5, 'P2', $6,
        '2026-12-01', '2026-12-20', 1, 0, '[]'::jsonb, $7, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      engineerId,
      options.category,
      options.fixedPoints,
      options.status ?? 'accepted',
      options.sampled ?? false,
      periodId,
    ],
  );
  const id = result.rows[0]!.id;
  if (options.accepted) {
    await db.pool.query(
      `INSERT INTO acceptance (task_id, reviewer_id, result, mode, decided_at)
       VALUES ($1, $2, 'pass', 'full', '2026-12-20T10:00:00Z')`,
      [id, managerId],
    );
  }
  return id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'settlement.publish',
    'settlement.unlock',
    'settlement.view',
    'points.view',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all');
  await grant(managerRole, 'settlement.publish');
  await grant(managerRole, 'settlement.view');
  await grant(bossRole, 'settlement.publish');
  await grant(bossRole, 'settlement.unlock');
  await grant(bossRole, 'settlement.view');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '结算测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;

  const kpi = await db.pool.query<IdRow>(
    `INSERT INTO kpi_role
       (code, floor_a, cap_a, floor_b, cap_b, floor_c, cap_c, floor_d, cap_d,
        redeemable_total, band_json)
     VALUES ('engineer', 0, 100, 0, 100, 0, 100, 0, 100, 200,
             '{"bands":[{"grade":"A","min":90,"max":100}]}'::jsonb)
     RETURNING id`,
  );
  const kpiRoleId = kpi.rows[0]!.id;

  engineerId = await insertUser(ENGINEER, engineerRole, teamId, kpiRoleId);
  leaderId = await insertUser(LEADER, leaderRole, teamId, null);
  managerId = await insertUser(MANAGER, managerRole, teamId, null);
  bossId = await insertUser(BOSS, bossRole, null, null);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO rule_version (version_no, effective_month, status, snapshot)
     VALUES (3, '2026-11', 'active', '{}'::jsonb)`,
  );

  for (const [category, points] of [
    ['A', 13],
    ['A', 13],
    ['A', 20],
    ['B', 7],
    ['C', 8],
    ['D', 3],
  ] as const) {
    await insertTask({ category, fixedPoints: points, accepted: true });
  }

  sampledTaskId = await insertTask({
    category: 'B',
    fixedPoints: 5,
    status: 'pending',
    sampled: true,
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('settlement draft', () => {
  it('草稿按用户快照积分、反馈、KPI 与规则版本', async () => {
    const res = await inject('POST', '/api/settlement/draft', managerId, MANAGER, {
      periodId,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      batch: { status: string; version: number };
      rows: Array<{
        user_id: number;
        total_points: number;
        a_rate: number;
        a_share: number;
        feedback: string;
        kpi_raw: number;
        rule_version_no: string;
      }>;
    }>();
    expect(body.batch.status).toBe('draft');
    expect(body.batch.version).toBe(1);

    const row = body.rows.find((item) => item.user_id === engineerId);
    expect(row).toMatchObject({
      total_points: 64,
      a_rate: 100,
      a_share: 71.9,
      feedback: 'normal',
      rule_version_no: '3',
    });
    expect(row?.kpi_raw).toBe(64);
  });
});

describe('settlement blocked', () => {
  it('抽检任务未验收时阻断发布', async () => {
    const check = await inject(
      'GET',
      `/api/settlement/check?periodId=${periodId}`,
      managerId,
      MANAGER,
    );
    expect(check.statusCode).toBe(200);
    expect(check.json<{ blocked: boolean; reason: string }>()).toMatchObject({
      blocked: true,
      reason: 'RULE_PERIOD_LOCKED',
    });

    const publish = await inject(
      'POST',
      '/api/settlement/publish',
      managerId,
      MANAGER,
      { periodId },
    );
    expect(publish.statusCode).toBe(422);
    expect(publish.json<{ code: string }>().code).toBe('RULE_PERIOD_LOCKED');

    await db.pool.query(
      `INSERT INTO acceptance (task_id, reviewer_id, result, mode, decided_at)
       VALUES ($1, $2, 'pass', 'sample', '2026-12-21T10:00:00Z')`,
      [sampledTaskId, managerId],
    );
  });
});

describe('settlement publish permission', () => {
  it('组长 403，经理发布成功，发布后再生成草稿被拒', async () => {
    const denied = await inject(
      'POST',
      '/api/settlement/publish',
      leaderId,
      LEADER,
      { periodId },
    );
    expect(denied.statusCode).toBe(403);
    expect(denied.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');

    const published = await inject(
      'POST',
      '/api/settlement/publish',
      managerId,
      MANAGER,
      { periodId },
    );
    expect(published.statusCode).toBe(200);
    expect(published.json<{ status: string }>().status).toBe('published');

    const period = await db.pool.query<{ status: string }>(
      `SELECT status FROM period WHERE id = $1`,
      [periodId],
    );
    expect(period.rows[0]?.status).toBe('locked');

    const again = await inject('POST', '/api/settlement/draft', managerId, MANAGER, {
      periodId,
    });
    expect(again.statusCode).toBe(422);
    expect(again.json<{ code: string }>().code).toBe('RULE_SETTLEMENT_PUBLISHED');
  });
});

describe('settlement new version', () => {
  it('新版本 v2 草稿保留 v1 已发布，BOSS 解锁留日志', async () => {
    const created = await inject(
      'POST',
      '/api/settlement/new-version',
      managerId,
      MANAGER,
      { periodId },
    );
    expect(created.statusCode).toBe(201);
    expect(created.json<{ batch: { version: number; status: string } }>().batch).toMatchObject({
      version: 2,
      status: 'draft',
    });

    const v1 = await db.pool.query<{ status: string }>(
      `SELECT status FROM settlement_batch WHERE period_id = $1 AND version = 1`,
      [periodId],
    );
    expect(v1.rows[0]?.status).toBe('published');

    const unlocked = await inject(
      'POST',
      '/api/settlement/unlock',
      bossId,
      BOSS,
      { periodId },
    );
    expect(unlocked.statusCode).toBe(200);

    const v1After = await db.pool.query<{ status: string }>(
      `SELECT status FROM settlement_batch WHERE period_id = $1 AND version = 1`,
      [periodId],
    );
    expect(v1After.rows[0]?.status).toBe('draft');

    const audit = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM audit_log
        WHERE action = 'settlement.unlock'`,
    );
    expect(audit.rows[0]?.count).toBeGreaterThanOrEqual(1);
  });
});
