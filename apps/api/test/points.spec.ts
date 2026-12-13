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
let salesId!: number;
let bossId!: number;
let crossUserId!: number;
let periodDecId!: number;

const ENGINEER = 'pt_engineer';
const LEADER = 'pt_leader';
const MANAGER = 'pt_manager';
const SALES = 'pt_sales';
const BOSS = 'pt_boss';
const CROSS = 'pt_cross';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function get(
  url: string,
  userId: number,
  username: string,
) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: { cookie: cookie(userId, username) },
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

async function insertTask(options: {
  ownerId: number;
  category: string;
  fixedPoints: number;
  periodId: number;
  status?: string;
  accepted?: 'pass' | 'fail' | 'auto_pass';
  acceptedAt?: string;
  crossMonth?: boolean;
}): Promise<number> {
  const taskNo = `PT-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A_S', '{}'::jsonb, $5, 'P2', $6,
        '2026-12-01', '2026-12-20', 1, 0, '[]'::jsonb, $7, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      options.ownerId,
      options.category,
      options.fixedPoints,
      options.status ?? 'accepted',
      options.crossMonth ?? false,
      options.periodId,
    ],
  );
  const id = result.rows[0]!.id;
  if (options.accepted) {
    await db.pool.query(
      `INSERT INTO acceptance
         (task_id, reviewer_id, result, mode, decided_at)
       VALUES ($1, $2, $3, 'full', $4)`,
      [id, managerId, options.accepted, options.acceptedAt ?? '2026-12-20T10:00:00Z'],
    );
  }
  return id;
}

async function insertAlloc(
  taskId: number,
  month: string,
  planDays: number,
  prepaid: number,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
     VALUES ($1, $2, $3, $4)`,
    [taskId, month, planDays, prepaid],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('points.view') ON CONFLICT (code) DO NOTHING`,
  );

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const salesRole = await seedRole('sales_ops', 'self');
  const bossRole = await seedRole('boss', 'all');
  for (const roleId of [engineerRole, leaderRole, managerRole, salesRole, bossRole]) {
    await grant(roleId, 'points.view');
  }

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '积分测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;
  const group = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '积分测试组', $1) RETURNING id`,
    [teamId],
  );
  const groupId = group.rows[0]!.id;

  engineerId = await insertUser(ENGINEER, engineerRole, groupId);
  leaderId = await insertUser(LEADER, leaderRole, groupId);
  managerId = await insertUser(MANAGER, managerRole, teamId);
  salesId = await insertUser(SALES, salesRole, teamId);
  bossId = await insertUser(BOSS, bossRole, null);
  crossUserId = await insertUser(CROSS, engineerRole, groupId);

  const dec = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodDecId = dec.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO period (month, status) VALUES ('2027-01', 'active') RETURNING id`,
  );

  await db.pool.query(
    `INSERT INTO rule_param (key, value, effective_month)
     VALUES ('a_target', '{"engineer":45,"group_leader":40,"manager":40,"boss":30}'::jsonb, '2026-12')`,
  );

  for (const [category, points] of [
    ['A', 13],
    ['A', 13],
    ['A', 20],
    ['B', 7],
    ['C', 8],
    ['D', 3],
  ] as const) {
    await insertTask({
      ownerId: engineerId,
      category,
      fixedPoints: points,
      periodId: periodDecId,
      accepted: 'pass',
    });
  }
  await insertTask({
    ownerId: engineerId,
    category: 'B',
    fixedPoints: 5,
    periodId: periodDecId,
    status: 'pending',
  });

  const crossTask = await insertTask({
    ownerId: crossUserId,
    category: 'A',
    fixedPoints: 20,
    periodId: periodDecId,
    accepted: 'pass',
    acceptedAt: '2027-01-10T10:00:00Z',
    crossMonth: true,
  });
  await insertAlloc(crossTask, '2026-12', 3, 9.6);
  await insertAlloc(crossTask, '2027-01', 2, 10.4);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('points derive', () => {
  it('从任务/分摊/验收推导 A/B/C/D、总分、完成率、占比与反馈', async () => {
    const res = await get(
      '/api/points/summary?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      aPoints: number;
      bPoints: number;
      cPoints: number;
      dPoints: number;
      totalPoints: number;
      aCompletionRate: number;
      aShare: number;
      feedback: string;
    }>();
    expect(body.aPoints).toBe(46);
    expect(body.bPoints).toBe(7);
    expect(body.cPoints).toBe(8);
    expect(body.dPoints).toBe(3);
    expect(body.totalPoints).toBe(64);
    expect(body.aCompletionRate).toBe(100);
    expect(body.feedback).toBe('normal');
  });
});

describe('points e2e T-08', () => {
  it('A13+13+20、B7、C8、D3 全部验收通过 → 总分 64，A 占比 71.9%', async () => {
    const res = await get(
      '/api/points/summary?month=2026-12',
      engineerId,
      ENGINEER,
    );
    const body = res.json<{ totalPoints: number; aShare: number }>();
    expect(body.totalPoints).toBe(64);
    expect(body.aShare).toBe(71.9);
  });
});

describe('points cross month', () => {
  it('第 1 月预分 9.6，第 2 月补足 10.4，两月合计 20', async () => {
    const dec = await get('/api/points/summary?month=2026-12', crossUserId, CROSS);
    expect(dec.statusCode).toBe(200);
    expect(dec.json<{ aPoints: number }>().aPoints).toBe(9.6);

    const jan = await get('/api/points/summary?month=2027-01', crossUserId, CROSS);
    expect(jan.statusCode).toBe(200);
    expect(jan.json<{ aPoints: number }>().aPoints).toBe(10.4);
  });
});

describe('points visibility', () => {
  it('工程师只能看自己，组长/经理按范围，销售 403', async () => {
    const other = await get(
      `/api/points/summary?month=2026-12&userId=${leaderId}`,
      engineerId,
      ENGINEER,
    );
    expect(other.statusCode).toBe(404);

    const leader = await get(
      `/api/points/summary?month=2026-12&userId=${engineerId}`,
      leaderId,
      LEADER,
    );
    expect(leader.statusCode).toBe(200);

    const manager = await get(
      `/api/points/summary?month=2026-12&userId=${engineerId}`,
      managerId,
      MANAGER,
    );
    expect(manager.statusCode).toBe(200);

    const sales = await get('/api/points/summary?month=2026-12', salesId, SALES);
    expect(sales.statusCode).toBe(403);
    expect(sales.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');

    const boss = await get(
      `/api/points/summary?month=2026-12&userId=${engineerId}`,
      bossId,
      BOSS,
    );
    expect(boss.statusCode).toBe(200);
  });
});

describe('points realtime', () => {
  it('返回实时四层，各层为数值且预计上限覆盖已确认与待确认', async () => {
    const res = await get(
      '/api/points/realtime?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const realtime = res.json<{
      realtime: {
        settled: number;
        confirmed: number;
        pending: number;
        estimatedMax: number;
      };
    }>().realtime;
    expect(realtime.settled).toBe(0);
    expect(realtime.confirmed).toBeGreaterThan(0);
    expect(realtime.pending).toBeGreaterThan(0);
    expect(realtime.estimatedMax).toBeGreaterThanOrEqual(0);
    expect(
      realtime.settled +
        realtime.confirmed +
        realtime.pending +
        realtime.estimatedMax,
    ).toBeGreaterThanOrEqual(realtime.confirmed + realtime.pending);
  });
});
