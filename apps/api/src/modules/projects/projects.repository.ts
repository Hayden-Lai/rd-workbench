import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = `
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
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const TEAM_SCOPE_PROJECT_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const GROUP_PROJECT_IN_SCOPE_SQL = `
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
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const TEAM_PROJECT_IN_SCOPE_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const NEXT_PROJECT_CODE_SQL = `
  SELECT code
    FROM project
   WHERE code ~ '^PRJ-[0-9]+$'
`;

const PROJECT_CODE_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project
     WHERE code = $1
  ) AS exists
`;

const INSERT_PROJECT_SQL = `
  INSERT INTO project
    (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
  RETURNING id
`;

const INSERT_PROJECT_MEMBERS_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  SELECT $1, member_id, 'member', $2
    FROM unnest($3::bigint[]) AS member_id
`;

const UPSERT_PROJECT_MEMBER_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (project_id, user_id) DO UPDATE
    SET member_role = EXCLUDED.member_role
`;

const FIND_PROJECT_FOR_WRITE_SQL = `
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
    FROM project
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_PROJECT_SQL = `
  UPDATE project
     SET name = $2,
         description = $3,
         difficulty = $4,
         priority = $5,
         deliverables = $6::jsonb,
         pm_id = $7,
         updated_at = $8
   WHERE id = $1
`;

const COUNT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

const SOFT_DELETE_PROJECT_SQL = `
  UPDATE project
     SET deleted_at = $2,
         updated_at = $2
   WHERE id = $1
     AND deleted_at IS NULL
`;

const ACTIVE_USER_SQL = `
  SELECT status = 'active' AS active
    FROM app_user
   WHERE id = $1
`;

const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `
  SELECT p.id, p.code, p.name
    FROM project p
   WHERE p.deleted_at IS NULL
     AND p.status = 'active'
     AND (
       $2
       OR p.pm_id = $1
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id = $1
            AND pm.member_role = 'member'
       )
     )
   ORDER BY p.code ASC, p.id ASC
`;

const PROJECT_MEMBER_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project_member
     WHERE project_id = $1
       AND user_id = $2
  ) AS exists
`;

const INSERT_PROJECT_MEMBER_DETAIL_SQL = `
  WITH ins AS (
    INSERT INTO project_member (project_id, user_id, member_role, joined_at)
    VALUES ($1, $2, $3, $4)
    RETURNING project_id, user_id, member_role, joined_at
  )
  SELECT ins.project_id,
         ins.user_id,
         u.display_name,
         ins.member_role,
         ins.joined_at
    FROM ins
    JOIN app_user u ON u.id = ins.user_id
`;

const DELETE_PROJECT_MEMBER_SQL = `
  DELETE FROM project_member
   WHERE project_id = $1
     AND user_id = $2
`;

const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
  ) AS cycle
`;

const UPDATE_TASK_PREDECESSOR_SQL = `
  UPDATE task
     SET predecessor_task_id = $2,
         predecessor_lag_days = $3,
         updated_at = $4
   WHERE id = $1
`;

const LIST_GANTT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
     AND t.status <> 'cancelled'
   ORDER BY t.start_date ASC, t.id ASC
`;

const LIST_PROJECT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.category,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.plan_days,
         CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
   ORDER BY t.start_date ASC, t.id ASC
`;

const COUNT_UNACCEPTED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
     AND status NOT IN ('accepted', 'closed')
`;

const UPDATE_PROJECT_STATUS_SQL = `
  UPDATE project
     SET status = $2,
         updated_at = $3
   WHERE id = $1
     AND deleted_at IS NULL
`;

const UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = `
  UPDATE project
     SET status = $2,
         paused_at = $3,
         updated_at = $4
   WHERE id = $1
     AND deleted_at IS NULL
`;

const LIST_CALENDAR_DAYS_SQL = `
  SELECT day, kind
    FROM calendar_day
   ORDER BY day ASC
