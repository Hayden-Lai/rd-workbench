import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface SettlementRowApi {
  id: number;
  batch_id: number;
  user_id: number;
  a_points: number;
  b_points: number;
  c_points: number;
  d_points: number;
  total_points: number;
  a_rate: number;
  a_share: number;
  feedback: string;
  kpi_raw: number;
  kpi_capped: number;
  kpi_score: number;
  rule_version_no: string;
  detail: Record<string, unknown>;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let engineerId!: number;
let managerId!: number;
let noPermId!: number;
let periodId!: number;

const ENGINEER = 'sme_engineer';
const MANAGER = 'sme_manager';
const NOPERM = 'sme_noperm';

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
}): Promise<number> {
  const taskNo = `SME-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, is_sampled, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A_S', '{}'::jsonb, $5, 'P2', 'accepted',
        '2026-12-01', '2026-12-20', 1, 0, '[]'::jsonb, false, $3, $6)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      engineerId,
      options.category,
      options.fixedPoints,
      periodId,
    ],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO acceptance (task_id, reviewer_id, result, mode, decided_at)
     VALUES ($1, $2, 'pass', 'full', '2026-12-20T10:00:00Z')`,
    [id, managerId],
  );
  return id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'points.view',
    'settlement.view',
    'settlement.publish',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');
  const noPermRole = await seedRole('sales_ops', 'self');

  await grant(engineerRole, 'points.view');
  await grant(engineerRole, 'settlement.view');
  await grant(managerRole, 'settlement.publish');
  await grant(managerRole, 'settlement.view');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '结算ME测试团队') RETURNING id`,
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
  managerId = await insertUser(MANAGER, managerRole, teamId, null);
  noPermId = await insertUser(NOPERM, noPermRole, null, null);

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
    await insertTask({ category, fixedPoints: points });
  }
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('settlement me', () => {
  it('未发布时 200 null', async () => {
    const res = await inject(
      'GET',
      '/api/settlement/me?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<SettlementRowApi | null>()).toBeNull();
  });

  it('只有草稿时 200 null', async () => {
    const draft = await inject(
      'POST',
      '/api/settlement/draft',
      managerId,
      MANAGER,
      { periodId },
    );
    expect(draft.statusCode).toBe(201);

    const res = await inject(
      'GET',
      '/api/settlement/me?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<SettlementRowApi | null>()).toBeNull();
  });

  it('发布后返回自己的行，数值与 GET /settlement/:periodId 中该用户一致', async () => {
    const published = await inject(
      'POST',
      '/api/settlement/publish',
      managerId,
      MANAGER,
      { periodId },
    );
    expect(published.statusCode).toBe(200);

    const me = await inject(
      'GET',
      '/api/settlement/me?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(me.statusCode).toBe(200);
    const myRow = me.json<SettlementRowApi | null>();
    expect(myRow).not.toBeNull();
    expect(myRow?.user_id).toBe(engineerId);
    expect(myRow).toMatchObject({
      total_points: 64,
      a_rate: 100,
      a_share: 71.9,
      feedback: 'normal',
      kpi_raw: 64,
      rule_version_no: '3',
    });

    const all = await inject(
      'GET',
      `/api/settlement/${periodId}`,
      engineerId,
      ENGINEER,
    );
    expect(all.statusCode).toBe(200);
    const allBody = all.json<{ rows: SettlementRowApi[] }>();
    const same = allBody.rows.find((item) => item.user_id === engineerId);
    expect(same).toBeDefined();
    expect(myRow).toEqual(same);
  });

  it('无 points.view 的用户 403', async () => {
    const res = await inject(
      'GET',
      '/api/settlement/me?month=2026-12',
      noPermId,
      NOPERM,
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});
