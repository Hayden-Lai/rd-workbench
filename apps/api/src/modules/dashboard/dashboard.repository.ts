import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';
import type { TaskSummary, TeamLoadRow } from './dashboard.types';

const TASK_SCOPE = {
  ownerCol: 't.owner_id',
  groupCol: 't.owner_id',
  teamCol: 't.owner_id',
};

const USER_SCOPE = {
  ownerCol: 'u.id',
  groupCol: 'u.id',
  teamCol: 'u.id',
};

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

const FIND_PERIOD_SQL = `SELECT id FROM period WHERE month = $1`;

const TASK_COUNTS_SQL = `
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE t.status = 'accepted')::int AS accepted,
         count(*) FILTER (WHERE t.status = 'pending')::int AS pending
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
`;

const TASK_LIST_SQL = `
  SELECT t.id, t.task_no, t.title, t.status, t.priority, t.due_date,
         t.owner_id, u.display_name AS owner_name, t.progress, t.category
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
`;

const VISIBLE_USERS_SQL = `
  SELECT u.id
    FROM app_user u
`;

const TEAM_LOAD_SQL = `
  SELECT u.id AS user_id,
         u.display_name AS user_name,
         COALESCE(o.name, '') AS org_unit,
         COALESCE(SUM(m.plan_days), 0)::numeric AS planned_days,
         count(DISTINCT t.id) FILTER (WHERE t.status IN ('active', 'blocked'))::int AS wip_count,
         count(DISTINCT t.id) FILTER (
           WHERE t.due_date < $3::date
             AND t.status NOT IN ('accepted', 'cancelled')
         )::int AS overdue_count
    FROM app_user u
    LEFT JOIN org_unit o ON o.id = u.org_unit_id
    LEFT JOIN task t ON t.owner_id = u.id AND t.period_id = $1
    LEFT JOIN task_month_alloc m ON m.task_id = t.id AND m.month = $2
`;

const WORKDAYS_SQL = `
  SELECT count(*)::int AS count
    FROM calendar_day
   WHERE day >= $1::date
     AND day < ($1::date + interval '1 month')
     AND kind IN ('work', 'adjust_work')
`;

const SUPPORT_COUNTS_SQL = `
  SELECT count(*)::int AS total,
         count(*) FILTER (WHERE status = 'PENDING_DEV_ACCEPT')::int AS pending
    FROM support_ticket
   WHERE submitter_id = $1
`;

const CONTENT_COUNTS_SQL = `
  SELECT count(*)::int AS total,
         count(*) FILTER (
           WHERE status IN ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'POOLED', 'ASSIGNED')
         )::int AS pending
    FROM content_demand
   WHERE submitter_id = $1
`;

@Injectable()
export class DashboardRepository {
  async findRoleCodes(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findPeriodId(q: Queryable, month: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_PERIOD_SQL, [month]);
    return result.rows[0]?.id ?? null;
  }

  async countTasks(
    q: Queryable,
    ctx: ScopeContext,
    periodId: number,
  ): Promise<{ total: number; accepted: number; pending: number }> {
    const scope = buildScopeClause(ctx, TASK_SCOPE, 2);
    const result = await q.query<{
      total: number;
      accepted: number;
      pending: number;
    }>(
      `${TASK_COUNTS_SQL}
        WHERE t.period_id = $1 AND ${scope.sql}`,
      [periodId, ...scope.params],
    );
    return result.rows[0] ?? { total: 0, accepted: 0, pending: 0 };
  }

  async listTasks(
    q: Queryable,
    ctx: ScopeContext,
    input: {
      periodId: number;
      today: string;
      page: number;
      pageSize: number;
      sort?: string;
    },
  ): Promise<{ items: TaskSummary[]; total: number }> {
    const scope = buildScopeClause(ctx, TASK_SCOPE, 2);
    const params: unknown[] = [
      input.periodId,
      ...scope.params,
      input.pageSize,
      (input.page - 1) * input.pageSize,
    ];
    const limitIndex = scope.params.length + 2;
    const offsetIndex = scope.params.length + 3;
    const order = this.orderBy(input.sort, input.today);
    const itemsResult = await q.query<TaskSummary>(
      `${TASK_LIST_SQL}
        WHERE t.period_id = $1 AND ${scope.sql}
        ORDER BY ${order}
        LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    const countResult = await q.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM task t
         JOIN app_user u ON u.id = t.owner_id
        WHERE t.period_id = $1 AND ${scope.sql}`,
      [input.periodId, ...scope.params],
    );
    return { items: itemsResult.rows, total: countResult.rows[0]?.count ?? 0 };
  }

  private orderBy(sort: string | undefined, today: string): string {
    switch (sort) {
      case 'due_date':
        return 't.due_date ASC, t.priority ASC';
      case '-due_date':
        return 't.due_date DESC, t.priority ASC';
      case 'priority':
        return "CASE t.priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END ASC, t.due_date ASC";
      case '-priority':
        return "CASE t.priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END DESC, t.due_date ASC";
      case 'created_at':
        return 't.created_at ASC';
      case '-created_at':
        return 't.created_at DESC';
      default:
        return `CASE WHEN t.due_date < '${today}' AND t.status NOT IN ('accepted','cancelled') THEN 0 ELSE 1 END ASC,
                t.due_date ASC,
                CASE t.priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END ASC`;
    }
  }

  async listVisibleUsers(
    q: Queryable,
    ctx: ScopeContext,
  ): Promise<Array<{ id: number }>> {
    const scope = buildScopeClause(ctx, USER_SCOPE, 1);
    const result = await q.query<{ id: number }>(
      `${VISIBLE_USERS_SQL} WHERE ${scope.sql} ORDER BY u.id`,
      scope.params,
    );
    return result.rows;
  }

  async teamLoad(
    q: Queryable,
    ctx: ScopeContext,
    input: { periodId: number; month: string; today: string },
  ): Promise<Array<Omit<TeamLoadRow, 'capacity' | 'load_rate'>>> {
    const scope = buildScopeClause(ctx, USER_SCOPE, 4);
    const result = await q.query<{
      user_id: number;
      user_name: string;
      org_unit: string;
      planned_days: string;
      wip_count: number;
      overdue_count: number;
    }>(
      `${TEAM_LOAD_SQL}
        WHERE ${scope.sql}
        GROUP BY u.id, u.display_name, o.name
        ORDER BY u.id`,
      [input.periodId, input.month, input.today, ...scope.params],
    );
    return result.rows.map((row) => ({
      user_id: row.user_id,
      user_name: row.user_name,
      org_unit: row.org_unit,
      planned_days: Number(row.planned_days),
      wip_count: row.wip_count,
      overdue_count: row.overdue_count,
    }));
  }

  async countWorkdays(q: Queryable, month: string): Promise<number> {
    const result = await q.query<{ count: number }>(WORKDAYS_SQL, [
      `${month}-01`,
    ]);
    return result.rows[0]?.count ?? 0;
  }

  async salesSupportCounts(
    q: Queryable,
    userId: number,
  ): Promise<{ total: number; pending: number }> {
    const result = await q.query<{ total: number; pending: number }>(
      SUPPORT_COUNTS_SQL,
      [userId],
    );
    return result.rows[0] ?? { total: 0, pending: 0 };
  }

  async salesContentCounts(
    q: Queryable,
    userId: number,
  ): Promise<{ total: number; pending: number }> {
    const result = await q.query<{ total: number; pending: number }>(
      CONTENT_COUNTS_SQL,
      [userId],
    );
    return result.rows[0] ?? { total: 0, pending: 0 };
  }
}
