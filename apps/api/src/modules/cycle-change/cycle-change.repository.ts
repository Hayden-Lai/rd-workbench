import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface CycleTaskRow {
  id: number;
  owner_id: number;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  is_cross_month: boolean;
  period_id: number;
  fixed_points: number;
}

export interface CycleRequestRow {
  id: number;
  task_id: number;
  applicant_id: number;
  approver_id: number | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  count_no: number;
  before: { startDate: string; dueDate: string; planDays: number };
  after: {
    startDate: string;
    dueDate: string;
    planDays: number;
    monthAlloc?: Array<{ month: string; planDays: number }>;
  };
  decided_at: Date | null;
  created_at: Date;
}

export interface MonthAllocRow {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

const TASK_COLUMNS = `
  id, owner_id, status, start_date, due_date, plan_days, is_cross_month,
  period_id, fixed_points
`;

const FIND_TASK_FOR_UPDATE_SQL = `
  SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
   FOR UPDATE
`;

const FIND_TASK_SQL = `
  SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
`;

const COUNT_REQUESTS_SQL = `
  SELECT count(*)::int AS count
    FROM cycle_change_request
   WHERE task_id = $1
`;

const COUNT_PENDING_SQL = `
  SELECT count(*)::int AS count
    FROM cycle_change_request
   WHERE task_id = $1
     AND status = 'pending'
`;

const INSERT_REQUEST_SQL = `
  INSERT INTO cycle_change_request
    (task_id, applicant_id, approver_id, before, after, reason, status,
     count_no, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4::jsonb, $5::jsonb, $6, 'pending', $7, $8, $8)
  RETURNING id, task_id, applicant_id, approver_id, reason, status, count_no,
            before, after, decided_at, created_at
`;

const FIND_REQUEST_SQL = `
  SELECT id, task_id, applicant_id, approver_id, reason, status, count_no,
         before, after, decided_at, created_at
    FROM cycle_change_request
   WHERE id = $1
`;

const LOCK_REQUEST_SQL = `
  SELECT id, task_id, applicant_id, approver_id, reason, status, count_no,
         before, after, decided_at, created_at
    FROM cycle_change_request
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_REQUEST_SQL = `
  UPDATE cycle_change_request
     SET status = $2,
         approver_id = COALESCE($3, approver_id),
         decided_at = $4,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'cycle_change', $3::jsonb, $4::jsonb, $5, $6)
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         plan_days = $4,
         updated_at = $5
   WHERE id = $1
`;

const DELETE_ALLOCS_SQL = `
  DELETE FROM task_month_alloc
   WHERE task_id = $1
`;

const INSERT_ALLOC_SQL = `
  INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points)
  VALUES ($1, $2, $3, $4)
`;

const FIND_ALLOCS_SQL = `
  SELECT month, plan_days, prepaid_points
    FROM task_month_alloc
   WHERE task_id = $1
   ORDER BY month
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

const FIND_APPROVER_SQL = `
  SELECT u.id
    FROM app_user u
    JOIN user_role ur ON ur.user_id = u.id
    JOIN role r ON r.id = ur.role_id
   WHERE r.code = $1
     AND u.status = 'active'
     AND u.id <> $2
   ORDER BY
     (u.org_unit_id = (SELECT org_unit_id FROM app_user WHERE id = $2)) DESC,
     u.id
   LIMIT 1
`;

const LIST_REQUESTS_BASE = `
  SELECT c.id, c.task_id, c.applicant_id, c.approver_id, c.reason, c.status,
         c.count_no, c.before, c.after, c.decided_at, c.created_at
    FROM cycle_change_request c
    JOIN task t ON t.id = c.task_id
`;

const PENDING_OVERDUE_SQL = `
  SELECT c.id, c.task_id, c.applicant_id, c.approver_id, c.reason, c.status,
         c.count_no, c.before, c.after, c.decided_at, c.created_at
    FROM cycle_change_request c
   WHERE c.status = 'pending'
     AND c.created_at < $1
   ORDER BY c.created_at
`;

@Injectable()
export class CycleChangeRepository {
  async findTaskForUpdate(
    q: Queryable,
    taskId: number,
  ): Promise<CycleTaskRow | null> {
    const result = await q.query<CycleTaskRow>(FIND_TASK_FOR_UPDATE_SQL, [
      taskId,
    ]);
    return result.rows[0] ?? null;
  }

  async findTask(q: Queryable, taskId: number): Promise<CycleTaskRow | null> {
    const result = await q.query<CycleTaskRow>(FIND_TASK_SQL, [taskId]);
    return result.rows[0] ?? null;
  }

