import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { PlansService } from '../src/modules/plans/plans.service';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
let plansService!: PlansService;

let engineerId!: number;
let managerId!: number;
let engineerRoleId!: number;
let managerRoleId!: number;
let periodId!: number;
let teamId!: number;
let planId!: number;
let taskAId!: number;
let taskBId!: number;

const ENGINEER = 'plan_engineer';
const MANAGER = 'plan_manager';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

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

async function seedUser(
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

async function insertTask(
  ownerId: number,
  planDays: number,
  dod: unknown,
  status = 'draft',
): Promise<number> {
  const taskNo = `PLAN-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, 7, 'P2', $5,
        '2026-12-01', '2026-12-20', $4, 0, $6::jsonb, $3, $7)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      ownerId,
      planDays,
      status,
      JSON.stringify(dod),
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
  plansService = app.app.get(PlansService);

  for (const code of [
    'mywork.view',
    'task.create',
    'team_plan.view',
    'plan.lock',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  engineerRoleId = await seedRole('engineer', 'self');
  managerRoleId = await seedRole('manager', 'team');
  for (const roleId of [engineerRoleId, managerRoleId]) {
    await grant(roleId, 'mywork.view');
    await grant(roleId, 'task.create');
  }
  await grant(managerRoleId, 'team_plan.view');
  await grant(managerRoleId, 'plan.lock');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '计划测试团队') RETURNING id`,
  );
  teamId = team.rows[0]!.id;

  engineerId = await seedUser(ENGINEER, engineerRoleId, teamId);
  managerId = await seedUser(MANAGER, managerRoleId, teamId);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  // 2026-12 共 23 个工作日，去掉 24、25 两天 → 21 个工作日（标准容量 19.0）。
  for (let day = 1; day <= 31; day += 1) {
    const date = `2026-12-${pad2(day)}`;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const kind =
      date === '2026-12-24' || date === '2026-12-25'
        ? 'rest'
        : weekday === 0 || weekday === 6
          ? 'rest'
          : 'work';
    await db.pool.query(
      `INSERT INTO calendar_day (day, kind) VALUES ($1, $2)`,
      [date, kind],
    );
  }

  taskAId = await insertTask(engineerId, 12, []);
  taskBId = await insertTask(engineerId, 8, []);

  const insertedPlan = await db.pool.query<IdRow>(
    `INSERT INTO monthly_plan (user_id, period_id, status) VALUES ($1, $2, 'draft') RETURNING id`,
    [engineerId, periodId],
  );
  planId = insertedPlan.rows[0]!.id;
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('plan load', () => {
  it('负荷率按 21 个工作日标准容量 19.0 计算，20 人天为 105.3%', async () => {
    const res = await inject(
      'GET',
      '/api/plans/my?month=2026-12',
      engineerId,
      ENGINEER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      id: number;
      status: string;
      tasks: unknown[];
      load: { workdays: number; standardCapacity: number; plannedDays: number; loadRatePercent: number };
    }>();
    planId = body.id;
    expect(body.status).toBe('draft');
    expect(body.tasks).toHaveLength(2);
    expect(body.load).toMatchObject({
      workdays: 21,
      standardCapacity: 19,
      plannedDays: 20,
      loadRatePercent: 105.3,
    });
  });
});

describe('plans my readonly', () => {
  const READONLY_USERNAME = 'plan_readonly_engineer';
  let readonlyUserId!: number;

  beforeAll(async () => {
    readonlyUserId = await seedUser(READONLY_USERNAME, engineerRoleId, teamId);
  });

  it('新用户 GET /plans/my 返回 200 且 status=draft，不写入 monthly_plan', async () => {
    const before = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM monthly_plan
        WHERE user_id = $1
          AND period_id = $2`,
      [readonlyUserId, periodId],
    );
    expect(before.rows[0]!.count).toBe(0);

    const res = await inject(
      'GET',
      '/api/plans/my?month=2026-12',
      readonlyUserId,
      READONLY_USERNAME,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      id: number | null;
      status: string;
      tasks: unknown[];
    }>();
    expect(body.id).toBeNull();
    expect(body.status).toBe('draft');
    expect(body.tasks).toBeInstanceOf(Array);

    const after = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM monthly_plan
        WHERE user_id = $1
          AND period_id = $2`,
      [readonlyUserId, periodId],
    );
    expect(after.rows[0]!.count).toBe(0);
  });

  it('团队计划列表不包含未创建计划的成员，confirm 后才创建行并变为 confirmed', async () => {
    const beforeTeam = await inject(
      'GET',
      '/api/plans/team?month=2026-12',
      managerId,
      MANAGER,
    );
    expect(beforeTeam.statusCode).toBe(200);
    const beforeItems = beforeTeam.json<{
      items: Array<{ user_id: number }>;
    }>().items;
    expect(beforeItems.some((item) => item.user_id === readonlyUserId)).toBe(false);

    const confirmRes = await inject(
      'POST',
      '/api/plans/my/confirm',
      readonlyUserId,
      READONLY_USERNAME,
      { month: '2026-12' },
    );
    expect(confirmRes.statusCode).toBe(200);
    const confirmBody = confirmRes.json<{ id: number; status: string }>();
    expect(confirmBody.id).toBeGreaterThan(0);
    expect(confirmBody.status).toBe('confirmed');

    const row = await db.pool.query<{ status: string }>(
      `SELECT status
         FROM monthly_plan
        WHERE user_id = $1
          AND period_id = $2`,
      [readonlyUserId, periodId],
    );
    expect(row.rows[0]?.status).toBe('confirmed');

    const afterTeam = await inject(
      'GET',
      '/api/plans/team?month=2026-12',
      managerId,
      MANAGER,
    );
    expect(afterTeam.statusCode).toBe(200);
    const afterItems = afterTeam.json<{
      items: Array<{ user_id: number; status: string }>;
    }>().items;
    const found = afterItems.find((item) => item.user_id === readonlyUserId);
    expect(found).toBeDefined();
    expect(found?.status).toBe('confirmed');
  });

  it('已有计划不受只读 GET 影响', async () => {
    const before = await db.pool.query<{ status: string }>(
      `SELECT status FROM monthly_plan WHERE id = $1`,
      [planId],
    );
    const beforeStatus = before.rows[0]!.status;

    await inject(
      'GET',
      '/api/plans/my?month=2026-12',
      engineerId,
      ENGINEER,
    );

    const after = await db.pool.query<{ status: string }>(
      `SELECT status FROM monthly_plan WHERE id = $1`,
      [planId],
    );
    expect(after.rows[0]!.status).toBe(beforeStatus);
  });
});

