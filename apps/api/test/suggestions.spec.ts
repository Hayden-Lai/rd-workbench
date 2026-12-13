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
let lowUserId!: number;
let userOneId!: number;
let userTwoId!: number;
let userOneTaskId!: number;
let userTwoTaskId!: number;
let periodId!: number;

function cookie(userId: number, username: string): string {
  return `rdw_session=${fastify.jwt.sign({ sub: userId, username, tv: 0 })}`;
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

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, token_version)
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

async function insertTask(input: {
  taskNo: string;
  ownerId: number;
  category: 'A' | 'B' | 'C' | 'D';
  status: string;
  fixedPoints: number;
  dueDate: string;
}): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES ($1::text, $1::text, $2, $3, $4, '{}'::jsonb, $5, 'P2', $6, '2026-12-01', $7,
             0, 100, '[]'::jsonb, $2, $8)
     RETURNING id`,
    [
      input.taskNo,
      input.ownerId,
      input.category,
      `T_${input.category}`,
      input.fixedPoints,
      input.status,
      input.dueDate,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('suggestions.view') ON CONFLICT (code) DO NOTHING`,
  );
  const role = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('engineer', '工程师', '', 'self', true, false, true)
     RETURNING id`,
  );
  const roleId = role.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = 'suggestions.view'`,
    [roleId],
  );

  lowUserId = await insertUser('sugg_low', roleId);
  userOneId = await insertUser('sugg_one', roleId);
  userTwoId = await insertUser('sugg_two', roleId);

  const period = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  periodId = period.rows[0]!.id;

  for (const [ownerId, prefix] of [
    [userOneId, 'U1'],
    [userTwoId, 'U2'],
  ] as const) {
    for (const [category, points] of [
      ['A', 80],
      ['B', 10],
      ['C', 5],
      ['D', 4],
    ] as const) {
      await insertTask({
        taskNo: `${prefix}-${category}`,
        ownerId,
        category,
        status: 'accepted',
        fixedPoints: points,
        dueDate: '2026-12-20',
      });
    }
  }
  userOneTaskId = await insertTask({
    taskNo: 'U1-OVERDUE',
    ownerId: userOneId,
    category: 'A',
    status: 'active',
    fixedPoints: 10,
    dueDate: '2026-12-01',
  });
  userTwoTaskId = await insertTask({
    taskNo: 'U2-OVERDUE',
    ownerId: userTwoId,
    category: 'A',
    status: 'active',
    fixedPoints: 10,
    dueDate: '2026-12-01',
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('suggestion limits', () => {
  it('最多 3 条、按优先级排序，P0/P1 不可忽略', async () => {
    const res = await inject(
      'GET',
      '/api/suggestions?month=2026-12',
      lowUserId,
      'sugg_low',
    );
    expect(res.statusCode).toBe(200);
    const items = res.json<{
      items: Array<{ id: string; priority: number; ruleCode: string }>;
      total: number;
    }>().items;
    expect(items.length).toBeLessThanOrEqual(3);
    const priorities = items.map((item) => item.priority);
    expect([...priorities].sort((a, b) => b - a)).toEqual(priorities);
    expect(items[0]?.priority).toBeGreaterThanOrEqual(90);

    const ignore = await inject(
      'POST',
      `/api/suggestions/${items[0]!.id}/dismiss`,
      lowUserId,
      'sugg_low',
      { action: 'ignore' },
    );
    expect(ignore.statusCode).toBe(422);
    expect(ignore.json<{ code: string }>().code).toBe(
      'RULE_SUGGESTION_CANNOT_IGNORE',
    );
  });
});

describe('suggestion privacy', () => {
  it('24 小时内 id 相同，且只使用本人任务', async () => {
    const first = await inject(
      'GET',
      '/api/suggestions?month=2026-12',
      userOneId,
      'sugg_one',
    );
    expect(first.statusCode).toBe(200);
    const firstItems = first.json<{
      items: Array<{ id: string; ruleCode: string; targetId?: string }>;
    }>().items;
    const overdue = firstItems.find((item) => item.ruleCode === 'R9');
    expect(overdue?.targetId).toBe(String(userOneTaskId));

    const second = await inject(
      'GET',
      '/api/suggestions?month=2026-12',
      userOneId,
      'sugg_one',
    );
    const secondItems = second.json<{ items: Array<{ id: string }> }>().items;
    expect(secondItems.map((item) => item.id)).toEqual(
      firstItems.map((item) => item.id),
    );

    const other = await inject(
      'GET',
      '/api/suggestions?month=2026-12',
      userTwoId,
      'sugg_two',
    );
    const otherOverdue = other
      .json<{ items: Array<{ ruleCode: string; targetId?: string }> }>()
      .items.find((item) => item.ruleCode === 'R9');
    expect(otherOverdue?.targetId).toBe(String(userTwoTaskId));
    expect(otherOverdue?.targetId).not.toBe(String(userOneTaskId));
  });
});
