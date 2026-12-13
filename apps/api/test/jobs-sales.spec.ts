import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isWorkday } from '@rdw/shared';

import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import {
  contentOverdueHandler,
} from '../src/jobs/handlers/sales/content-overdue.handler';
import {
  supportConfirmHandler,
} from '../src/jobs/handlers/sales/support-confirm.handler';

interface IdRow {
  id: number;
}

let db!: TestDatabase;

const NOW = new Date('2026-12-16T10:00:00+08:00');

function workdaysAgo(n: number, hour = 12): Date {
  const cursor = new Date(`${NOW.toISOString().slice(0, 10)}T00:00:00Z`);
  let counted = 0;
  while (counted < n) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (isWorkday(cursor.toISOString().slice(0, 10), [], [])) {
      counted += 1;
    }
  }
  const date = cursor.toISOString().slice(0, 10);
  return new Date(`${date}T${String(hour).padStart(2, '0')}:00:00+08:00`);
}

async function insertUser(username: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, status, token_version)
     VALUES ($1, $1, 'hash', 'active', 0)
     RETURNING id`,
    [username],
  );
  return result.rows[0]!.id;
}

async function insertBoss(username: string): Promise<number> {
  const role = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ('boss', 'boss', '', 'all', true, true, true)
     ON CONFLICT (code) DO UPDATE SET name = excluded.name
     RETURNING id`,
  );
  const roleId = role.rows[0]!.id;
  const userId = await insertUser(username);
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [userId, roleId],
  );
  return userId;
}

async function insertDemand(input: {
  demandNo: string;
  submitterId: number;
  reviewerId: number;
  updatedAt: Date;
  status?: string;
}): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO content_demand
       (demand_no, title, kind, submitter_id, status, reviewer_id, updated_at)
     VALUES ($1, $2, 'ARTICLE', $3, $4, $5, $6)
     RETURNING id`,
    [
      input.demandNo,
      `需求 ${input.demandNo}`,
      input.submitterId,
      input.status ?? 'POOLED',
      input.reviewerId,
      input.updatedAt,
    ],
  );
  return result.rows[0]!.id;
}

async function insertTicket(input: {
  ticketNo: string;
  submitterId: number;
  updatedAt: Date;
  status?: string;
}): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO support_ticket
       (ticket_no, customer, issue, submitter_id, priority, tier, status, updated_at)
     VALUES ($1, '客户 A', '问题', $2, 'P2', 'S2', $3, $4)
     RETURNING id`,
    [
      input.ticketNo,
      input.submitterId,
      input.status ?? 'CLOSED',
      input.updatedAt,
    ],
  );
  return result.rows[0]!.id;
}

function makeNotify() {
  return async (
    userId: number,
    event: string,
    vars: Record<string, unknown>,
  ): Promise<void> => {
    await db.pool.query(
      `INSERT INTO notification (user_id, event, title, body, link)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId,
        event,
        event,
        JSON.stringify(vars),
        typeof vars.link === 'string' ? vars.link : null,
      ],
    );
  };
}

async function notificationsByLink(link: string) {
  const result = await db.pool.query<{ user_id: number; event: string; body: string }>(
    `SELECT user_id, event, body FROM notification WHERE link = $1 ORDER BY id`,
    [link],
  );
  return result.rows;
}

beforeAll(async () => {
  db = await createTestDatabase();
}, 120000);

afterAll(async () => {
  await db?.drop();
}, 120000);

describe('job content overdue', () => {
  it('超 2 个工作日提醒、超 5 个工作日升级 BOSS，重复调用不重复通知', async () => {
    const reviewerId = await insertUser('job_reviewer');
    const submitterId = await insertUser('job_submitter');
    const bossId = await insertBoss('job_boss');
    const threeDays = await insertDemand({
      demandNo: 'CD-JOB-3',
      submitterId,
      reviewerId,
      updatedAt: workdaysAgo(3),
    });
    const sixDays = await insertDemand({
      demandNo: 'CD-JOB-6',
      submitterId,
      reviewerId,
      updatedAt: workdaysAgo(6),
    });
    void threeDays;
    void sixDays;

    const notify = makeNotify();
    const deps = {
      db: db.pool,
      now: NOW,
      params: {
        contentEvalRemindWorkdays: 2,
        contentEvalEscalateWorkdays: 5,
      },
      notify,
    };

    const first = await contentOverdueHandler(deps);
    expect(first.reminded).toBe(2);
    expect(first.escalated).toBe(1);

    const threeRows = await notificationsByLink('CD-JOB-3');
    expect(threeRows).toHaveLength(1);
    expect(threeRows[0]).toMatchObject({
      user_id: reviewerId,
      event: 'content.eval_overdue',
    });
    expect(threeRows[0]?.body).toContain('CD-JOB-3');

    const sixRows = await notificationsByLink('CD-JOB-6');
    expect(sixRows.some((row) => row.event === 'content.eval_escalated')).toBe(true);
    const escalated = sixRows.find((row) => row.event === 'content.eval_escalated');
    expect(escalated?.user_id).toBe(bossId);
    expect(escalated?.body).toContain('reviewerName');

    const second = await contentOverdueHandler(deps);
    expect(second.reminded).toBe(0);
    expect(second.escalated).toBe(0);
    expect(await notificationsByLink('CD-JOB-3')).toHaveLength(1);
  });

  it('未超时不通知', async () => {
    const reviewerId = await insertUser('job_reviewer2');
    const submitterId = await insertUser('job_submitter2');
    await insertDemand({
      demandNo: 'CD-JOB-1',
      submitterId,
      reviewerId,
      updatedAt: workdaysAgo(1),
    });

    const result = await contentOverdueHandler({
      db: db.pool,
      now: NOW,
      params: {
        contentEvalRemindWorkdays: 2,
        contentEvalEscalateWorkdays: 5,
      },
      notify: makeNotify(),
    });
    expect(result.reminded).toBe(0);
    expect(await notificationsByLink('CD-JOB-1')).toHaveLength(0);
  });
});

describe('job support confirm', () => {
  it('超时提醒提交人，重复调用不重复通知；未超时不通知', async () => {
    const submitterId = await insertUser('job_sales');
    await insertTicket({
      ticketNo: 'ST-JOB-4',
      submitterId,
      updatedAt: workdaysAgo(4),
    });
    await insertTicket({
      ticketNo: 'ST-JOB-1',
      submitterId,
      updatedAt: workdaysAgo(1),
    });

    const deps = {
      db: db.pool,
      now: NOW,
      params: { supportConfirmWorkdays: 3 },
      notify: makeNotify(),
    };
    const first = await supportConfirmHandler(deps);
    expect(first.reminded).toBe(1);

    const rows = await notificationsByLink('ST-JOB-4');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      user_id: submitterId,
      event: 'support.confirm_overdue',
    });
    expect(rows[0]?.body).toContain('ST-JOB-4');

    const second = await supportConfirmHandler(deps);
    expect(second.reminded).toBe(0);
    expect(await notificationsByLink('ST-JOB-4')).toHaveLength(1);
    expect(await notificationsByLink('ST-JOB-1')).toHaveLength(0);
  });
});
