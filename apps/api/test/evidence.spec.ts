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

let ownerId!: number;
let otherId!: number;
let decPeriodId!: number;
let novPeriodId!: number;

let taskMinId!: number;
let taskVersionedId!: number;
let taskSupportId!: number;
let taskLateId!: number;

const OWNER = 'evidence_owner';
const OTHER = 'evidence_other';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST' | 'PUT',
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

async function insertTask(options: {
  ownerId: number;
  status: string;
  periodId: number;
  category?: string;
  sourceType?: string | null;
  month: string;
}): Promise<number> {
  const taskNo = `EV-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, source_type, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A_S', '{}'::jsonb, 7, 'P2', $5,
        $6, $6, 1, 0, '[]'::jsonb, $7, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务 ${taskNo}`,
      options.ownerId,
      options.category ?? 'A',
      options.status,
      `${options.month}-10`,
      options.sourceType ?? null,
      options.periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await db.pool.query(
      `INSERT INTO permission (code) VALUES ('task.evidence') ON CONFLICT (code) DO NOTHING`,
  );
  const role = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('engineer', '工程师', '', 'self', true, false, true)
     RETURNING id`,
  );
  const roleId = role.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
        SELECT $1, id FROM permission WHERE code = 'task.evidence'`,
    [roleId],
  );

  const insertUser = async (username: string): Promise<number> => {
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
  };

  ownerId = await insertUser(OWNER);
  otherId = await insertUser(OTHER);

  const dec = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
  );
  decPeriodId = dec.rows[0]!.id;
  const nov = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2026-11', 'active') RETURNING id`,
  );
  novPeriodId = nov.rows[0]!.id;

  for (let day = 1; day <= 31; day += 1) {
    const date = `2026-12-${pad2(day)}`;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    await db.pool.query(
      `INSERT INTO calendar_day (day, kind) VALUES ($1, $2)`,
      [date, weekday === 0 || weekday === 6 ? 'rest' : 'work'],
    );
  }

  taskMinId = await insertTask({
    ownerId,
    status: 'active',
    periodId: decPeriodId,
    month: '2026-12',
  });
  taskVersionedId = await insertTask({
    ownerId,
    status: 'active',
    periodId: decPeriodId,
    month: '2026-12',
  });
  taskSupportId = await insertTask({
    ownerId,
    status: 'active',
    periodId: decPeriodId,
    category: 'B',
    sourceType: 'support_ticket',
    month: '2026-12',
  });
  taskLateId = await insertTask({
    ownerId,
    status: 'active',
    periodId: novPeriodId,
    month: '2026-11',
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

const TEXT_50 = '证'.repeat(50);

describe('evidence min length', () => {
  it('49 字返回 RULE_EVIDENCE_TOO_SHORT，50 字提交成功', async () => {
    const tooShort = await inject(
      'POST',
      `/api/tasks/${taskMinId}/evidence`,
      ownerId,
      OWNER,
      { text: '证'.repeat(49) },
    );
    expect(tooShort.statusCode).toBe(422);
    expect(tooShort.json<{ code: string }>().code).toBe('RULE_EVIDENCE_TOO_SHORT');

    const ok = await inject(
      'POST',
      `/api/tasks/${taskMinId}/evidence`,
      ownerId,
      OWNER,
      { text: TEXT_50 },
    );
    expect(ok.statusCode).toBe(201);
    expect(ok.json<{ version: number }>().version).toBe(1);

    const nonOwner = await inject(
      'POST',
      `/api/tasks/${taskMinId}/evidence`,
      otherId,
      OTHER,
      { text: TEXT_50 },
    );
    expect(nonOwner.statusCode).toBe(404);
  });
});

describe('evidence versions', () => {
  it('修改生成新版本并递增，验收后锁定', async () => {
    const first = await inject(
      'POST',
      `/api/tasks/${taskVersionedId}/evidence`,
      ownerId,
      OWNER,
      { text: TEXT_50 },
    );
    expect(first.statusCode).toBe(201);
    expect(first.json<{ version: number }>().version).toBe(1);

    const second = await inject(
      'PUT',
      `/api/tasks/${taskVersionedId}/evidence/1`,
      ownerId,
      OWNER,
      { text: `${TEXT_50}补充说明` },
    );
    expect(second.statusCode).toBe(200);
    expect(second.json<{ version: number }>().version).toBe(2);

    const list = await inject(
      'GET',
      `/api/tasks/${taskVersionedId}/evidence`,
      ownerId,
      OWNER,
    );
    expect(list.statusCode).toBe(200);
    const versions = list
      .json<{ items: Array<{ version: number }> }>()
      .items.map((item) => item.version);
    expect(versions).toEqual([2, 1]);

    await db.pool.query(`UPDATE task SET status = 'accepted' WHERE id = $1`, [
      taskVersionedId,
    ]);
    const locked = await inject(
      'PUT',
      `/api/tasks/${taskVersionedId}/evidence/2`,
      ownerId,
      OWNER,
      { text: `${TEXT_50}再次修改` },
    );
    expect(locked.statusCode).toBe(422);
    expect(locked.json<{ code: string }>().code).toBe('RULE_EVIDENCE_LOCKED');
  });
});

describe('support evidence fields', () => {
  it('支持单缺少根因/动作/验证返回 422，补齐后成功', async () => {
    const missing = await inject(
      'POST',
      `/api/tasks/${taskSupportId}/evidence`,
      ownerId,
      OWNER,
      { text: TEXT_50 },
    );
    expect(missing.statusCode).toBe(422);
    expect(missing.json<{ code: string }>().code).toBe('RULE_EVIDENCE_INCOMPLETE');

    const ok = await inject(
      'POST',
      `/api/tasks/${taskSupportId}/evidence`,
      ownerId,
      OWNER,
      { text: `${TEXT_50}根因：接口超时；动作：扩容；验证：监控恢复` },
    );
    expect(ok.statusCode).toBe(201);
  });
});

describe('late evidence', () => {
  it('证据截止后提交 is_late=true', async () => {
    const res = await inject(
      'POST',
      `/api/tasks/${taskLateId}/evidence`,
      ownerId,
      OWNER,
      { text: TEXT_50 },
    );
    expect(res.statusCode).toBe(201);
    expect(res.json<{ is_late: boolean }>().is_late).toBe(true);
  });
});
