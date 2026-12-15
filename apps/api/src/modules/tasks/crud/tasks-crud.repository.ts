import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../../rbac/scope';

export interface WorkTypeTaskRecord {
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
}

export interface DodTemplateRecord {
  name: string;
  deliverables: string;
  criteria: string;
  evidence_req: string;
}

export interface TaskRecord {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  project_id: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type: string | null;
  source_id: number | null;
  created_by: number;
  period_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface TaskMonthAllocRecord {
  month: string;
  plan_days: number;
  prepaid_points: number;
  settled: boolean;
}

export interface TaskMonthAllocInput {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

export interface TaskCreateInput {
  task_no: string;
  title: string;
  owner_id: number;
  project_id?: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type?: string | null;
  source_id?: number | null;
  created_by: number;
  period_id: number;
}

export interface TaskUpdateInput {
  title?: string;
  priority?: string;
  progress?: number;
  dod_snapshot?: unknown;
  project_id?: number | null;
  start_date?: string;
  due_date?: string;
  plan_days?: number;
  is_cross_month?: boolean;
  period_id?: number;
}

export interface OwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

export interface ProjectLinkRow {
  id: number;
  status: string;
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

const TASK_COLUMNS = `
  id,
  task_no,
  title,
  owner_id,
  project_id,
  category,
  work_type_code,
  work_type_snapshot,
  fixed_points,
  priority,
  status,
  start_date,
  due_date,
  plan_days,
  progress,
  dod_snapshot,
  is_cross_month,
  is_sampled,
  source_type,
  source_id,
  created_by,
  period_id,
  created_at,
  updated_at
`;

const TASK_SCOPE_COLUMNS: ScopeColumns = {
  ownerCol: 'owner_id',
  groupCol: 'owner_id',
  teamCol: 'owner_id',
};

const INSERT_TASK_SQL = `
  INSERT INTO task (
    task_no,
    title,
    owner_id,
    project_id,
    category,
    work_type_code,
    work_type_snapshot,
    fixed_points,
    priority,
    status,
    start_date,
    due_date,
    plan_days,
    progress,
    dod_snapshot,
    is_cross_month,
    is_sampled,
    source_type,
    source_id,
    created_by,
    period_id
  ) VALUES (
    $1, $2, $3, $4, $5, $6,
    $7::jsonb, $8, $9, $10, $11, $12,
    $13, $14, $15::jsonb, $16, $17,
    $18, $19, $20, $21
  )
  RETURNING ${TASK_COLUMNS}
`;

const SELECT_WORK_TYPE_SQL = `
  SELECT code, category, name, fixed_points, default_days, accept_mode
    FROM work_type
   WHERE code = $1
     AND is_active = true
   LIMIT 1
`;

const SELECT_DEFAULT_DOD_SQL = `
  SELECT name, deliverables, criteria, evidence_req
    FROM dod_template
   WHERE work_type_code = $1
     AND is_default = true
   ORDER BY id
   LIMIT 1
`;

const SELECT_PERIOD_ID_SQL = `
  SELECT id
    FROM period
   WHERE month = $1
   LIMIT 1
`;

const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;

const ROLE_CODES_SQL = `
  SELECT r.code
    FROM role r
    JOIN user_role ur ON ur.role_id = r.id
   WHERE ur.user_id = $1
`;

const SELECT_OWNER_OPTIONS_SELF_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = $1
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_OWNER_OPTIONS_BY_IDS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = ANY($1::bigint[])
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_ACTIVE_OWNER_OPTIONS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_MONTH_ALLOCS_SQL = `
  SELECT month, plan_days, prepaid_points, settled
    FROM task_month_alloc
   WHERE task_id = $1
   ORDER BY month
`;

const DELETE_MONTH_ALLOCS_SQL = `
  DELETE FROM task_month_alloc
   WHERE task_id = $1
`;

const INSERT_MONTH_ALLOCS_SQL = `
  INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points, settled)
  SELECT $1,
         input.month,
         input.plan_days,
         input.prepaid_points,
         false
    FROM unnest($2::text[], $3::numeric[], $4::numeric[])
      AS input(month, plan_days, prepaid_points)
`;

const SELECT_PROJECT_LINK_ROW_SQL = `
  SELECT p.id,
         p.status,
         p.pm_id,
         p.deleted_at,
         pm.member_role
    FROM project p
    LEFT JOIN project_member pm
      ON pm.project_id = p.id
     AND pm.user_id = $2
   WHERE p.id = $1
   LIMIT 1
`;

const COUNT_PROJECT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

function taskSelectSql(
  scope: ReturnType<typeof buildScopeClause>,
  forUpdate: boolean,
): string {
  return `SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
     AND (${scope.sql})${forUpdate ? '\n   FOR UPDATE' : ''}`;
}

@Injectable()
export class TasksCrudRepository {
  async findWorkType(
    q: Queryable,
    workTypeCode: string,
  ): Promise<WorkTypeTaskRecord | null> {
    const result = await q.query<WorkTypeTaskRecord>(SELECT_WORK_TYPE_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findDefaultDodTemplate(
    q: Queryable,
    workTypeCode: string,
  ): Promise<DodTemplateRecord | null> {
    const result = await q.query<DodTemplateRecord>(SELECT_DEFAULT_DOD_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findPeriodIdByMonth(q: Queryable, month: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(SELECT_PERIOD_ID_SQL, [month]);
    return result.rows[0]?.id ?? null;
  }

  async nextTaskNo(q: Queryable, category: string): Promise<number> {
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', [category]);
    const result = await q.query<{ next: number }>(
      `SELECT count(*)::int + 1 AS next
         FROM task
        WHERE category = $1`,
      [category],
    );
    return result.rows[0]?.next ?? 1;
  }

  async createTask(q: Queryable, input: TaskCreateInput): Promise<TaskRecord> {
    const result = await q.query<TaskRecord>(INSERT_TASK_SQL, [
      input.task_no,
      input.title,
      input.owner_id,
      input.project_id ?? null,
      input.category,
      input.work_type_code,
      JSON.stringify(input.work_type_snapshot),
      input.fixed_points,
      input.priority,
      input.status,
      input.start_date,
      input.due_date,
      input.plan_days,
      input.progress,
      JSON.stringify(input.dod_snapshot),
      input.is_cross_month,
      input.is_sampled,
      input.source_type ?? null,
      input.source_id ?? null,
      input.created_by,
      input.period_id,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建任务失败');
    }
    return row;
  }

  async findTaskByIdVisible(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, false), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async findTaskByIdVisibleForUpdate(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, true), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async updateTask(
    q: Queryable,
    id: number,
    updates: TaskUpdateInput,
    now: Date,
  ): Promise<TaskRecord> {
    const sets: string[] = [];
    const params: unknown[] = [id];

    const pushSet = (column: string, value: unknown): void => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (updates.title !== undefined) {
      pushSet('title', updates.title);
    }
    if (updates.priority !== undefined) {
      pushSet('priority', updates.priority);
    }
    if (updates.progress !== undefined) {
      pushSet('progress', updates.progress);
    }
    if (updates.project_id !== undefined) {
      pushSet('project_id', updates.project_id);
    }
    if (updates.start_date !== undefined) {
      pushSet('start_date', updates.start_date);
    }
    if (updates.due_date !== undefined) {
      pushSet('due_date', updates.due_date);
    }
    if (updates.plan_days !== undefined) {
      pushSet('plan_days', updates.plan_days);
    }
    if (updates.is_cross_month !== undefined) {
      pushSet('is_cross_month', updates.is_cross_month);
    }
    if (updates.period_id !== undefined) {
      pushSet('period_id', updates.period_id);
    }
    if (updates.dod_snapshot !== undefined) {
      params.push(JSON.stringify(updates.dod_snapshot));
      sets.push(`dod_snapshot = $${params.length}::jsonb`);
    }

    params.push(now);
    sets.push(`updated_at = $${params.length}`);

    const sql = `UPDATE task
       SET ${sets.join(',\n           ')}
     WHERE id = $1
     RETURNING ${TASK_COLUMNS}`;

    const result = await q.query<TaskRecord>(sql, params);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新任务失败');
    }
    return row;
  }

  async listMonthAllocs(
    q: Queryable,
    taskId: number,
  ): Promise<TaskMonthAllocRecord[]> {
    const result = await q.query<TaskMonthAllocRecord>(SELECT_MONTH_ALLOCS_SQL, [
      taskId,
    ]);
    return result.rows;
  }

  async deleteMonthAllocs(q: Queryable, taskId: number): Promise<void> {
    await q.query(DELETE_MONTH_ALLOCS_SQL, [taskId]);
  }

  async insertMonthAllocs(
    q: Queryable,
    taskId: number,
    allocs: TaskMonthAllocInput[],
  ): Promise<void> {
    await q.query(INSERT_MONTH_ALLOCS_SQL, [
      taskId,
      allocs.map((item) => item.month),
      allocs.map((item) => item.plan_days),
      allocs.map((item) => item.prepaid_points),
    ]);
  }

  async listDirectGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
      userId,
    ]);
    return result.rows.map((row) => row.id);
  }

  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
    return result.rows.map((row) => row.id);
  }

  async findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findOwnerOptionsSelf(
    q: Queryable,
    userId: number,
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_OWNER_OPTIONS_SELF_SQL, [
      userId,
    ]);
    return result.rows;
  }

  async findOwnerOptionsByIds(
    q: Queryable,
    userIds: number[],
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(
      SELECT_OWNER_OPTIONS_BY_IDS_SQL,
      [userIds],
    );
    return result.rows;
  }

  async findActiveOwnerOptions(q: Queryable): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_ACTIVE_OWNER_OPTIONS_SQL);
    return result.rows;
  }

  async findProjectLinkRow(
    q: Queryable,
    projectId: number,
    ownerId: number,
  ): Promise<ProjectLinkRow | null> {
    const result = await q.query<ProjectLinkRow>(SELECT_PROJECT_LINK_ROW_SQL, [
      projectId,
      ownerId,
    ]);
    return result.rows[0] ?? null;
  }

  async countProjectNonCancelledTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_PROJECT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }
}
