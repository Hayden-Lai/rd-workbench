# PRJ-02A 第 1 轮 backend 原始回复（2026-12-15 16:06:20 北京时间）

<details><summary>思考过程</summary>

We need respond with fixes. Must output json then files. Need fix lint issues in projects.repository.ts and projects.service.ts. Also maybe test issues? Let's analyze thoroughly.

Task says only allowed files: projects/**, app.module.ts, docs/api/paths/projects.yaml, test/projects-read.spec.ts. We can write those. We need modify repository (remove unused DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL constants) and service (remove _deletedAt/_memberRole destructuring). Maybe also consider any other compile/type issues. Need ensure changes are minimal.

Let's inspect current repo file from prompt. Repository has constants DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL at top, unused. Remove them. Keep GROUP_SCOPE_PROJECT_IDS_SQL etc. Actually they are used by listInScopeProjectIds/isProjectInScope. Good.

Service currently has:
```
const { deleted_at: _deletedAt, member_role: _memberRole, ...summary } = base;
return {...summary, can_manage: access.can_manage, show_points: access.show_points, members,};
```
This destructuring with underscore causes no-unused-vars because variables named _deletedAt and _memberRole. Could avoid by explicit constructing return. Simpler:
```
const { deleted_at, member_role, ...summary } = base;
void deleted_at;
void member_role;
```
But no-unused-vars may still flag because they are named without underscore: destructured variables not used. Better build return manually:
```
return {
  id: base.id,
  code: base.code,
  name: base.name,
  description: base.description,
  difficulty: base.difficulty,
  priority: base.priority,
  status: base.status,
  pm_id: base.pm_id,
  pm_name: base.pm_name,
  member_count: base.member_count,
  task_total: base.task_total,
  task_accepted: base.task_accepted,
  progress: base.progress,
  plan_start: base.plan_start,
  plan_end: base.plan_end,
  deliverables: base.deliverables,
  paused_at: base.paused_at,
  created_at: base.created_at,
  can_manage: access.can_manage,
  show_points: access.show_points,
  members,
};
```
This avoids spread and unused vars. Need include all summary fields except deleted_at, member_role. Good.

But we should review potential type errors: base is ProjectDetailBaseRow includes deliverables, paused_at, created_at, deleted_at, member_role. list method returns ProjectSummaryRow fields. Good.

Need ensure ProjectDetailBaseRow type has deliverables etc. Return object accepted.

Also repository has list method with dynamic SQL. Potential issue params array initial [userId, globalManage], but globalManage is boolean, passed as $2. PostgreSQL likely uses boolean parameter; query type error "inconsistent types deduced for parameter"? Actually $2 used as boolean in can_manage and show_points. fine. But globalManage is boolean and used only in query `($2 OR p.pm_id = $1)`. However parameter $2 is boolean; in SQL `$2 OR ...` works. In previous test maybe fine. But there may be issue: params order. userId is $1, globalManage is $2. conditions use `p.pm_id = $1` etc. Later dynamic status uses params.push and $n. In `list` when canSeeAll false and inScopeIds length >0, `params.push(inScopeIds)` then `$3::bigint[]`; good. But `globalManage` param is also used in conditions? Actually `canSeeAll` is computed as globalManage || maxScope==='all'. If globalManage true, canSeeAll true, so no visibility filter. else canSeeAll may be true with maxScope all non-global and inScopeIds empty. fine. The `$2` appears in select always, so params always include globalManage. okay.

Potential issue: list method's `show_points` expression uses `$2 OR p.pm_id=$1 OR EXISTS member role member`. Correct. `can_manage` `($2 OR p.pm_id = $1)`. Good.

Potential issue: keyword: `(p.name ILIKE $n ESCAPE '\' OR p.code ILIKE $n ESCAPE '\')` uses same parameter twice at same position; PG should allow same param multiple times. okay. But escape string in SQL literal with single backslash? In JS template, `ESCAPE '\\'` produces SQL `ESCAPE '\'`? Let's reason: JS template literal `ESCAPE '\\'` results string `ESCAPE '\'`. In SQL standard, `'\'` is string containing backslash? PostgreSQL with standard_conforming_strings=on, backslash is literal, so `'\'` is a string of one backslash. Good. In previous code used `ESCAPE '\\'` maybe okay. Fine.

Potential issue: test insertion uses `dod_snapshot '[]'::jsonb`, `work_type_snapshot '{}'::jsonb`. Good.

Potential issue: test uses `CURRENT_TIMESTAMP` in p3 project insert; business code fine test. Time rule? tests can use? The rules say business code not new Date(); test perhaps okay? Already existing.

Need output only files in range, but user says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". We should output files that need modification, maybe app.module unchanged but perhaps need output? The instructions ask "然后每个文件一个块，整文件内容". We need output only files we write. We can output repository, service, maybe test? Since only fixes in repo and service. But maybe app.module unchanged? We don't need rewrite app.module if no change. But task says "文件范围" includes app.module and docs. Since we are only modifying repository/service, output those two. But might also need output test? No changes to test. However output only files with changes. The meta files list should list paths we wrote. We'll list those two. But maybe app.module no need. We need ensure project-access, controller, dto, module, test, docs are already current and valid from previous round; no need output. However the system may expect full files for all allowed? Usually "每个文件一个块，整文件内容" for every file you are writing. Since we are making changes to two files, output those two only. But the previous round's files are in worktree and accepted except lint fixes; only those two need change.

But we should be careful: The prompt says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". Then "上一轮审核意见与检查报错（必须全部解决）". So output modified files. Good.

Let's craft json first: status DONE or DONE_WITH_CONCERNS. likely DONE. files: ["apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts"]. needs [] concerns maybe none or mention no concerns. self_review: DoD etc. We need not mention scanned v-html reports irrelevant maybe. Keep concise.

Now full repository file with removed unused constants. Let's reconstruct entire repository from prompt, remove lines. Include everything else exactly. Need ensure no lint issue with other unused? Let's check repository types and methods. Imports: `import type { Queryable } from '../../db/types';` only. Good. Constants: DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL removed. GROUP_SCOPE_PROJECT_IDS_SQL and TEAM_SCOPE_PROJECT_IDS_SQL remain used. GROUP_PROJECT_IN_SCOPE_SQL and TEAM_PROJECT_IN_SCOPE_SQL used. No unused. Functions all used? `listInScopeProjectIds`, `isProjectInScope`, `list`, `findDetailBase`, `listMembers`, `findAccessBase` used in service. list's status keyword maybe used. Good.

Potential type issue: `deleted_at: Date | null` in ProjectAccessRow. `findAccessBase` returns. Good.

Service full file with explicit return. Need no unused variables. There may be no unused imports. All imports used. `ProjectAccessResult` imported type; used as return type. `ProjectListQuery` used. Good.

Let's write repository file clean. Ensure SQL strings safe and no semicolon issues. We'll copy from prompt, deleting first consts. Need exact indentation.

Let's produce.

But before final, consider if there are other D6 failures: lint warnings are warnings not errors, but D6 "lint/typecheck/test/build pass" maybe lint with warnings still exit 0? Usually ESLint exits 0 with warnings unless max-warnings. The previous error was errors only. Warnings okay. Good.

Potential issue: `pnpm typecheck` may fail due to `ProjectAccessRow` `deleted_at: Date | null` but `findAccessBase` query selecting `p.deleted_at` as timestamptz parsed to Date; `?` yes. `ProjectDetailBaseRow` `deleted_at: Date | null`. Good.

Potential issue: test maybe fails due to `status` filter P2 paused? Test P1 active P4 paused, P2 is paused. manager sees all active plus paused. In status active filter, manager should see only P1, but P3 deleted excluded. P4 paused not included. Good. P1 and P2 are all, but status active picks only P1. Good.

Potential issue: manager data scope team. The SQL list for manager computed canSeeAll = globalManage true (project.edit), so no scope filter. Good. boss globalManage true due `*`.

Potential issue: group leader scope group and no project.edit, canSeeAll false. In list query, `inScopeIds` includes P1? group leader group1 includes leader, eA, eB. P1 pm eA member eB, so inScopeIds includes p1. P2 pm otherPm in group2 not in group1, no members; not included. P4 pm eA included also. So leader list contains p1 and p4. Test only asserts contains p1. Good.

Potential issue: eD self scope sees P1? eD not member. `maxScope self` -> not canSeeAll, not group/team so inScopeIds empty. list SQL with canSeeAll false builds `memberOrPmClause` only; sees only projects where pm_id eD or member eD. none. Good.

Potential issue: eC observer member_role selected from project_member; detail base query with left join gives member_role 'observer'. resolveProjectAccess => memberRole observer, visible true, show_points false. Good.

Potential issue: show_points list item for eB member: SQL in list returns `show_points` true. Good. Test doesn't assert list show_points, but okay.

Potential issue: message for 404 "项目不存在". yes.

Potential issue: progress rounding. The SQL uses `ROUND(SUM(...) / SUM(...))::int`. In PostgreSQL, `ROUND(numeric)` returns numeric; `SUM(...)/SUM(...)` yields numeric? Could be integer division? They cast first term in case to numeric: `(CASE ... END)::numeric * t.fixed_points`. `t.fixed_points` numeric. So sum numeric. denominator `SUM(t.fixed_points)` numeric. division numeric. ROUND numeric. ::int. Good. For 83.33 -> 83, 71.43 -> 71. Good.

Potential issue: `count(*) FILTER (...)::int` maybe syntax `count(*) FILTER (WHERE ...)::int` is valid? It is `count(*) FILTER (WHERE ...)` returns bigint, then `::int`. In SQL `count(*) FILTER (WHERE t.status <> 'cancelled')::int` is okay. Fine.

Potential issue: `min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start` returns date parsed to string due type parser. Good.

Potential issue: `ProjectSummaryRow` includes `can_manage` `show_points` boolean. In repository list, select `($2 OR p.pm_id=$1) AS can_manage` is `boolean`. Good.

Potential issue: `globalManage` param is used as `$2` in list query even when `canSeeAll` false; `$2` boolean. Good.

Potential issue: `params` order in list. Conditions built after `visibilityClause`. Suppose canSeeAll false and inScopeIds length >0: params after initial pushes [userId, globalManage], then inScopeIds => `$3::bigint[]`. Then status pushes `$4`, keyword pushes `$5`. But `visibilityClause` includes `p.pm_id = $1 OR ... pm.user_id = $1` referencing param index 1. good. Show_points/can_manage still use `$2`, `$1` which are earlier. Good. If canSeeAll false and inScopeIds length 0: only params [userId, globalManage]; conditions `memberOrPmClause`. status uses $3 etc. Good.

Potential issue: if canSeeAll true (globalManage or all), params still includes `[userId, globalManage]`; no visibilityClause. status $3 etc. Select `$2 OR p.pm_id=$1` uses `$2` boolean. Good.

Potential issue: the `ORDER BY p.created_at DESC` without pagination. okay.

Potential issue: `deleted_at IS NULL` for all. Good.

Potential issue: `canSeeAll` computed as globalManage || maxScope === 'all'. For BOSS with `*`, globalManage true. For a role with scope all but no project.edit? Not in test. The spec says maxScope `all` should see all projects (visible true, but can_manage false, show_points false) according to 6.2 step 5. Our list canSeeAll true due maxScope all, no visibility filter. But `can_manage` in list returns `($2 OR p.pm_id=$1)`; for user with scope all and no project.edit, globalManage false, so can_manage only if pm. But resolveProjectAccess would give can_manage false, show_points false. In list SQL show_points returns `($2 OR pm OR member)`, i.e., false for pure scope all with no membership. Good. Does list need match resolveProjectAccess? Yes. Fine. But if canSeeAll true due maxScope all and user has member in some project, show_points true because member clause. That matches.

Now output.

Need ensure JSON meta no comments. I'll output:
{"status":"DONE","files":["apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts"],"needs":[],"concerns":[],"self_review":"..."}

Then FILE blocks. Use <<<FILE path="...">>> code <<<END>>>.

Let's draft repository content. To avoid mistakes, copy entire current repository from prompt and delete first two SQL constants. Let's regenerate carefully.

Repository file:

```
import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = ...
...
```

No blank comment. Let's include all constants from prompt except DIRECT and TEAM. Need ensure exact SQL string. I'll copy from prompt.

Potential line: `SELECT DISTINCT p.id` in GROUP_SCOPE_PROJECT_IDS_SQL. good.

Proceed.

Service file with explicit return.

Let's produce final.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts"],"needs":[],"concerns":[],"self_review":"修复上一轮 lint 报错：删除 projects.repository.ts 中未使用的 DIRECT_GROUP_USER_IDS_SQL/TEAM_USER_IDS_SQL；projects.service.ts 详情返回改为显式字段构造，去掉未使用的解构变量。未改任务范围外文件；权限、数据范围、进度算例、契约与测试结构保持上一轮实现。"}
```

<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
```ts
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
}
```
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
```ts
import { Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type { ProjectListQuery } from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }
}
```
<<<END>>>