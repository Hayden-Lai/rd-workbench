import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DbService } from '../src/db/db.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { acceptanceAutoPassHandler } from '../src/jobs/handlers/acceptance-auto-pass.handler';
import { cycleTimeoutReminderHandler } from '../src/jobs/handlers/cycle-timeout-reminder.handler';
import { evidenceReminderHandler } from '../src/jobs/handlers/evidence-reminder.handler';
import { planAutoLockHandler } from '../src/jobs/handlers/plan-auto-lock.handler';
import { settlementOverdueReminderHandler } from '../src/jobs/handlers/settlement-overdue-reminder.handler';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let deps: { db: DbService; audit: AuditService };

let engineerId!: number;
let leaderId!: number;
let managerId!: number;
let bossId!: number;
let periodDecId!: number;
let periodNovId!: number;
let planId!: number;
let pendingTaskId!: number;
let evidence3TaskId!: number;
let evidence1TaskId!: number;
let cycleTaskId!: number;
let requestId!: number;

const NOW = new Date('2026-12-14T02:00:00Z');

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function insertUser(
  username: string,
  roleId: number,
): Promise<number> {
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

async function insertTask(
  ownerId: number,
  periodId: number,
  status: string,
): Promise<number> {
  const taskNo = `JC-${randomBytes(4).toString('hex')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days,
        progress, dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, 'A', 'A_S', '{}'::jsonb, 7, 'P2', $4,
        '2026-12-01', '2026-12-20', 1, 0, '[]'::jsonb, $3, $5)
     RETURNING id`,
    [taskNo, `任务 ${taskNo}`, ownerId, status, periodId],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  deps = {
    db: app.app.get(DbService),
    audit: app.app.get(AuditService),
  };

  const engineerRole = await seedRole('engineer', 'self');
  const leaderRole = await seedRole('group_leader', 'group');
  const managerRole = await seedRole('manager', 'team');
  const bossRole = await seedRole('boss', 'all');
  engineerId = await insertUser('jc_engineer', engineerRole);
  leaderId = await insertUser('jc_leader', leaderRole);
  managerId = await insertUser('jc_manager', managerRole);
  bossId = await insertUser('jc_boss', bossRole);

  const dec = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status, timeline)
     VALUES ('2026-12', 'active', $1::jsonb)
     RETURNING id`,
    [
      JSON.stringify({
        lock_at: '2026-12-10T10:00:00Z',
        acceptance_deadline: '2026-12-10T10:00:00Z',
        evidence_due: '2026-12-17T10:00:00+08:00',
        settlement_due: '2026-12-01T10:00:00+08:00',
      }),
    ],
  );
  periodDecId = dec.rows[0]!.id;
  const nov = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status, timeline)
     VALUES ('2026-11', 'active', $1::jsonb)
     RETURNING id`,
    [JSON.stringify({ evidence_due: '2026-12-15T10:00:00+08:00' })],
  );
  periodNovId = nov.rows[0]!.id;

  const plan = await db.pool.query<IdRow>(
    `INSERT INTO monthly_plan (user_id, period_id, status, confirmed_at)
     VALUES ($1, $2, 'confirmed', '2026-12-05T10:00:00Z')
     RETURNING id`,
    [engineerId, periodDecId],
  );
  planId = plan.rows[0]!.id;

  pendingTaskId = await insertTask(engineerId, periodDecId, 'pending');
  evidence3TaskId = await insertTask(engineerId, periodDecId, 'active');
  evidence1TaskId = await insertTask(engineerId, periodNovId, 'active');
  cycleTaskId = await insertTask(engineerId, periodDecId, 'active');

  const request = await db.pool.query<IdRow>(
    `INSERT INTO cycle_change_request
       (task_id, applicant_id, approver_id, before, after, reason, status,
        count_no, created_at, updated_at)
     VALUES ($1, $2, $3, '{}'::jsonb, '{}'::jsonb, $4, 'pending', 1,
             '2026-12-08T02:00:00Z', '2026-12-08T02:00:00Z')
     RETURNING id`,
    [cycleTaskId, engineerId, leaderId, '业务需求调整需要延后交付两周时间并同步客户'],
  );
  requestId = request.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO settlement_batch (period_id, status, version)
     VALUES ($1, 'draft', 1)`,
    [periodDecId],
  );
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('job auto lock', () => {
  it('锁定日 18:00 后自动锁定已确认计划并记录审计', async () => {
    const count = await planAutoLockHandler(NOW, deps);
    expect(count).toBeGreaterThanOrEqual(1);

    const plan = await db.pool.query<{
      status: string;
      auto_locked: boolean;
      locked_by: number | null;
    }>(`SELECT status, auto_locked, locked_by FROM monthly_plan WHERE id = $1`, [
      planId,
    ]);
    expect(plan.rows[0]).toMatchObject({
      status: 'locked',
      auto_locked: true,
      locked_by: null,
    });

    const audit = await db.pool.query<{ reason: string }>(
      `SELECT reason FROM audit_log
        WHERE action = 'plan.auto_lock' AND target_id = $1
        ORDER BY id DESC LIMIT 1`,
      [String(planId)],
    );
    expect(audit.rows[0]?.reason).toBe('超时自动锁定');
  });
});

describe('job auto pass', () => {
  it('验收截止后未抽中任务自动通过且不重复处理', async () => {
    const first = await acceptanceAutoPassHandler(NOW, deps);
    expect(first).toBeGreaterThanOrEqual(1);

    const row = await db.pool.query<{ result: string; mode: string }>(
      `SELECT result, mode FROM acceptance WHERE task_id = $1`,
      [pendingTaskId],
    );
    expect(row.rows[0]).toMatchObject({ result: 'auto_pass', mode: 'sample' });

    const task = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [pendingTaskId],
    );
    expect(task.rows[0]?.status).toBe('accepted');

    const second = await acceptanceAutoPassHandler(NOW, deps);
    expect(second).toBe(0);

    const count = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM acceptance WHERE task_id = $1`,
      [pendingTaskId],
    );
    expect(count.rows[0]?.count).toBe(1);
  });
});