  async countRequests(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_REQUESTS_SQL, [
      taskId,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async countPending(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ count: number }>(COUNT_PENDING_SQL, [
      taskId,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async insertRequest(
    q: Queryable,
    input: {
      taskId: number;
      applicantId: number;
      approverId: number | null;
      before: unknown;
      after: unknown;
      reason: string;
      countNo: number;
      now: Date;
    },
  ): Promise<CycleRequestRow> {
    const result = await q.query<CycleRequestRow>(INSERT_REQUEST_SQL, [
      input.taskId,
      input.applicantId,
      input.approverId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.countNo,
      input.now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建周期变更申请失败');
    }
    return row;
  }

  async findRequest(q: Queryable, id: number): Promise<CycleRequestRow | null> {
    const result = await q.query<CycleRequestRow>(FIND_REQUEST_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async lockRequest(q: Queryable, id: number): Promise<CycleRequestRow | null> {
    const result = await q.query<CycleRequestRow>(LOCK_REQUEST_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async updateRequestStatus(
    q: Queryable,
    id: number,
    status: 'approved' | 'rejected',
    approverId: number | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_REQUEST_SQL, [id, status, approverId, now]);
  }

  async insertChangeLog(
    q: Queryable,
    input: {
      taskId: number;
      actorId: number;
      before: unknown;
      after: unknown;
      reason: string;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_CHANGE_LOG_SQL, [
      input.taskId,
      input.actorId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    planDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [
      taskId,
      startDate,
      dueDate,
      planDays,
      now,
    ]);
  }

  async replaceMonthAlloc(
    q: Queryable,
    taskId: number,
    allocs: Array<{ month: string; planDays: number; prepaidPoints: number }>,
  ): Promise<void> {
    await q.query(DELETE_ALLOCS_SQL, [taskId]);
    for (const alloc of allocs) {
      await q.query(INSERT_ALLOC_SQL, [
        taskId,
        alloc.month,
        alloc.planDays,
        alloc.prepaidPoints,
      ]);
    }
  }

  async findMonthAlloc(q: Queryable, taskId: number): Promise<MonthAllocRow[]> {
    const result = await q.query<MonthAllocRow>(FIND_ALLOCS_SQL, [taskId]);
    return result.rows;
  }

  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findApprover(
    q: Queryable,
    roleCode: string,
    excludeUserId: number,
  ): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_APPROVER_SQL, [
      roleCode,
      excludeUserId,
    ]);
    return result.rows[0]?.id ?? null;
  }

  async listRequests(
    q: Queryable,
    ctx: ScopeContext,
    filter: { page: number; pageSize: number; status?: string; taskId?: number },
  ): Promise<{ items: CycleRequestRow[]; total: number }> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 't.owner_id',
        groupCol: 't.owner_id',
        teamCol: 't.owner_id',
      },
      1,
    );
    const params: unknown[] = [...scope.params];
    const conditions = [scope.sql];

    if (filter.status) {
      conditions.push(`c.status = $${params.push(filter.status)}`);
    }
    if (filter.taskId) {
      conditions.push(`c.task_id = $${params.push(filter.taskId)}`);
    }

    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM cycle_change_request c
         JOIN task t ON t.id = c.task_id
        WHERE ${conditions.join(' AND ')}`,
      [...params],
    );

    params.push(filter.pageSize, (filter.page - 1) * filter.pageSize);
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;

    const itemsResult = await q.query<CycleRequestRow>(
      `${LIST_REQUESTS_BASE}
        WHERE ${conditions.join(' AND ')}
        ORDER BY c.created_at DESC, c.id DESC
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );

    return {
      items: itemsResult.rows,
      total: countResult.rows[0]?.count ?? 0,
    };
  }

  async findRequestScoped(
    q: Queryable,
    id: number,
    ctx: ScopeContext,
  ): Promise<CycleRequestRow | null> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 't.owner_id',
        groupCol: 't.owner_id',
        teamCol: 't.owner_id',
      },
      2,
    );
    const result = await q.query<CycleRequestRow>(
      `${LIST_REQUESTS_BASE} WHERE c.id = $1 AND ${scope.sql}`,
      [id, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async pendingOverdue(
    q: Queryable,
    before: Date,
  ): Promise<CycleRequestRow[]> {
    const result = await q.query<CycleRequestRow>(PENDING_OVERDUE_SQL, [
      before,
    ]);
    return result.rows;
  }
}
