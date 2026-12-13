import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';

export interface TierTicketRow {
  id: number;
  ticket_no: string;
  customer: string;
  model: string | null;
  fw_version: string | null;
  issue: string;
  repro: string | null;
  expected_at: string | null;
  contact: string | null;
  submitter_id: number;
  priority: string;
  tier: string;
  status: string;
  assignee_id: number | null;
  root_cause: string | null;
  action: string | null;
  verification: string | null;
  confirmed_at: Date | null;
  task_id: number | null;
  tier_status: string;
  converted_to_project: boolean;
  is_duplicate: boolean;
}

export interface TierEventRow {
  id: number;
  ticket_id: number;
  from_status: string | null;
  to_status: string;
  actor_id: number;
  comment: string | null;
  created_at: Date;
}

export interface CreatedTaskRow {
  id: number;
  task_no: string;
  fixed_points: number;
}

const TICKET_COLUMNS = `
  id, ticket_no, customer, model, fw_version, issue, repro, expected_at,
  contact, submitter_id, priority, tier, status, assignee_id, root_cause,
  action, verification, confirmed_at, task_id, tier_status,
  converted_to_project, is_duplicate
`;

const FIND_TICKET_SQL = `
  SELECT ${TICKET_COLUMNS} FROM support_ticket WHERE id = $1
`;

const UPDATE_TIER_SQL = `
  UPDATE support_ticket
     SET tier_status = $2,
         updated_at = $3
   WHERE id = $1
`;

const MARK_DUPLICATE_SQL = `
  UPDATE support_ticket
     SET is_duplicate = true,
         tier_status = 'approved',
         updated_at = $2
   WHERE id = $1
`;

const UPDATE_EVIDENCE_SQL = `
  UPDATE support_ticket
     SET root_cause = $2,
         action = $3,
         verification = $4,
         status = 'PENDING_DEV_ACCEPT',
         updated_at = $5
   WHERE id = $1
`;

const UPDATE_STATUS_SQL = `
  UPDATE support_ticket
     SET status = $2,
         updated_at = $3
   WHERE id = $1
`;

const UPDATE_CONFIRMED_SQL = `
  UPDATE support_ticket
     SET confirmed_at = $2,
         status = 'CLOSED',
         updated_at = $2
   WHERE id = $1
`;

const UPDATE_REOPEN_SQL = `
  UPDATE support_ticket
     SET status = 'IN_PROGRESS',
         confirmed_at = NULL,
         updated_at = $2
   WHERE id = $1
`;

const UPDATE_CONVERTED_SQL = `
  UPDATE support_ticket
     SET converted_to_project = true,
         updated_at = $2
   WHERE id = $1
`;

const SET_TASK_ID_SQL = `
  UPDATE support_ticket
     SET task_id = $2,
         updated_at = $3
   WHERE id = $1
`;

const INSERT_EVENT_SQL = `
  INSERT INTO support_ticket_event
    (ticket_id, from_status, to_status, actor_id, comment, created_at)
  VALUES ($1, $2, $3, $4, $5, $6)
  RETURNING id, ticket_id, from_status, to_status, actor_id, comment, created_at
`;

const LAST_EVENT_TO_SQL = `
  SELECT created_at
    FROM support_ticket_event
   WHERE ticket_id = $1 AND to_status = $2
   ORDER BY created_at DESC
   LIMIT 1
`;

const INSERT_TASK_SQL = `
  INSERT INTO task
    (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
     fixed_points, priority, status, start_date, due_date, plan_days,
     progress, dod_snapshot, source_type, source_id, created_by, period_id,
     created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, 'active', $9, $9, $10,
     0, '[]'::jsonb, 'support_ticket', $11, $12, $13, $14, $14)
  RETURNING id, task_no, fixed_points
`;

const CANCEL_TASK_SQL = `
  UPDATE task SET status = 'cancelled', updated_at = $2 WHERE id = $1
`;

const FIND_TASK_SQL = `
  SELECT id, task_no, fixed_points FROM task WHERE id = $1
`;

const DUPLICATE_SQL = `
  SELECT t.id
    FROM support_ticket t
   WHERE t.id <> $1
     AND lower(t.customer) = lower($2)
     AND lower(COALESCE(t.model, '')) = lower($3)
     AND lower(COALESCE(t.fw_version, '')) = lower($4)
     AND lower(regexp_replace(t.issue, '[[:space:][:punct:]]', '', 'g'))
         = lower(regexp_replace($5, '[[:space:][:punct:]]', '', 'g'))
     AND EXISTS (
       SELECT 1 FROM task k
        WHERE k.source_type = 'support_ticket'
          AND k.source_id = t.id
          AND k.category = 'B'
          AND k.status <> 'cancelled'
     )
   LIMIT 1
`;

