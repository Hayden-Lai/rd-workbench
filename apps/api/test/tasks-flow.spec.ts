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

let bossId!: number;
let eng1Id!: number;
let eng2Id!: number;
let managerId!: number;
let outsiderId!: number;
let groupLeaderId!: number;

const ids: Record<string, number> = {};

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

async function seedRole(
  code: string,
  dataScope: string,
  immutable = false,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, $3, true)
     RETURNING id`,
    [code, dataScope, immutable],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, permissionCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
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
  taskNo: string,
  ownerId: number,
  status: string,
  periodId: number,
  updatedAtOld = false,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, $4, 'P2', $5,
        '2026-12-01', '2026-12-10', 1, 0, '{}'::jsonb, $3, $6)
     RETURNING id`,
    [taskNo, `任务 ${taskNo}`, ownerId, 7, status, periodId],
  );
  const id = result.rows[0]!.id;
  if (updatedAtOld) {
    await db.pool.query(
      `UPDATE task SET updated_at = now() - interval '4 days' WHERE id = $1`,
      [id],
    );
  }
  return id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

    for (const code of ['mywork.view', 'task.progress', 'team_plan.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const bossRole = await seedRole('boss', 'all', true);
  const engineerRole = await seedRole('engineer', 'self');
  const groupLeaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  for (const roleId of [bossRole, engineerRole, groupLeaderRole, managerRole]) {
    await grant(roleId, 'mywork.view');
      await grant(roleId, 'task.progress');
  }

  const team1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '研发一团队') RETURNING id`,
  );
  const group1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id) VALUES ('group', '后端组', $1) RETURNING id`,
    [team1.rows[0]!.id],
  );
  const team2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '销售支持团队') RETURNING id`,
  );

  bossId = await seedUser('flow_boss', bossRole, null);
  eng1Id = await seedUser('flow_eng1', engineerRole, group1.rows[0]!.id);
  eng2Id = await seedUser('flow_eng2', engineerRole, group1.rows[0]!.id);
  managerId = await seedUser('flow_manager', managerRole, team1.rows[0]!.id);
  outsiderId = await seedUser('flow_outsider', engineerRole, team2.rows[0]!.id);
  groupLeaderId = await seedUser(
    'flow_leader',
    groupLeaderRole,
    group1.rows[0]!.id,
  );

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  const periodId = period.rows[0]!.id;

  ids.bossTask = await insertTask(`FLOW-B-${randomBytes(3).toString('hex')}`, bossId, 'draft', periodId);
  ids.eng1Task = await insertTask(`FLOW-E1-${randomBytes(3).toString('hex')}`, eng1Id, 'draft', periodId);
  ids.eng2Task = await insertTask(`FLOW-E2-${randomBytes(3).toString('hex')}`, eng2Id, 'active', periodId);
  ids.managerTask = await insertTask(`FLOW-M-${randomBytes(3).toString('hex')}`, managerId, 'active', periodId);
  ids.outsiderTask = await insertTask(`FLOW-O-${randomBytes(3).toString('hex')}`, outsiderId, 'active', periodId);
  ids.pendingTask = await insertTask(`FLOW-P-${randomBytes(3).toString('hex')}`, bossId, 'pending', periodId);
  ids.staleTask = await insertTask(
    `FLOW-S-${randomBytes(3).toString('hex')}`,
    eng1Id,
    'active',
    periodId,
    true,
  );
  ids.cancelTask = await insertTask(`FLOW-C-${randomBytes(3).toString('hex')}`, eng1Id, 'draft', periodId);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('task state machine', () => {
  it('draft→todo→active→blocked→active→pending→accepted 全链路生效', async () => {
    let res = await inject('POST', `/api/tasks/${ids.bossTask}/transition`, bossId, 'flow_boss', { to: 'todo' });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('todo');

    for (const to of ['active', 'blocked', 'active', 'pending', 'accepted'] as const) {
      res = await inject('POST', `/api/tasks/${ids.bossTask}/transition`, bossId, 'flow_boss', { to });
      expect(res.statusCode).toBe(200);
      expect(res.json<{ status: string }>().status).toBe(to);
    }

    const illegal = await inject('POST', `/api/tasks/${ids.bossTask}/transition`, bossId, 'flow_boss', { to: 'active' });
    expect(illegal.statusCode).toBe(422);
    expect(illegal.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('pending→rejected→active 可流转', async () => {
    let res = await inject('POST', `/api/tasks/${ids.pendingTask}/transition`, bossId, 'flow_boss', { to: 'rejected' });
    expect(res.statusCode).toBe(200);
    res = await inject('POST', `/api/tasks/${ids.pendingTask}/transition`, bossId, 'flow_boss', { to: 'active' });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('active');
  });
});

describe('task scope', () => {
  it('工程师仅本人、组长本组、经理团队、BOSS 全部；越权详情 404', async () => {
    const engineerList = await inject('GET', '/api/tasks', eng1Id, 'flow_eng1');
    expect(engineerList.statusCode).toBe(200);
    const engineerOwners = engineerList
      .json<{ items: Array<{ owner_id: number }> }>()
      .items.map((item) => item.owner_id);
    expect(engineerOwners.length).toBeGreaterThan(0);
    expect(engineerOwners.every((ownerId) => ownerId === eng1Id)).toBe(true);

    const leaderList = await inject('GET', '/api/tasks', groupLeaderId, 'flow_leader');
    const leaderOwners = new Set(
      leaderList.json<{ items: Array<{ owner_id: number }> }>().items.map((item) => item.owner_id),
    );
    expect(leaderOwners).toEqual(new Set([eng1Id, eng2Id]));

    const managerList = await inject('GET', '/api/tasks', managerId, 'flow_manager');
    const managerOwners = new Set(
      managerList.json<{ items: Array<{ owner_id: number }> }>().items.map((item) => item.owner_id),
    );
    expect(managerOwners).toEqual(new Set([eng1Id, eng2Id, managerId]));

    const bossList = await inject('GET', '/api/tasks', bossId, 'flow_boss');
    const bossOwners = new Set(
      bossList.json<{ items: Array<{ owner_id: number }> }>().items.map((item) => item.owner_id),
    );
    expect(bossOwners.size).toBeGreaterThanOrEqual(4);
    expect(bossOwners.has(outsiderId)).toBe(true);

    const forbiddenDetail = await inject('GET', `/api/tasks/${ids.eng2Task}`, eng1Id, 'flow_eng1');
    expect(forbiddenDetail.statusCode).toBe(404);
  });
});

describe('blocked and stale', () => {
  it('阻塞必须填原因和跟进日，3 天未更新任务进入 stale', async () => {
    const missingReason = await inject('POST', `/api/tasks/${ids.eng2Task}/block`, eng2Id, 'flow_eng2', {
      follow_up_date: '2026-12-20',
    });
    expect(missingReason.statusCode).toBe(400);

    const missingDate = await inject('POST', `/api/tasks/${ids.eng2Task}/block`, eng2Id, 'flow_eng2', {
      reason: '等待第三方接口',
    });
    expect(missingDate.statusCode).toBe(400);

    const blocked = await inject('POST', `/api/tasks/${ids.eng2Task}/block`, eng2Id, 'flow_eng2', {
      reason: '等待第三方接口',
      follow_up_date: '2026-12-20',
    });
    expect(blocked.statusCode).toBe(200);
    expect(blocked.json<{ status: string }>().status).toBe('blocked');

    const stale = await inject('GET', '/api/tasks/stale', eng1Id, 'flow_eng1');
    expect(stale.statusCode).toBe(200);
    const idsInStale = stale.json<{ items: Array<{ id: number }> }>().items.map((item) => item.id);
    expect(idsInStale).toContain(ids.staleTask);
  });
});

describe('cancel flag', () => {
  it('取消任务后写 cancel_prepaid_reversal 变更记录', async () => {
    const res = await inject('POST', `/api/tasks/${ids.cancelTask}/transition`, eng1Id, 'flow_eng1', {
      to: 'cancelled',
      reason: '需求取消',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('cancelled');

    const log = await db.pool.query<{ type: string }>(
      `SELECT type FROM task_change_log
        WHERE task_id = $1 AND type = 'cancel_prepaid_reversal'`,
      [ids.cancelTask],
    );
    expect(log.rows).toHaveLength(1);
  });
});
