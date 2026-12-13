import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';
import type {
  ObjectionRecord,
  PlanRecord,
  PlanTaskRow,
  TeamPlanRow,
} from './plans.types';

const PLAN_COLUMNS = `
  mp.id,
  mp.user_id,
  mp.period_id,
  p.month,
  mp.status,
  mp.confirmed_at,
  mp.locked_at,
  mp.locked_by,
  mp.auto_locked
`;

const PLAN_FROM = `
  FROM monthly_plan mp
  JOIN period p ON p.id = mp.period_id
`;

const FIND_PERIOD_SQL = `
  SELECT id, month
    FROM period
   WHERE month = $1
`;

const FIND_USER_ADJUST_SQL = `
  SELECT assess_adjust
    FROM app_user
   WHERE id = $1
`;

const FIND_PLAN_BY_USER_SQL = `
  SELECT ${PLAN_COLUMNS}
    ${PLAN_FROM}
   WHERE mp.user_id = $1
     AND mp.period_id = $2
`;

const FIND_PLAN_BY_ID_SQL = `
  SELECT ${PLAN_COLUMNS},
         (SELECT COALESCE(sum(t.plan_days), 0)
            FROM task t
           WHERE t.owner_id = mp.user_id
             AND t.period_id = mp.period_id
             AND t.status <> 'cancelled') AS planned_days
    ${PLAN_FROM}
   WHERE mp.id = $1
`;

const INSERT_PLAN_SQL = `
  INSERT INTO monthly_plan (user_id, period_id, status, created_at, updated_at)
  VALUES ($1, $2, 'draft', $3, $3)
  RETURNING id
`;

const CONFIRM_PLAN_SQL = `
  UPDATE monthly_plan
     SET status = 'confirmed',
         confirmed_at = $2,
         updated_at = $2
   WHERE id = $1
     AND status = 'draft'
`;

const REOPEN_PLAN_SQL = `
  UPDATE monthly_plan
     SET status = 'draft',
         updated_at = $2
   WHERE id = $1
`;

const KEEP_CONFIRMED_SQL = `
  UPDATE monthly_plan
     SET status = 'confirmed',
         updated_at = $2
   WHERE id = $1
`;

const LOCK_PLAN_SQL = `
  UPDATE monthly_plan
     SET status = 'locked',
         locked_at = $2,
         locked_by = $3,
         auto_locked = $4,
         updated_at = $2
   WHERE id = $1
`;

const LIST_PLAN_TASKS_SQL = `
  SELECT id, title, category, priority, status, plan_days, dod_snapshot,
         is_cross_month
    FROM task
   WHERE owner_id = $1
     AND period_id = $2
     AND status <> 'cancelled'
   ORDER BY category, id
`;

const INSERT_OBJECTION_SQL = `
  INSERT INTO plan_objection (plan_id, scope, reason, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $4)
  RETURNING id, plan_id, scope, reason, resolution, resolved_by, created_at
`;

const FIND_OBJECTION_BY_ID_SQL = `
  SELECT id, plan_id, scope, reason, resolution, resolved_by, created_at
    FROM plan_objection
   WHERE id = $1
`;

const FIND_PENDING_OBJECTION_SQL = `
  SELECT id, plan_id, scope, reason, resolution, resolved_by, created_at
    FROM plan_objection
   WHERE plan_id = $1
     AND resolution IS NULL
   ORDER BY id DESC
   LIMIT 1
`;

const RESOLVE_OBJECTION_SQL = `
  UPDATE plan_objection
     SET resolution = $2,
         resolved_by = $3,
         updated_at = $4
   WHERE id = $1
`;

const LIST_TEAM_PLANS_SQL = `
  SELECT ${PLAN_COLUMNS},
         u.display_name AS user_name,
         (SELECT COALESCE(sum(t.plan_days), 0)
            FROM task t
           WHERE t.owner_id = mp.user_id
             AND t.period_id = mp.period_id
             AND t.status <> 'cancelled') AS planned_days
    ${PLAN_FROM}
    JOIN app_user u ON u.id = mp.user_id
`;

const LIST_CONFIRMED_PLANS_SQL = `
  SELECT ${PLAN_COLUMNS}
    ${PLAN_FROM}
   WHERE mp.status = 'confirmed'
   ORDER BY p.month, mp.id
`;

@Injectable()
export class PlansRepository {
  async findPeriod(
    q: Queryable,
    month: string,
  ): Promise<{ id: number; month: string } | null> {
    const result = await q.query<{ id: number; month: string }>(
      FIND_PERIOD_SQL,
      [month],
    );
    return result.rows[0] ?? null;
  }