const SCORE_SUM_SQL = `
  SELECT COALESCE(sum(k.fixed_points), 0)::numeric AS total
    FROM task k
    JOIN period p ON p.id = k.period_id
   WHERE k.owner_id = $1
     AND p.month = $2
     AND k.category = 'B'
     AND k.source_type = 'support_ticket'
     AND k.status <> 'cancelled'
`;

const PERIOD_SQL = `SELECT id, month FROM period WHERE month = $1`;

const ROLE_CODES_SQL = `
  SELECT DISTINCT r.code
    FROM (
           SELECT ur.role_id FROM user_role ur WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id FROM app_user au
            WHERE au.id = $1 AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id
   WHERE r.is_active = true
`;

@Injectable()
export class TierRepository {
  async findTicket(q: Queryable, id: number): Promise<TierTicketRow | null> {
    const result = await q.query<TierTicketRow>(FIND_TICKET_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateTierStatus(
    q: Queryable,
    id: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TIER_SQL, [id, status, now]);
  }

  async markDuplicate(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(MARK_DUPLICATE_SQL, [id, now]);
  }

  async updateEvidence(
    q: Queryable,
    id: number,
    evidence: { rootCause: string; action: string; verification: string },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_EVIDENCE_SQL, [
      id,
      evidence.rootCause,
      evidence.action,
      evidence.verification,
      now,
    ]);
  }

  async updateStatus(
    q: Queryable,
    id: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_STATUS_SQL, [id, status, now]);
  }

  async confirm(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(UPDATE_CONFIRMED_SQL, [id, now]);
  }

  async reopen(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(UPDATE_REOPEN_SQL, [id, now]);
  }

  async markConverted(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(UPDATE_CONVERTED_SQL, [id, now]);
  }

  async setTaskId(
    q: Queryable,
    id: number,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SET_TASK_ID_SQL, [id, taskId, now]);
  }

  async insertEvent(
    q: Queryable,
    input: {
      ticketId: number;
      fromStatus: string | null;
      toStatus: string;
      actorId: number;
      comment: string | null;
      now: Date;
    },
  ): Promise<TierEventRow> {
    const result = await q.query<TierEventRow>(INSERT_EVENT_SQL, [
      input.ticketId,
      input.fromStatus,
      input.toStatus,
      input.actorId,
      input.comment,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) throw new Error('写入支持单事件失败');
    return row;
  }

  async findLastEventTo(
    q: Queryable,
    ticketId: number,
    status: string,
  ): Promise<Date | null> {
    const result = await q.query<{ created_at: Date }>(LAST_EVENT_TO_SQL, [
      ticketId,
      status,
    ]);
    return result.rows[0]?.created_at ?? null;
  }

  async createTask(
    q: Queryable,
    input: {
      taskNo: string;
      title: string;
      ownerId: number;
      category: string;
      workTypeCode: string;
      fixedPoints: number;
      priority: string;
      date: string;
      planDays: number;
      ticketId: number;
      createdBy: number;
      periodId: number;
      now: Date;
    },
  ): Promise<CreatedTaskRow> {
    const result = await q.query<CreatedTaskRow>(INSERT_TASK_SQL, [
      input.taskNo,
      input.title,
      input.ownerId,
      input.category,
      input.workTypeCode,
      JSON.stringify({ code: input.workTypeCode }),
      input.fixedPoints,
      input.priority,
      input.date,
      input.planDays,
      input.ticketId,
      input.createdBy,
      input.periodId,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) throw new Error('生成支持任务失败');
    return row;
  }

  async cancelTask(q: Queryable, taskId: number, now: Date): Promise<void> {
    await q.query(CANCEL_TASK_SQL, [taskId, now]);
  }

  async findTask(q: Queryable, taskId: number): Promise<CreatedTaskRow | null> {
    const result = await q.query<CreatedTaskRow>(FIND_TASK_SQL, [taskId]);
    return result.rows[0] ?? null;
  }

  async findDuplicate(
    q: Queryable,
    input: {
      ticketId: number;
      customer: string;
      model: string;
      fwVersion: string;
      issue: string;
    },
  ): Promise<number | null> {
    const result = await q.query<{ id: number }>(DUPLICATE_SQL, [
      input.ticketId,
      input.customer,
      input.model,
      input.fwVersion,
      input.issue,
    ]);
    return result.rows[0]?.id ?? null;
  }

  async scoreSum(
    q: Queryable,
    userId: number,
    month: string,
  ): Promise<number> {
    const result = await q.query<{ total: string }>(SCORE_SUM_SQL, [
      userId,
      month,
    ]);
    return Number(result.rows[0]?.total ?? 0);
  }

  async findPeriod(
    q: Queryable,
    month: string,
  ): Promise<{ id: number; month: string } | null> {
    const result = await q.query<{ id: number; month: string }>(PERIOD_SQL, [
      month,
    ]);
    return result.rows[0] ?? null;
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }
}
