import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import { buildScopeClause, type ScopeContext } from '../../rbac/scope';
import type { TaskStatus } from './task-status';

export interface TaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  project_id: number | null;
  category: string;
  work_type_code: string;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  is_cross_month: boolean;
  period_month: string;
  updated_at: Date;
  created_at: Date;
}

export interface TaskListFilter {
  page: number;
  pageSize: number;
  status?: string;
  month?: string;
  ownerMe?: boolean;
  sort?: string;
}

const SORT_COLUMNS: Record<string, string> = {
  due_date: 't.due_date',
  priority: 't.priority',
  created_at: 't.created_at',
  updated_at: 't.updated_at',
};

const TASK_COLUMNS = `
  t.id,
  t.task_no,
  t.title,
  t.owner_id,
  u.display_name AS owner_name,
  t.project_id,
  t.category,
  t.work_type_code,
  t.fixed_points,
  t.priority,
  t.status,
  t.start_date,
  t.due_date,
  t.plan_days,
  t.progress,
  t.is_cross_month,
  p.month AS period_month,
  t.updated_at,
  t.created_at
`;

const TASK_FROM = `
  FROM task t
  JOIN app_user u ON u.id = t.owner_id
  JOIN period p ON p.id = t.period_id
`;

const FIND_TASK_SQL = `
  SELECT ${TASK_COLUMNS}
    ${TASK_FROM}
   WHERE t.id = $1
`;

const LOCK_TASK_SQL = `
  SELECT id, status, updated_at, xmin::text AS version
    FROM task
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_STATUS_SQL = `
  UPDATE task
     SET status = $2,
         updated_at = $3
   WHERE id = $1
     AND status = $4
     AND xmin::text = $5
`;

const UPDATE_PROGRESS_SQL = `
  UPDATE task
     SET progress = $2,
         updated_at = $3
   WHERE id = $1
     AND xmin::text = $4
`;

const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7)
`;

function scopeColumns() {
  // group/team 的成员列表已经是用户 id，直接落到 owner_id 上。
  return {
    ownerCol: 't.owner_id',
    groupCol: 't.owner_id',
    teamCol: 't.owner_id',
  };
}

@Injectable()
export class TasksFlowRepository {
  async list(
    q: Queryable,
    ctx: ScopeContext,
    filter: TaskListFilter,
  ): Promise<{ items: TaskRow[]; total: number }> {
    const params: unknown[] = [];
    const conditions: string[] = [];

    const scope = buildScopeClause(ctx, scopeColumns(), params.length + 1);
    if (scope.params.length > 0) {
      params.push(...scope.params);
      conditions.push(scope.sql);
    }

    if (filter.status) {
      params.push(filter.status);
      conditions.push(`t.status = $${params.length}`);
    }
    if (filter.month) {
      params.push(filter.month);
      conditions.push(`p.month = $${params.length}`);
    }
    if (filter.ownerMe) {
      params.push(ctx.userId);
      conditions.push(`t.owner_id = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countParams = [...params];

    const sortKey = (filter.sort ?? 'due_date').replace(/^-/, '');
    const sortColumn = SORT_COLUMNS[sortKey] ?? SORT_COLUMNS.due_date;
    const sortDirection = (filter.sort ?? '').startsWith('-') ? 'DESC' : 'ASC';

    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;

    const itemsResult = await q.query<TaskRow>(
      `SELECT ${TASK_COLUMNS} ${TASK_FROM} ${where}
        ORDER BY ${sortColumn} ${sortDirection}, t.id ASC
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count ${TASK_FROM} ${where}`,
      countParams,
    );

    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async findVisible(
    q: Queryable,
    id: number,
    ctx: ScopeContext,
  ): Promise<TaskRow | null> {
    const scope = buildScopeClause(ctx, scopeColumns(), 2);
    const result = await q.query<TaskRow>(
      `${FIND_TASK_SQL} AND ${scope.sql}`,
      [id, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async lockTask(
    q: Queryable,
    id: number,
  ): Promise<{
    id: number;
    status: string;
    updated_at: Date;
    version: string;
  } | null> {
    const result = await q.query<{
      id: number;
      status: string;
      updated_at: Date;
      version: string;
    }>(LOCK_TASK_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateStatus(
    q: Queryable,
    id: number,
    fromStatus: string,
    toStatus: TaskStatus,
    expectedVersion: string,
    now: Date,
  ): Promise<number> {
    const result = await q.query(UPDATE_STATUS_SQL, [
      id,
      toStatus,
      now,
      fromStatus,
      expectedVersion,
    ]);
    return result.rowCount ?? 0;
  }

  async updateProgress(
    q: Queryable,
    id: number,
    progress: number,
    expectedVersion: string,
    now: Date,
  ): Promise<number> {
    const result = await q.query(UPDATE_PROGRESS_SQL, [
      id,
      progress,
      now,
      expectedVersion,
    ]);
    return result.rowCount ?? 0;
  }

  async insertChangeLog(
    q: Queryable,
    input: {
      taskId: number;
      changedBy: number;
      type: string;
      before: unknown;
      after: unknown;
      reason: string | null;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_CHANGE_LOG_SQL, [
      input.taskId,
      input.changedBy,
      input.type,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async listStale(
    q: Queryable,
    ctx: ScopeContext,
    before: Date,
    limit: number,
  ): Promise<TaskRow[]> {
    const scope = buildScopeClause(ctx, scopeColumns(), 3);
    const limitIndex = 3 + scope.params.length;
    const result = await q.query<TaskRow>(
      `SELECT ${TASK_COLUMNS} ${TASK_FROM}
        WHERE ${scope.sql}
          AND t.status = ANY($2::text[])
          AND t.updated_at < $1
        ORDER BY t.updated_at ASC
        LIMIT $${limitIndex}`,
      [before, ['active', 'todo'], ...scope.params, limit],
    );
    return result.rows;
  }
}
