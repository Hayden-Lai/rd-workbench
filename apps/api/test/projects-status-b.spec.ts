import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import {
  addWorkdays,
  countWorkdays,
  isWorkday,
} from '../src/modules/projects/project-workdays';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let eAId!: number;
let eBId!: number;

let pActivePauseId!: number;
let pActiveCancelId!: number;
let pPausedShiftId!: number;
let pPausedManualId!: number;
let pPaused422Id!: number;
let pCancelledId!: number;

let tShiftId!: number;
let tManualId!: number;
let tActiveId!: number;
let tAcceptedId!: number;
let periodId!: number;

const EA = 'proj_status_ea';
const EB = 'proj_status_eb';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function injectPost(
  userId: number,
  username: string,
  url: string,
  payload: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      'content-type': 'application/json',
    },
    payload: JSON.stringify(payload),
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

let taskSeq = 0;

async function insertTask(opts: {
  projectId: number;
  ownerId: number;
  status: string;
  startDate: string;
  dueDate: string;
  isCrossMonth?: boolean;
}): Promise<number> {
  taskSeq += 1;
  const taskNo = `PRJ-TSK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 10, 'P2', $5, $6, $7, 1.0, 0, '[]'::jsonb, $8, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      opts.ownerId,
      opts.projectId,
      opts.status,
      opts.startDate,
      opts.dueDate,
      opts.isCrossMonth ?? false,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

function formatDateUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateUtc(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error('无效日期字符串');
  }

  const yearText = match[1];
  const monthText = match[2];
  const dayText = match[3];

  if (!yearText || !monthText || !dayText) {
    throw new Error('无效日期字符串');
  }

  return new Date(
    Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText)),
  );
}

function subtractWorkdays(dateStr: string, n: number): string {
  let cursor = parseDateUtc(dateStr);
  while (n > 0) {
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    if (isWorkday(formatDateUtc(cursor))) {
      n -= 1;
    }
  }
  return formatDateUtc(cursor);
}

function todayBeijing(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const map = new Map(parts.map((part) => [part.type, part.value]));
  return `${map.get('year')}-${map.get('month')}-${map.get('day')}`;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['*', 'project.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const pausedDate = subtractWorkdays(todayBeijing(), 3);
  const pausedAt = `${pausedDate}T12:00:00+08:00`;

  const p1 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-PAUSE', '暂停成功项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActivePauseId = p1.rows[0]!.id;

  const p2 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCEL', '取消活动项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActiveCancelId = p2.rows[0]!.id;

  const p3 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-SHIFT', '恢复顺延项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedShiftId = p3.rows[0]!.id;

  const p4 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-MANUAL', '恢复手动项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedManualId = p4.rows[0]!.id;

  const p5 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-P422', '暂停非法项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPaused422Id = p5.rows[0]!.id;

  const p6 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCELLED', '已取消项目', '', 'M', 'P2', 'cancelled', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pCancelledId = p6.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [pActivePauseId, eBId],
  );

  tShiftId = await insertTask({
    projectId: pPausedShiftId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-06',
    dueDate: '2025-01-20',
    isCrossMonth: false,
  });

  tManualId = await insertTask({
    projectId: pPausedManualId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-28',
    dueDate: '2025-01-31',
    isCrossMonth: false,
  });

  tActiveId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });

  tAcceptedId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'accepted',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status b', () => {
  it('addWorkdays 跨周末顺延', () => {
    expect(addWorkdays('2025-01-10', 3)).toBe('2025-01-15');
  });

  it('addWorkdays n=0 返回原日期', () => {
    expect(addWorkdays('2025-01-06', 0)).toBe('2025-01-06');
  });

  it('addWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)).toBe(
      '2025-01-15',
    );
  });

  it('countWorkdays 跨周末', () => {
    expect(countWorkdays('2025-01-10', '2025-01-14')).toBe(2);
  });

  it('countWorkdays 起止相同为 0', () => {
    expect(countWorkdays('2025-01-06', '2025-01-06')).toBe(0);
  });

  it('countWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)).toBe(
      2,
    );
  });

  it('pause 缺少 reason 返回 400', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      {},
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('pause 成功 status 变为 paused', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '客户项目暂停，等待硬件到位' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string; paused_at: unknown }>();
    expect(body.status).toBe('paused');
    expect(body.paused_at).not.toBeNull();

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM project_status_log
        WHERE project_id = $1`,
      [pActivePauseId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('非 active 项目 pause 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPaused422Id}/pause`,
      { reason: '暂停非法项目' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('eB 普通成员 pause 返回 403', async () => {
    const res = await injectPost(
      eBId,
      EB,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '普通成员尝试暂停' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('resume 同月任务 due_date 顺延 3 个工作日', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedShiftId}/resume`,
      { reason: '硬件已到位，恢复项目' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.shifted_task_ids).toContain(tShiftId);
    expect(body.needs_manual_adjust).not.toContain(tShiftId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tShiftId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-09');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-23');

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM task_change_log
        WHERE task_id = $1
          AND type = 'system_adjust'`,
      [tShiftId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('resume 跨月任务进入 needs_manual_adjust 且日期不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedManualId}/resume`,
      { reason: '恢复项目但存在跨月任务' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.needs_manual_adjust).toContain(tManualId);
    expect(body.shifted_task_ids).not.toContain(tManualId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tManualId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-28');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-31');
  });

  it('cancel active 任务变 cancelled、accepted 任务不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActiveCancelId}/cancel`,
      { reason: '项目终止' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ cancelled_task_ids: number[] }>();
    expect(body.cancelled_task_ids).toContain(tActiveId);
    expect(body.cancelled_task_ids).not.toContain(tAcceptedId);

    const activeTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tActiveId],
    );
    expect(activeTask.rows[0]!.status).toBe('cancelled');

    const acceptedTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tAcceptedId],
    );
    expect(acceptedTask.rows[0]!.status).toBe('accepted');
  });

  it('已 cancelled 项目再 cancel 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pCancelledId}/cancel`,
      { reason: '重复取消' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});