describe('plan validate', () => {
  it('A 类任务缺 DoD 返回硬阻断', async () => {
    const res = await inject(
      'GET',
      `/api/plans/team/${planId}/validate`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ hardBlocks: Array<{ code: string }>; warnings: unknown[] }>();
    expect(body.hardBlocks.some((item) => item.code === 'PLAN_A_NO_DOD')).toBe(true);
  });
});

describe('plan objection', () => {
  it('确认/异议（需理由）/接受回 draft/拒绝保持 confirmed', async () => {
    let res = await inject(
      'POST',
      '/api/plans/my/confirm',
      engineerId,
      ENGINEER,
      { month: '2026-12' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('confirmed');

    const missingReason = await inject(
      'POST',
      '/api/plans/my/objection',
      engineerId,
      ENGINEER,
      { month: '2026-12', scope: 'A 类任务', reason: '' },
    );
    expect(missingReason.statusCode).toBe(400);

    res = await inject('POST', '/api/plans/my/objection', engineerId, ENGINEER, {
      month: '2026-12',
      scope: 'A 类任务',
      reason: '任务分配与目标不一致',
    });
    expect(res.statusCode).toBe(201);

    res = await inject(
      'POST',
      `/api/plans/team/${planId}/resolve-objection`,
      managerId,
      MANAGER,
      { resolution: '接受并调整', accept: true, reason: '确认分配有误' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('draft');

    await inject('POST', '/api/plans/my/confirm', engineerId, ENGINEER, {
      month: '2026-12',
    });
    await inject('POST', '/api/plans/my/objection', engineerId, ENGINEER, {
      month: '2026-12',
      scope: 'A 类任务',
      reason: '再次提出异议',
    });
    res = await inject(
      'POST',
      `/api/plans/team/${planId}/resolve-objection`,
      managerId,
      MANAGER,
      { resolution: '维持原计划', accept: false, reason: '目标合理' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('confirmed');
  });
});

describe('plan lock', () => {
  it('有硬阻断拒绝锁定；补齐 DoD 后锁定成功，任务字段被锁定', async () => {
    let res = await inject(
      'POST',
      `/api/plans/team/${planId}/lock`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_PLAN_VALIDATION_FAILED');

    await db.pool.query(
      `UPDATE task SET dod_snapshot = $2::jsonb WHERE id = ANY($1::bigint[])`,
      [[taskAId, taskBId], JSON.stringify([{ name: '交付', criteria: '通过', evidence: '报告' }])],
    );

    res = await inject('POST', `/api/plans/team/${planId}/lock`, managerId, MANAGER);
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('locked');

    await db.pool.query(`UPDATE task SET status = 'active' WHERE id = $1`, [taskAId]);
    const patch = await inject('PATCH', `/api/tasks/${taskAId}`, engineerId, ENGINEER, {
      plan_days: 2,
    });
    expect(patch.statusCode).toBe(422);
    expect(patch.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('autoLockOverdue 将超时未锁定计划自动锁定', async () => {
    const eng2 = await db.pool.query<IdRow>(
      `INSERT INTO app_user
         (username, display_name, password_hash, status, token_version)
       VALUES ('plan_engineer2x', '工程师二', 'hash', 'active', 0)
       RETURNING id`,
    );
    const user2 = eng2.rows[0]!.id;
    const plan2 = await db.pool.query<IdRow>(
      `INSERT INTO monthly_plan (user_id, period_id, status) VALUES ($1, $2, 'confirmed') RETURNING id`,
      [user2, periodId],
    );
    const plan2Id = plan2.rows[0]!.id;

    const result = await plansService.autoLockOverdue(new Date('2026-12-20T00:00:00Z'));
    expect(result.locked).toBeGreaterThanOrEqual(1);

    const row = await db.pool.query<{ status: string; auto_locked: boolean }>(
      `SELECT status, auto_locked FROM monthly_plan WHERE id = $1`,
      [plan2Id],
    );
    expect(row.rows[0]).toMatchObject({ status: 'locked', auto_locked: true });
  });
});
