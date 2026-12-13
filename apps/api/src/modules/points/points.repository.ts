import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';

export interface PointsTaskRow {
  id: number;
  owner_id: number;
  category: string;
  fixed_points: number;
  status: string;
  is_cross_month: boolean;
  acceptance_result: 'pass' | 'fail' | 'auto_pass' | null;
  accepted_at: Date | null;
}

export interface TaskAllocRow {
  task_id: number;
  month: string;
  plan_days: number;
  prepaid_points: number;
}

export interface UserBasicRow {
  id: number;
  kpi_role_id: number | null;
}

export interface KpiRoleRow {
  floor_a: number;
  cap_a: number;
  floor_b: number;
  cap_b: number;
  floor_c: number;
  cap_c: number;
  floor_d: number;
  cap_d: number;
  redeemable_total: number;
  band_json: unknown;
}

const FIND_PERIOD_SQL = `
  SELECT id FROM period WHERE month = $1
`;

const FIND_USER_SQL = `
  SELECT id, kpi_role_id FROM app_user WHERE id = $1 AND status = 'active'
`;

const LIST_TASKS_SQL = `
  SELECT t.id, t.owner_id, t.category, t.fixed_points, t.status,
         t.is_cross_month, a.result AS acceptance_result,
         a.decided_at AS accepted_at
    FROM task t
    LEFT JOIN acceptance a ON a.task_id = t.id
   WHERE t.owner_id = $1
     AND (
           t.period_id = $2
           OR EXISTS (
                SELECT 1 FROM task_month_alloc m
                 WHERE m.task_id = t.id AND m.month = $3
              )
         )
     AND t.status <> 'cancelled'
   ORDER BY t.id
`;

const LIST_ALLOCS_SQL = `
  SELECT task_id, month, plan_days, prepaid_points
    FROM task_month_alloc
   WHERE task_id = ANY($1::bigint[])
   ORDER BY task_id, month
`;

const FIND_PARAMS_SQL = `
  SELECT key, value, effective_month
    FROM rule_param
   WHERE effective_month = (
           SELECT MAX(effective_month) FROM rule_param WHERE effective_month <= $1
         )
`;

const FIND_KPI_ROLE_SQL = `
  SELECT k.floor_a, k.cap_a, k.floor_b, k.cap_b, k.floor_c, k.cap_c,
         k.floor_d, k.cap_d, k.redeemable_total, k.band_json
    FROM kpi_role k
    JOIN app_user u ON u.kpi_role_id = k.id
   WHERE u.id = $1
`;

@Injectable()
export class PointsRepository {
  async findPeriodId(q: Queryable, month: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(FIND_PERIOD_SQL, [month]);
    return result.rows[0]?.id ?? null;
  }

  async findUser(q: Queryable, userId: number): Promise<UserBasicRow | null> {
    const result = await q.query<UserBasicRow>(FIND_USER_SQL, [userId]);
    return result.rows[0] ?? null;
  }

  async listTasks(
    q: Queryable,
    userId: number,
    periodId: number,
    month: string,
  ): Promise<PointsTaskRow[]> {
    const result = await q.query<PointsTaskRow>(LIST_TASKS_SQL, [
      userId,
      periodId,
      month,
    ]);
    return result.rows;
  }

  async listAllocs(
    q: Queryable,
    taskIds: number[],
  ): Promise<TaskAllocRow[]> {
    if (taskIds.length === 0) {
      return [];
    }
    const result = await q.query<TaskAllocRow>(LIST_ALLOCS_SQL, [taskIds]);
    return result.rows;
  }

  async findParams(
    q: Queryable,
    month: string,
  ): Promise<Record<string, unknown>> {
    const result = await q.query<{
      key: string;
      value: unknown;
    }>(FIND_PARAMS_SQL, [month]);
    return Object.fromEntries(result.rows.map((row) => [row.key, row.value]));
  }

  async findKpiRole(q: Queryable, userId: number): Promise<KpiRoleRow | null> {
    const result = await q.query<KpiRoleRow>(FIND_KPI_ROLE_SQL, [userId]);
    return result.rows[0] ?? null;
  }
}