`;

const LIST_RESUME_CANDIDATE_TASKS_SQL = `
  SELECT id, start_date, due_date, is_cross_month, status
    FROM task
   WHERE project_id = $1
     AND status IN ('draft', 'todo', 'active', 'blocked')
   ORDER BY id ASC
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_TASK_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'system_adjust', $3::jsonb, $4::jsonb, $5, $6)
`;

const LIST_CANCELLABLE_TASKS_SQL = `
  SELECT id, status
    FROM task
   WHERE project_id = $1
     AND status NOT IN ('accepted', 'closed', 'cancelled')
   ORDER BY id ASC
`;

const UPDATE_TASK_STATUS_CANCELLED_SQL = `
  UPDATE task
     SET status = 'cancelled',
         updated_at = $2
   WHERE id = $1
`;

const INSERT_PROJECT_STATUS_LOG_SQL = `
  INSERT INTO project_status_log
    (project_id, from_status, to_status, reason, actor_id, created_at)
  VALUES
    ($1, $2, $3, $4, $5, $6)
`;

const LIST_PROJECT_STATUS_LOGS_SQL = `
  SELECT psl.id,
         psl.from_status,
         psl.to_status,
         psl.reason,
         psl.actor_id,
         u.display_name AS actor_name,
         psl.created_at
    FROM project_status_log psl
    JOIN app_user u ON u.id = psl.actor_id
   WHERE psl.project_id = $1
   ORDER BY psl.created_at DESC, psl.id DESC
`;

const LIST_PROJECT_ATTACHMENTS_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
   ORDER BY a.created_at DESC, a.id DESC
`;

const FIND_PROJECT_ATTACHMENT_BY_ID_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
`;

const FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
   FOR UPDATE OF a
`;

const DELETE_PROJECT_ATTACHMENT_SQL = `
  DELETE FROM attachment
   WHERE owner_type = 'project'
     AND owner_id = $1::bigint
     AND id = $2::bigint
`;

export interface ProjectSummaryRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectDetailBaseRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
  created_at: Date;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
}

export interface ActiveUserRow {
  id: number;
  display_name: string;
}

export interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

export interface ProjectMemberDetailRow {
  project_id: number;
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  joined_at: Date;
}