  async findUserAdjust(q: Queryable, userId: number): Promise<unknown> {
    const result = await q.query<{ assess_adjust: unknown }>(
      FIND_USER_ADJUST_SQL,
      [userId],
    );
    return result.rows[0]?.assess_adjust ?? null;
  }

  async findByUser(
    q: Queryable,
    userId: number,
    periodId: number,
  ): Promise<PlanRecord | null> {
    const result = await q.query<PlanRecord>(FIND_PLAN_BY_USER_SQL, [
      userId,
      periodId,
    ]);
    return result.rows[0] ?? null;
  }

  async findById(q: Queryable, id: number): Promise<PlanRecord | null> {
    const result = await q.query<PlanRecord>(FIND_PLAN_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async insertPlan(
    q: Queryable,
    userId: number,
    periodId: number,
    now: Date,
  ): Promise<number> {
    const result = await q.query<{ id: number }>(INSERT_PLAN_SQL, [
      userId,
      periodId,
      now,
    ]);
    const id = result.rows[0]?.id;
    if (!id) {
      throw new Error('创建月度计划失败');
    }
    return id;
  }

  async confirmPlan(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(CONFIRM_PLAN_SQL, [id, now]);
  }

  async reopenPlan(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(REOPEN_PLAN_SQL, [id, now]);
  }

  async keepConfirmed(q: Queryable, id: number, now: Date): Promise<void> {
    await q.query(KEEP_CONFIRMED_SQL, [id, now]);
  }

  async lockPlan(
    q: Queryable,
    id: number,
    by: number | null,
    auto: boolean,
    now: Date,
  ): Promise<void> {
    await q.query(LOCK_PLAN_SQL, [id, now, by, auto]);
  }

  async listPlanTasks(
    q: Queryable,
    userId: number,
    periodId: number,
  ): Promise<PlanTaskRow[]> {
    const result = await q.query<PlanTaskRow>(LIST_PLAN_TASKS_SQL, [
      userId,
      periodId,
    ]);
    return result.rows;
  }

  async insertObjection(
    q: Queryable,
    planId: number,
    scope: string,
    reason: string,
    now: Date,
  ): Promise<ObjectionRecord> {
    const result = await q.query<ObjectionRecord>(INSERT_OBJECTION_SQL, [
      planId,
      scope,
      reason,
      now,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建异议失败');
    }
    return row;
  }

  async findObjection(
    q: Queryable,
    id: number,
  ): Promise<ObjectionRecord | null> {
    const result = await q.query<ObjectionRecord>(
      FIND_OBJECTION_BY_ID_SQL,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findPendingObjection(
    q: Queryable,
    planId: number,
  ): Promise<ObjectionRecord | null> {
    const result = await q.query<ObjectionRecord>(
      FIND_PENDING_OBJECTION_SQL,
      [planId],
    );
    return result.rows[0] ?? null;
  }

  async resolveObjection(
    q: Queryable,
    id: number,
    resolution: string,
    resolvedBy: number,
    now: Date,
  ): Promise<void> {
    await q.query(RESOLVE_OBJECTION_SQL, [
      id,
      resolution,
      resolvedBy,
      now,
    ]);
  }

  async listTeamPlans(
    q: Queryable,
    ctx: ScopeContext,
    month: string,
  ): Promise<TeamPlanRow[]> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 'mp.user_id',
        groupCol: 'mp.user_id',
        teamCol: 'mp.user_id',
      },
      2,
    );
    const result = await q.query<TeamPlanRow>(
      `${LIST_TEAM_PLANS_SQL}
        WHERE p.month = $1
          AND ${scope.sql}
        ORDER BY u.display_name, mp.id`,
      [month, ...scope.params],
    );
    return result.rows;
  }

  async listConfirmedPlans(q: Queryable): Promise<PlanRecord[]> {
    const result = await q.query<PlanRecord>(LIST_CONFIRMED_PLANS_SQL);
    return result.rows;
  }

  async findPlanScopeOwner(
    q: Queryable,
    planId: number,
    ctx: ScopeContext,
  ): Promise<PlanRecord | null> {
    const scope = buildScopeClause(
      ctx,
      {
        ownerCol: 'mp.user_id',
        groupCol: 'mp.user_id',
        teamCol: 'mp.user_id',
      },
      2,
    );
    const result = await q.query<PlanRecord>(
      `${FIND_PLAN_BY_ID_SQL} AND ${scope.sql}`,
      [planId, ...scope.params],
    );
    return result.rows[0] ?? null;
  }
}
