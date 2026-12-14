import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildContentScopeClause,
  type ContentScopeContext,
} from '../content-scope';

export interface FlowDemandRow {
  id: number;
  demand_no: string;
  title: string;
  audience: string | null;
  expected_at: string | null;
  kind: string;
  refs: string | null;
  format: string | null;
  submitter_id: number;
  status: string;
  reviewer_id: number | null;
  claimer_id: number | null;
  task_id: number | null;
  collaborator_id: number | null;
  collaborator_share: number | null;
  updated_at: Date;
  created_at: Date;
}

export interface FlowTaskRow {
  id: number;
  task_no: string;
  owner_id: number;
  fixed_points: number;
  status: string;
}

const COLUMNS = `
  id, demand_no, title, audience, expected_at, kind, refs, format,
  submitter_id, status, reviewer_id, claimer_id, task_id,
  collaborator_id, collaborator_share, updated_at, created_at
`;

const FIND_SQL = `SELECT ${COLUMNS} FROM content_demand WHERE id = $1`;

const CLAIM_SQL = `
  UPDATE content_demand
     SET claimer_id = $2,
         status = 'CLAIMED',
         updated_at = $3
   WHERE id = $1 AND claimer_id IS NULL AND status IN ('POOLED', 'APPROVED')
   RETURNING ${COLUMNS}
`;

const ASSIGN_SQL = `
  UPDATE content_demand
     SET claimer_id = $2,
         status = 'CLAIMED',
         updated_at = $3
   WHERE id = $1 AND status IN ('POOLED', 'APPROVED')
   RETURNING ${COLUMNS}
`;

const UPDATE_STATUS_SQL = `
  UPDATE content_demand
     SET status = $2,
         updated_at = $3
   WHERE id = $1 AND status = $4
   RETURNING ${COLUMNS}
`;

const INSERT_TASK_SQL = `
  INSERT INTO task
    (task_no, title, owner_id, category, work_type_code, work_type_snapshot,
     fixed_points, priority, status, start_date, due_date, plan_days,
     progress, dod_snapshot, source_type, source_id, created_by, period_id,
     created_at, updated_at)
  VALUES
    ($1, $2, $3, 'C', $4, $5::jsonb, $6, 'P2', 'todo', $7, $8, $9,
     0, '[]'::jsonb, 'content_demand', $10, $11, $12, $13, $13)
  RETURNING id, task_no, owner_id, fixed_points, status
`;

const LINK_TASK_SQL = `
  UPDATE content_demand SET task_id = $2, updated_at = $3 WHERE id = $1
`;

const TASKS_ACCEPTED_SQL = `
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE status = 'accepted')::int AS accepted
    FROM task
   WHERE source_type = 'content_demand' AND source_id = $1
`;

const OVERDUE_BASE = `SELECT ${COLUMNS} FROM content_demand`;

const PERIOD_SQL = `SELECT id, month FROM period WHERE month = $1`;

const INSERT_EVENT_SQL = `
  INSERT INTO content_demand_event
    (demand_id, from_status, to_status, actor_id, comment, created_at)
  VALUES ($1, $2, $3, $4, $5, $6)
`;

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
export class ContentFlowRepository {
  async findById(q: Queryable, id: number): Promise<FlowDemandRow | null> {
    const result = await q.query<FlowDemandRow>(FIND_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findByIdVisible(
    q: Queryable,
    id: number,
    ctx: ContentScopeContext,
  ): Promise<FlowDemandRow | null> {
    const scope = buildContentScopeClause(ctx, 2);
    const sql = `SELECT ${COLUMNS} FROM content_demand WHERE id = $1 AND ${scope.sql}`;
    const result = await q.query<FlowDemandRow>(sql, [id, ...scope.params]);
    return result.rows[0] ?? null;
  }

  async findByIdForQueueAction(
    q: Queryable,
    id: number,
    ctx: ContentScopeContext,
  ): Promise<FlowDemandRow | null> {
    const scope = buildContentScopeClause(ctx, 2);
    const sql = `SELECT ${COLUMNS} FROM content_demand
       WHERE id = $1
         AND (${scope.sql} OR status IN ('POOLED', 'APPROVED'))`;
    const result = await q.query<FlowDemandRow>(sql, [id, ...scope.params]);
    return result.rows[0] ?? null;
  }

  async claim(
    q: Queryable,
    id: number,
    claimerId: number,
    now: Date,
  ): Promise<FlowDemandRow | null> {
    const result = await q.query<FlowDemandRow>(CLAIM_SQL, [id, claimerId, now]);
    return result.rows[0] ?? null;
  }

  async assign(
    q: Queryable,
    id: number,
    assigneeId: number,
    now: Date,
  ): Promise<FlowDemandRow | null> {
    const result = await q.query<FlowDemandRow>(ASSIGN_SQL, [
      id,
      assigneeId,
      now,
    ]);
    return result.rows[0] ?? null;
  }

  async updateStatus(
    q: Queryable,
    id: number,
    from: string,
    to: string,
    now: Date,
  ): Promise<FlowDemandRow | null> {
    const result = await q.query<FlowDemandRow>(UPDATE_STATUS_SQL, [
      id,
      to,
      now,
      from,
    ]);
    return result.rows[0] ?? null;
  }

  async insertTask(
    q: Queryable,
    input: {
      taskNo: string;
      title: string;
      ownerId: number;
      workTypeCode: string;
      snapshot: string;
      fixedPoints: number;
      startDate: string;
      dueDate: string;
      planDays: number;
      demandId: number;
      createdBy: number;
      periodId: number;
      now: Date;
    },
  ): Promise<FlowTaskRow> {
    const result = await q.query<FlowTaskRow>(INSERT_TASK_SQL, [
      input.taskNo,
      input.title,
      input.ownerId,
      input.workTypeCode,
      input.snapshot,
      input.fixedPoints,
      input.startDate,
      input.dueDate,
      input.planDays,
      input.demandId,
      input.createdBy,
      input.periodId,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) throw new Error('生成内容任务失败');
    return row;
  }

  async linkTask(
    q: Queryable,
    id: number,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(LINK_TASK_SQL, [id, taskId, now]);
  }

  async countAccepted(
    q: Queryable,
    demandId: number,
  ): Promise<{ total: number; accepted: number }> {
    const result = await q.query<{ total: number; accepted: number }>(
      TASKS_ACCEPTED_SQL,
      [demandId],
    );
    return result.rows[0] ?? { total: 0, accepted: 0 };
  }

  async listOverdue(
    q: Queryable,
    ctx: ContentScopeContext,
    cutoff: Date,
  ): Promise<FlowDemandRow[]> {
    const scope = buildContentScopeClause(ctx, 1);
    const params: unknown[] = [...scope.params, cutoff];
    const sql = `${OVERDUE_BASE}
      WHERE (${scope.sql})
        AND status IN ('POOLED', 'APPROVED')
        AND updated_at < $${params.length}
      ORDER BY updated_at ASC, id ASC`;
    const result = await q.query<FlowDemandRow>(sql, params);
    return result.rows;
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

  async insertEvent(
    q: Queryable,
    input: {
      demandId: number;
      fromStatus: string | null;
      toStatus: string;
      actorId: number;
      comment: string | null;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_EVENT_SQL, [
      input.demandId,
      input.fromStatus,
      input.toStatus,
      input.actorId,
      input.comment,
      input.now,
    ]);
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }
}