export interface ProjectTaskRow {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface GanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLogRow {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: Date;
}

export interface ResumeCandidateTaskRow {
  id: number;
  start_date: string;
  due_date: string;
  is_cross_month: boolean;
  status: string;
}

export interface CancellableTaskRow {
  id: number;
  status: string;
}

export interface CalendarDayRow {
  day: string;
  kind: string;
}

export interface ProjectAttachmentRow {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  uploader_name: string;
  created_at: Date;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

function escapeLike(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

export class ProjectsRepository {
  async listInScopeProjectIds(
    q: Queryable,
    userId: number,
    scope: 'group' | 'team',
  ): Promise<number[]> {
    const sql =
      scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
    const result = await q.query<{ id: number }>(sql, [userId]);
    return result.rows.map((row) => row.id);
  }

  async isProjectInScope(
    q: Queryable,
    userId: number,
    projectId: number,
    scope: 'group' | 'team',
  ): Promise<boolean> {
    const sql =
      scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
    const result = await q.query<{ in_scope: boolean }>(sql, [
      userId,
      projectId,
    ]);
    return result.rows[0]?.in_scope ?? false;
  }

  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> {
    const {
      userId,
      globalManage,
      canSeeAll,
      inScopeIds,
      status,
      keyword,
    } = filter;

    const params: unknown[] = [userId, globalManage];
    const conditions: string[] = ['p.deleted_at IS NULL'];

    if (!canSeeAll) {
      const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (
        SELECT 1
          FROM project_member pm
         WHERE pm.project_id = p.id
           AND pm.user_id = $1
      ))`;
      let visibilityClause = memberOrPmClause;
      if (inScopeIds.length > 0) {
        params.push(inScopeIds);
        visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
      }
      conditions.push(visibilityClause);
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (keyword) {
      const pattern = `%${escapeLike(keyword)}%`;
      params.push(pattern);
      conditions.push(
        `(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        ($2 OR p.pm_id = $1) AS can_manage,
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member cm
             WHERE cm.project_id = p.id
               AND cm.user_id = $1
               AND cm.member_role = 'member'
          )
        ) AS show_points
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `;

    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetailBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailBaseRow | null> {
    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        p.deliverables,
        p.paused_at,
        p.created_at,
        p.deleted_at,
        pm.member_role
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectDetailBaseRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const sql = `
      WITH members AS (
        SELECT
          u.id AS user_id,
          u.display_name,
          pm.member_role,
          (u.id = p.pm_id) AS is_pm
        FROM project p
        CROSS JOIN app_user u
        LEFT JOIN project_member pm
          ON pm.project_id = p.id
         AND pm.user_id = u.id
        WHERE p.id = $1
          AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
      )
      SELECT
        m.user_id,
        m.display_name,
        COALESCE(m.member_role, 'member') AS member_role,
        m.is_pm,
        (
          SELECT count(*)::int
            FROM task t
           WHERE t.project_id = $1
             AND t.owner_id = m.user_id
             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
        ) AS open_task_count
      FROM members m
      ORDER BY m.user_id ASC
    `;

    const result = await q.query<ProjectMemberRow>(sql, [projectId]);
    return result.rows;
  }

  async findAccessBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const sql = `
      SELECT
        p.pm_id,
        p.deleted_at,
        pm.member_role
      FROM project p
      LEFT JOIN project_member pm
        ON pm.project_id = p.id
       AND pm.user_id = $2
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
    const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
    return result.rows;
  }

  async listProjectOptions(
    q: Queryable,
    userId: number,
    hasProjectEdit: boolean,
  ): Promise<ProjectOptionRow[]> {
    const result = await q.query<ProjectOptionRow>(PROJECT_OPTIONS_SQL, [
      userId,
      hasProjectEdit,
    ]);
    return result.rows;
  }

  async projectMemberExists(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_MEMBER_EXISTS_SQL, [
      projectId,
      userId,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async insertMember(
    q: Queryable,
    input: {
      projectId: number;
      userId: number;
      role: 'member' | 'observer';
      now: Date;
    },
  ): Promise<ProjectMemberDetailRow> {
    const result = await q.query<ProjectMemberDetailRow>(
      INSERT_PROJECT_MEMBER_DETAIL_SQL,
      [input.projectId, input.userId, input.role, input.now],
    );
    return result.rows[0]!;
  }

  async deleteMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<void> {
    await q.query(DELETE_PROJECT_MEMBER_SQL, [projectId, userId]);
  }

  async countActiveTasksForMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,
      [projectId, userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async findTaskForPredecessor(
    q: Queryable,
    projectId: number,
    taskId: number,
  ): Promise<PredecessorTaskRow | null> {
    const result = await q.query<PredecessorTaskRow>(
      FIND_TASK_FOR_PREDECESSOR_SQL,
      [taskId, projectId],
    );
    return result.rows[0] ?? null;
  }

  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
    );
    return result.rows[0]?.cycle ?? false;
  }

  async updateTaskPredecessor(
    q: Queryable,
    taskId: number,
    predecessorTaskId: number | null,
    lagDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_PREDECESSOR_SQL, [
      taskId,
      predecessorTaskId,
      lagDays,
      now,
    ]);
  }

  async listGanttTasks(
    q: Queryable,
    projectId: number,
  ): Promise<GanttTaskRow[]> {
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async listProjectTasks(
    q: Queryable,
    projectId: number,
    showPoints: boolean,
  ): Promise<ProjectTaskRow[]> {
    const result = await q.query<ProjectTaskRow>(LIST_PROJECT_TASKS_SQL, [
      projectId,
      showPoints,
    ]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      category: row.category,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      plan_days: this.toNumber(row.plan_days),
      fixed_points: row.fixed_points === null ? null : this.toNumber(row.fixed_points),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async countUnacceptedTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_UNACCEPTED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async updateProjectStatus(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_SQL, [projectId, status, now]);
  }

  async updateProjectStatusAndPausedAt(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    pausedAt: Date | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL, [
      projectId,
      status,
      pausedAt,
      now,
    ]);
  }

  async listCalendarDays(
    q: Queryable,
  ): Promise<CalendarDayRow[]> {
    const result = await q.query<CalendarDayRow>(LIST_CALENDAR_DAYS_SQL);
    return result.rows;
  }

  async listResumeCandidateTasks(
    q: Queryable,
    projectId: number,
  ): Promise<ResumeCandidateTaskRow[]> {
    const result = await q.query<ResumeCandidateTaskRow>(
      LIST_RESUME_CANDIDATE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [taskId, startDate, dueDate, now]);
  }

  async insertTaskChangeLog(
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
    await q.query(INSERT_TASK_CHANGE_LOG_SQL, [
      input.taskId,
      input.actorId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async listCancellableTasks(
    q: Queryable,
    projectId: number,
  ): Promise<CancellableTaskRow[]> {
    const result = await q.query<CancellableTaskRow>(
      LIST_CANCELLABLE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskStatusCancelled(
    q: Queryable,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_CANCELLED_SQL, [taskId, now]);
  }

  async insertStatusLog(
    q: Queryable,
    input: {
      projectId: number;
      fromStatus: ProjectStatus;
      toStatus: ProjectStatus;
      reason: string;
      actorId: number;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_PROJECT_STATUS_LOG_SQL, [
      input.projectId,
      input.fromStatus,
      input.toStatus,
      input.reason,
      input.actorId,
      input.now,
    ]);
  }

  async listStatusLogs(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectStatusLogRow[]> {
    const result = await q.query<ProjectStatusLogRow>(
      LIST_PROJECT_STATUS_LOGS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async listProjectAttachments(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectAttachmentRow[]> {
    const result = await q.query<ProjectAttachmentRow>(
      LIST_PROJECT_ATTACHMENTS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async findProjectAttachmentById(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_BY_ID_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async findProjectAttachmentForUpdate(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async deleteProjectAttachment(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<boolean> {
    const result = await q.query(DELETE_PROJECT_ATTACHMENT_SQL, [
      projectId,
      attachmentId,
    ]);
    return (result.rowCount ?? 0) > 0;
  }

  async projectCodeExists(q: Queryable, code: string): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_CODE_EXISTS_SQL, [
      code,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async nextProjectNumber(q: Queryable): Promise<number> {
    const result = await q.query<{ code: string }>(NEXT_PROJECT_CODE_SQL);
    let max = 0;
    for (const row of result.rows) {
      const suffix = Number(row.code.slice(4));
      if (Number.isFinite(suffix) && suffix > max) {
        max = suffix;
      }
    }
    return max + 1;
  }

  async insertProject(
    q: Queryable,
    input: {
      code: string;
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      pmId: number;
      deliverables: Array<{ text: string; done: boolean }>;
      createdBy: number;
      now: Date;
    },
  ): Promise<{ id: number; code: string }> {
    const result = await q.query<{ id: number; code: string }>(
      INSERT_PROJECT_SQL,
      [
        input.code,
        input.name,
        input.description,
        input.difficulty,
        input.priority,
        input.pmId,
        JSON.stringify(input.deliverables),
        input.createdBy,
        input.now,
      ],
    );
    return result.rows[0]!;
  }

  async insertProjectMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, now, userIds]);
  }

  async upsertProjectMember(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(UPSERT_PROJECT_MEMBER_SQL, [
      projectId,
      userId,
      role,
      now,
    ]);
  }

  async findProjectForWrite(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectForWriteRow | null> {
    const result = await q.query<ProjectForWriteRow>(FIND_PROJECT_FOR_WRITE_SQL, [
      projectId,
    ]);
    return result.rows[0] ?? null;
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    data: {
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      deliverables: Array<{ text: string; done: boolean }>;
      pmId: number;
    },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_SQL, [
      projectId,
      data.name,
      data.description,
      data.difficulty,
      data.priority,
      JSON.stringify(data.deliverables),
      data.pmId,
      now,
    ]);
  }

  async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
  }

  async isActiveUser(q: Queryable, userId: number): Promise<boolean> {
    const result = await q.query<{ active: boolean }>(ACTIVE_USER_SQL, [userId]);
    return result.rows[0]?.active ?? false;
  }

  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }

  private toNumber(value: number | string | null): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
}
