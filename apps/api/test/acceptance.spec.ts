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
let reviewerId!: number;
let periodId!: number;

let taskAcceptId!: number;
let taskSelfId!: number;
let taskRejectId!: number;
let taskFullId!: number;
let taskAutoId!: number;
let taskBatchEngId!: number;
let taskBatchOwnId!: number;

let taskEmptyAcceptNoBodyId!: number;
let taskEmptyAcceptBodyId!: number;
let taskEmptyRejectNoReasonId!: number;
let taskEmptyRejectReasonId!: number;
let taskEmptyRejectLongReasonId!: number;

const ENGINEER = 'acc_engineer';
const REVIEWER = 'acc_reviewer';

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

async function insertTask(options: {
  ownerId: number;
  category?: string;
  workTypeCode?: string;
  priority?: string;
  status?: string;
}): Promise<number> {
  const taskNo = `ACC-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, $5, '{}'::jsonb, 7, $6, $7,
        '2026-12-01', '2026-12-20', 1, 0, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      options.ownerId,
      options.category ?? 'A',
      options.workTypeCode ?? 'A_S',
      options.priority ?? 'P2',
      options.status ?? 'pending',
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

async function insertEvidence(taskId: number): Promise<void> {
  await db.pool.query(
    `INSERT INTO task_evidence (task_id, version, text, submitted_at)
     VALUES ($1, 1, $2, now())`,
    [taskId, '证'.repeat(60)],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['task.create', 'mywork.view', 'acceptance.review']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }
  const engineerRole = await seedRole('engineer', 'self');
  const managerRole = await seedRole('manager', 'team');
  for (const roleId of [engineerRole, managerRole]) {
    await grant(roleId, 'task.create');
    await grant(roleId, 'mywork.view');
  }
  await grant(managerRole, 'acceptance.review');

  const team = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('team', '验收测试团队') RETURNING id`,
  );
  const teamId = team.rows[0]!.id;
  engineerId = await insertUser(ENGINEER, engineerRole, teamId);
  reviewerId = await insertUser(REVIEWER, managerRole, teamId);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  taskAcceptId = await insertTask({ ownerId: engineerId });
  taskSelfId = await insertTask({ ownerId: reviewerId });
  taskRejectId = await insertTask({ ownerId: engineerId });
  taskFullId = await insertTask({
    ownerId: engineerId,
    workTypeCode: 'A_L',
  });
  taskAutoId = await insertTask({ ownerId: engineerId });
  taskBatchEngId = await insertTask({
    ownerId: engineerId,
    workTypeCode: 'A_L',
  });
  taskBatchOwnId = await insertTask({ ownerId: reviewerId });

  taskEmptyAcceptNoBodyId = await insertTask({ ownerId: engineerId });
  taskEmptyAcceptBodyId = await insertTask({ ownerId: engineerId });
  taskEmptyRejectNoReasonId = await insertTask({ ownerId: engineerId });
  taskEmptyRejectReasonId = await insertTask({ ownerId: engineerId });
  taskEmptyRejectLongReasonId = await insertTask({ ownerId: engineerId });

  for (const taskId of [
    taskAcceptId,
    taskSelfId,
    taskRejectId,
    taskFullId,
    taskAutoId,
    taskBatchEngId,
    taskBatchOwnId,
    taskEmptyAcceptNoBodyId,
    taskEmptyAcceptBodyId,
    taskEmptyRejectNoReasonId,
    taskEmptyRejectReasonId,
    taskEmptyRejectLongReasonId,
  ]) {
    await insertEvidence(taskId);
  }
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('accept self review', () => {
  it('队列不含自己的任务，验收自己的任务返回 PERM_SELF_REVIEW', async () => {
    const queue = await inject('GET', '/api/acceptance/queue', reviewerId, REVIEWER);
    expect(queue.statusCode).toBe(200);
    const ids = queue
      .json<{ items: Array<{ task_id: number }> }>()
      .items.map((item) => item.task_id);
    expect(ids).not.toContain(taskSelfId);
    expect(ids).not.toContain(taskBatchOwnId);
    expect(ids).toContain(taskAcceptId);

    const self = await inject(
      'POST',
      `/api/acceptance/${taskSelfId}/accept`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(self.statusCode).toBe(403);
    expect(self.json<{ code: string }>().code).toBe('PERM_SELF_REVIEW');
  });
});

describe('accept reject', () => {
  it('驳回必须填原因；驳回回 active；通过后不可撤回', async () => {
    const missing = await inject(
      'POST',
      `/api/acceptance/${taskRejectId}/reject`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(missing.statusCode).toBe(422);
    expect(missing.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');

    const rejected = await inject(
      'POST',
      `/api/acceptance/${taskRejectId}/reject`,
      reviewerId,
      REVIEWER,
      { reason: '证据不足' },
    );
    expect(rejected.statusCode).toBe(200);
    expect(rejected.json<{ status: string }>().status).toBe('active');

    const accepted = await inject(
      'POST',
      `/api/acceptance/${taskAcceptId}/accept`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json<{ status: string }>().status).toBe('accepted');

    const again = await inject(
      'POST',
      `/api/acceptance/${taskAcceptId}/accept`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(again.statusCode).toBe(422);
    expect(again.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});

describe('auto pass', () => {
  it('未抽中任务截止后自动通过，重复执行不重复处理；全验不自动通过', async () => {
    const first = await inject('POST', '/api/acceptance/auto-pass', reviewerId, REVIEWER, {
      now: '2030-01-01T00:00:00.000Z',
    });
    expect(first.statusCode).toBe(200);
    expect(first.json<{ processed: number }>().processed).toBeGreaterThanOrEqual(1);

    const row = await db.pool.query<{ result: string }>(
      `SELECT result FROM acceptance WHERE task_id = $1`,
      [taskAutoId],
    );
    expect(row.rows[0]?.result).toBe('auto_pass');

    const full = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [taskFullId],
    );
    expect(full.rows[0]?.status).toBe('pending');

    const second = await inject('POST', '/api/acceptance/auto-pass', reviewerId, REVIEWER, {
      now: '2030-01-01T00:00:00.000Z',
    });
    expect(second.json<{ processed: number }>().processed).toBe(0);
  });
});

describe('batch exclude', () => {
  it('批量通过自动排除自己的任务并返回 excluded', async () => {
    const res = await inject('POST', '/api/acceptance/batch-accept', reviewerId, REVIEWER, {
      taskIds: [String(taskBatchEngId), String(taskBatchOwnId)],
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ processed: number; excluded: number }>();
    expect(body).toEqual({ processed: 1, excluded: 1 });
  });
});

describe('full verify', () => {
  it('全验任务不会被自动通过，仍需人工验收', async () => {
    const accepted = await inject(
      'POST',
      `/api/acceptance/${taskFullId}/accept`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json<{ status: string }>().status).toBe('accepted');
  });
});

describe('acceptance empty body', () => {
  it('accept 不带 body、带 {} 都返回 200 且任务变 accepted', async () => {
    const noBody = await inject(
      'POST',
      `/api/acceptance/${taskEmptyAcceptNoBodyId}/accept`,
      reviewerId,
      REVIEWER,
    );
    expect(noBody.statusCode).toBe(200);
    expect(noBody.json<{ status: string }>().status).toBe('accepted');

    const withBody = await inject(
      'POST',
      `/api/acceptance/${taskEmptyAcceptBodyId}/accept`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(withBody.statusCode).toBe(200);
    expect(withBody.json<{ status: string }>().status).toBe('accepted');
  });

  it('reject 带/不带 reason 的行为符合现有规则，非法 reason 仍 422', async () => {
    const missing = await inject(
      'POST',
      `/api/acceptance/${taskEmptyRejectNoReasonId}/reject`,
      reviewerId,
      REVIEWER,
    );
    expect(missing.statusCode).toBe(422);
    expect(missing.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');

    const empty = await inject(
      'POST',
      `/api/acceptance/${taskEmptyRejectNoReasonId}/reject`,
      reviewerId,
      REVIEWER,
      {},
    );
    expect(empty.statusCode).toBe(422);
    expect(empty.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');

    const withReason = await inject(
      'POST',
      `/api/acceptance/${taskEmptyRejectReasonId}/reject`,
      reviewerId,
      REVIEWER,
      { reason: '证据不足' },
    );
    expect(withReason.statusCode).toBe(200);
    expect(withReason.json<{ status: string }>().status).toBe('active');

    const longReason = await inject(
      'POST',
      `/api/acceptance/${taskEmptyRejectLongReasonId}/reject`,
      reviewerId,
      REVIEWER,
      { reason: 'x'.repeat(2001) },
    );
    expect(longReason.statusCode).toBe(422);
  });
});