describe('job reminders', () => {
  it('证据 3/1 个工作日提醒去重', async () => {
    const first = await evidenceReminderHandler(NOW, deps);
    expect(first).toBeGreaterThanOrEqual(2);

    const rows = await db.pool.query<{ event: string }>(
      `SELECT event FROM notification WHERE event = 'evidence.reminder'`,
    );
    expect(rows.rows.length).toBeGreaterThanOrEqual(2);

    const links = await db.pool.query<{ link: string }>(
      `SELECT link FROM notification WHERE event = 'evidence.reminder'`,
    );
    const linkSet = links.rows.map((row) => row.link);
    expect(linkSet).toContain(`/tasks/${evidence3TaskId}?reminder=3`);
    expect(linkSet).toContain(`/tasks/${evidence1TaskId}?reminder=1`);

    const again = await evidenceReminderHandler(NOW, deps);
    expect(again).toBe(0);
  });

  it('周期变更 2 个工作日未审批提醒审批人与 BOSS', async () => {
    const first = await cycleTimeoutReminderHandler(NOW, deps);
    expect(first).toBeGreaterThanOrEqual(2);

    const recipients = await db.pool.query<{ user_id: number }>(
      `SELECT user_id FROM notification
        WHERE event = 'cycle.timeout' AND link = $1`,
      [`/cycle-change/${requestId}`],
    );
    const ids = recipients.rows.map((row) => row.user_id);
    expect(ids).toContain(leaderId);
    expect(ids).toContain(bossId);

    const again = await cycleTimeoutReminderHandler(NOW, deps);
    expect(again).toBe(0);
  });

  it('结算草稿超 5 个工作日提醒经理与 BOSS', async () => {
    const first = await settlementOverdueReminderHandler(NOW, deps);
    expect(first).toBeGreaterThanOrEqual(2);

    const recipients = await db.pool.query<{ user_id: number }>(
      `SELECT user_id FROM notification
        WHERE event = 'settlement.overdue' AND link = $1`,
      [`/settlement/${periodDecId}`],
    );
    const ids = recipients.rows.map((row) => row.user_id);
    expect(ids).toContain(managerId);
    expect(ids).toContain(bossId);

    const again = await settlementOverdueReminderHandler(NOW, deps);
    expect(again).toBe(0);
  });
});
