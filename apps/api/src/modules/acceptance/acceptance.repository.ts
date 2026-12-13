import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface QueueRow {
  task_id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  work_type_code: string;
  category: string;
  priority: string;
  status: string;
  is_sampled: boolean;
  due_date: string;
  period_month: string;
  evidence_summary: string | null;
  submitted_at: Date | null;
}

export interface ReviewTaskRow extends QueueRow {
  acceptance_id: number | null;
}

const QUEUE_COLUMNS = `
  t.id AS task_id,
  t.task_no,
  t.title,
  t.owner_id,
  u.display_name AS owner_name,
  t.work_type_code,
  t.category,
  t.priority,
  t.status,
  t.is_sampled,
  t.due_date,
  p.month AS period_month,
  (SELECT e.text
     FROM task_evidence e
    WHERE e.task_id = t.id
    ORDER BY e.version DESC
    LIMIT 1) AS evidence_summary,
  (SELECT e.submitted_at
     FROM task_evidence e
    WHERE e.task_id = t.id
    ORDER BY e.version DESC
    LIMIT 1) AS submitted_at,
  (SELECT a.id FROM acceptance a WHERE a.task_id = t.id) AS acceptance_id
`;

const QUEUE_FROM = `
  FROM task t
  JOIN app_user u ON u.id = t.owner_id
  JOIN period p ON p.id = t.period_id
`;

const FIND_TASK_SQL = `
  SELECT ${QUEUE_COLUMNS}
    ${QUEUE_FROM}
   WHERE t.id = $1
`;

const INSERT_ACCEPTANCE_SQL = `
  INSERT INTO acceptance
    (task_id, reviewer_id, result, reason, mode, is_self_review_exception, decided_at)
  VALUES
    ($1, $2, $3, $4, $5, false, $6)
  ON CONFLICT (task_id) DO NOTHING
`;

const UPDATE_TASK_STATUS_SQL = `
  UPDATE task
     SET status = $2,
         updated_at = $3
   WHERE id = $1
`;

const FIND_AUTO_PASS_CANDIDATES_SQL = `
  SELECT ${QUEUE_COLUMNS}
    ${QUEUE_FROM}
   WHERE t.status = 'pending'
     AND t.is_sampled = false
     AND NOT EXISTS (SELECT 1 FROM acceptance a WHERE a.task_id = t.id)
     AND EXISTS (SELECT 1 FROM task_evidence e WHERE e.task_id = t.id)
   ORDER BY t.id
`;

function scopeColumns() {
  return {
    ownerCol: 't.owner_id',
    groupCol: 't.owner_id',
    teamCol: 't.owner_id',
  };
}

@Injectable()
export class AcceptanceRepository {
  async findQueue(
    q: Queryable,
    ctx: ScopeContext,
    filter: { month?: string; status?: string; workTypeCode?: string },
  ): Promise<QueueRow[]> {
    const scope = buildScopeClause(ctx, scopeColumns(), 2);
    const params: unknown[] = [ctx.userId, ...scope.params];
    const conditions = [
      scope.sql,
      't.owner_id <> $1',
      `t.status = $${params.push(filter.status ?? 'pending')}`,
    ];

    if (filter.month) {
      conditions.push(`p.month = $${params.push(filter.month)}`);
    }
    if (filter.workTypeCode) {
      conditions.push(`t.work_type_code = $${params.push(filter.workTypeCode)}`);
    }

    const result = await q.query<QueueRow>(
      `SELECT ${QUEUE_COLUMNS} ${QUEUE_FROM}
        WHERE ${conditions.join(' AND ')}
        ORDER BY t.due_date ASC, t.id ASC`,
      params,
    );
    return result.rows;
  }

  async findTask(
    q: Queryable,
    id: number,
    ctx: ScopeContext,
  ): Promise<ReviewTaskRow | null> {
    const scope = buildScopeClause(ctx, scopeColumns(), 2);
    const result = await q.query<ReviewTaskRow>(
      `${FIND_TASK_SQL} AND ${scope.sql}`,
      [id, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async insertAcceptance(
    q: Queryable,
    input: {
      taskId: number;
      reviewerId: number | null;
      result: 'pass' | 'fail' | 'auto_pass';
      reason: string | null;
      mode: 'full' | 'sample';
      now: Date;
    },
  ): Promise<boolean> {
    const result = await q.query(INSERT_ACCEPTANCE_SQL, [
      input.taskId,
      input.reviewerId,
      input.result,
      input.reason,
      input.mode,
      input.now,
    ]);
    return (result.rowCount ?? 0) > 0;
  }

  async updateTaskStatus(
    q: Queryable,
    taskId: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_SQL, [taskId, status, now]);
  }

  async findAutoPassCandidates(q: Queryable): Promise<QueueRow[]> {
    const result = await q.query<QueueRow>(FIND_AUTO_PASS_CANDIDATES_SQL);
    return result.rows;
  }
}
