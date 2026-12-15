# PRJ-02A 第 0 轮 backend 原始回复（2026-12-15 16:03:29 北京时间）

<details><summary>思考过程</summary>

我们需要实现任务 PRJ-02A。需要写文件：apps/api/src/modules/projects/**（6个文件：projects.module.ts, projects.controller.ts, projects.service.ts, projects.repository.ts, projects.dto.ts, project-access.ts），app.module.ts 修改，docs/api/paths/projects.yaml，apps/api/test/projects-read.spec.ts。

需要仔细读任务卡、规格文档。只有允许范围内的文件。禁止修改其他。

关键点：
- 模块骨架，权限判定，只读接口。
- 控制器级 @RequirePerm('project.view')。
- 数据范围 SQL 过滤列表。
- 进度计算算例 83/71。
- 18 个测试用例。
- 注意总管修正：eD 新增，用例3/4用 eD；用例14/15名称明确 code/name；用例12/13不同项目 P1/P4 避免顺序影响；列表项也要 show_points；keyword ILIKE 参数化转义；NOT_FOUND message 项目不存在；SQL 参数类型一致。

需要确认现有代码中是否有 zod 校验管道、错误处理器等。我们从签名清单中看到很多。需要 import @rdw/shared 中实际导出。spec 说错误码从 packages/shared/src/errors.ts，我们只能用 VALIDATION_FAILED, PERM_FORBIDDEN, NOT_FOUND。AppError 构造需要 ErrorCode 类型。projects.service 需要 PermissionService。但 projects module 需要 import RbacModule? RbacModule 是全局? 查看 app.module: RbacModule imports。RbacModule 装饰器是 @Global()，所以 PermissionService 全局可用？但 projects module 里需要注入 PermissionService，可能仍需导入? 全局模块导出 PermissionService，任何模块都可以注入，不需要 imports 列表。不过参考 work-types module imports AuditModule、DbModule。我们需要 DbModule 全局? 查看 DbModule 可能是 @Global？从签名清单 db.module 未说明 global。但 work-types module imports DbModule，因此 DbModule 不是全局或者也可以导入。我们 projects module imports DbModule。PermissionService 可以从 RbacModule 全局导入，无需导入 RbacModule，因为 @Global。但为了明确也可以不导入？Nest 全局模块的提供者可以直接注入到任何模块的 providers，无需 imports。我们只用 PermissionService 注入，不需要导入 RbacModule。但 DbModule 需要导入以提供 DbService（如果不全局）。Database probably not global? 查看 work-types module 导入 DbModule。我们跟随。

- projects module 提供 Clock：{ provide: Clock, useValue: clock }。

- project-access.ts 纯函数，不依赖 Nest。

需要实现 service 提供 getAccess(userId, projectId) 方法供后续任务复用。但任务卡说的是后续复用，不是接口。我们可以在 service 实现 getAccess。实际 controller 可能使用 list/get 方法，service 内部通过 getAccess 判定。

需要接口返回：
列表：{ items: ProjectSummary[] }，无需 page/pageSize/total? 规格 4.1 响应 200 只显示 items 数组，没有分页包装。DoD 第7条说列表接口返回 `{ items: ProjectSummary[] }`，字段完整，加 show_points。注意是 `{ items: ProjectSummary[] }` 不是分页结构。查询参数 status, keyword，但没有 page/pageSize。所以列表不需要分页。排序 created_at DESC。

详情返回 ProjectDetail。

需要看 app.module 修改：只要加 import { ProjectsModule }，imports 加一项。注意原有 import 顺序不重要，添加。

契约 projects.yaml：需要符合 openapi 组件。我们可以参考 work-types.yaml，使用 components refs。但我们只能写 paths/projects.yaml，不能改 components。可以引用 components/parameters? work-types 使用了 '#/components/parameters/Page' 等。我们需要确认 components 中有 BadRequest, Unauthorized, Forbidden, NotFound。这些存在。还要注意路径使用 /projects 和 /projects/{id}。参数 id schema integer int64 minimum 1。查询参数 status enum，keyword string。

需要确保 openapi lint。

测试文件：需要按照 support-handler-only.spec 风格。不能用 Date.now? 测试可以用 new Date? 测试代码不在业务代码限制内？硬规则说业务代码不用 new Date，测试可以用。但测试参考中有 new Date()。我们测试需要 period 插入，参考 support 用了 `new Date().toISOString().slice(0,7)`。我们可以沿用，但注意测试不禁止。不过最好用固定月份避免当前日期？但环境月份可能。参考已有测试用当前月份，任务 spec 没有明确 period，但任务插入需要 period_id 外键。需要插入 period 行。月份可以固定 '2025-01' 还是当前？因为任务表 period_id 引用 period，我们需要 period 行。可以固定月份，无影响。

在测试中，要插入 project 表，需要使用字段。项目中 deliverables jsonb 默认 '[]'。created_by 必填。pm_id 必填。需要 app_user。我们需要建立组织 org_unit 及 app_user.org_unit_id 以测试 group/team 数据范围。权限判定中数据范围 group/team 依赖 org_unit。测试中只有 group_leader 数据范围 group，经理 team，等需要 org_unit 树。为了简单，可按 support 仅 seed roles/users。但要以 group scope 测试组长可见 eA 的项目。需要组长与 eA/eB 同组。eA、eB 的 org_unit_id 需指向同一个 group。组长的 org_unit_id 应该也指向这个 group 或父 group？数据范围 group 的定义在 tasks-crud repository 中 DIRECT_GROUP_USER_IDS_SQL 是 me.org_unit_id 及其直接子单位 union，然后用户在该单位。所以如果组长在 group 单位，eA/eB 在同一 group 单位或直接子单位，则属于 group 范围。我们可建立 org_unit type 'group'，让组长、eA、eB、eC? 注意 eC 也要 observer，并且不在组长组？规格第10节修正 eC 不在组长组里，eD 也不在组长组里。组长只能看到组内成员项目 P1（pm eA），eB member。需要 eA、eB 属于组长 group 数据范围。我们设置 org_unit group G1。组长、eA、eB 都属于 G1。eC、eD 属于另一个 unit G2? 或者 null。为让 eC observer 但不在组长组，给 eC org_unit_id 为 G2（或者其他）。eD 也在 G2。经理 team scope，需要 team 树? 经理 team 可以看到全部项目（全局管理有 project.edit，所以即使 team，全局管理直接 sees all）。组长没有 project.edit，只靠 group scope。合理。

需要插入 org_unit 表? 表结构允许 type 'team','group'，name, parent_id, leader_user_id。插入 org_unit 之前需要? 主键 identity。app_user 有 org_unit_id 外键。需要先插入 org_unit，再更新 user 的 org_unit_id。但 support 参考没有插入 org_unit。我们插入 app_user 时可以不指定 org_unit_id，但后续更新 app_user set org_unit_id。

对于 group/team 数据范围纯函数，resolveProjectAccess 输入简化版中 service 由 SQL 算 in_scope。规格第10节第4条：可以由 service 先在 SQL 里算出 in_scope:boolean，纯函数输入为 {userId, permissions, scopes, pm_id, deleted, member_role, in_scope}。也可以完整版。但决定采用哪种。为了更符合第6.2节与第10修正，可以简化。DoD 第4条说 project-access.ts 导出 resolveProjectAccess(input): ProjectAccessResult，不依赖 Nest。输入可以用简化版。我们需要在 service 使用这个纯函数。纯函数判定顺序满足 6.2。但 6.2 原始复杂，第10修正说简化输入也接受。我们选简化版更容易。需要定义 types。

注意纯函数需要 hasPermission 考虑 '*'。实现：
- if deleted true return false all.
- global manage = permissions includes '*' or project.edit. If true visible/can_manage/show_points true.
- PM = pm_id === userId -> visible, can_manage, show_points true.
- member_role not null? member 判断：if userId is member? For simplified input we have member_role: 'member' | 'observer' | null. If member_role exists (member or observer) then visible true, can_manage false, show_points = member_role === 'member'.
- Then scope in_scope: if maxScope all -> visible true can_manage false show_points false; if group/team and in_scope true -> visible true can_manage false show_points false.
- But need handle maxScope 'related'? The spec 6.2 says data scope rank self < group < team < related < all. For related, other unsupported should not visible. But if maxScope === 'related'? In matrix, sales no permission. Other roles maybe related? For project.view user with related? possible? The spec says data range max among scopes. If maxScope related and not member/pm/global, should not visible. In simplified input, in_scope passed as boolean for group/team only. maxScope all gives visible. For related and self no visibility. Good.

But how to compute in_scope in SQL? Repository has to compute whether PM or any member belongs to current user's group/team user sets. For list filtering in SQL, we need to construct condition: global manage sees all? Actually global manage = project.edit or '*' sees all. Else pm_id = me OR is member OR (maxScope group/team AND in_scope true). But maxScope used both? Actually resolve access includes maxScope. But for SQL list filter, need combine. We need list query filter in SQL per spec: "列表接口的可见性过滤必须在 SQL 里完成（全局管理者不过滤；否则 pm_id=$me OR 是成员 OR in_scope）". So service can compute globalManage, maxScope. For non-global, SQL adds:
`AND (p.pm_id = $me OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $me) OR p.id IN (in_scope_project_ids))`
But in_scope_project_ids for group/team: project id where its pm or any member belongs to user's group/team user set. We can compute via subquery similar to DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL.

Alternatively, repository method can accept `ctx` with userId, permissions, scopes and build SQL. Service resolves global/manage and maxScope, passes to repository. We need ensure controller doesn't handle.

For details: service calls repository.findDetail maybe with same ctx. Then execute resolveProjectAccess. Details SQL should include member_role for current user and in_scope boolean. We also need show_points and can_manage computed. Maybe service fetches detail row with `member_role` and `in_scope` computed in SQL, plus project fields, members, etc., then call resolveProjectAccess pure function. If not visible throw NOT_FOUND.

List: repository list returns project summaries with fields + show_points? Actually can_manage/show_points per row. For list, service may map? Since list items need can_manage and show_points. For each item, we could compute in SQL or service. But spec D2 says 可见性与 can_manage/show_points 按规格，列表过滤 SQL。列表项 can_manage 可以在 SQL 表达式中计算（p.pm_id = me OR has project.edit OR '*')。show_points 可同理。但是因为 global manage vs member/pm. Can use SQL CASE.
But project-access 纯函数 intended for service reuse. For list we can compute in SQL, or fetch raw and compute by service. But DoD 2 says 列表过滤在 SQL 中完成。列表项的 can_manage/show_points 也可以 SQL 完成。Maybe simpler: repository list returns rows with `can_manage` and `show_points` computed by SQL using input `permissions` and userId. But computing show_points requires knowing member_role of current user for each project. That's available in row. For pm_id equals me -> can_manage true show_points true. Member -> can_manage false show_points member_role='member'. Global manage -> both true. In scope from group/team -> both false. So SQL can compute:
`can_manage = (has global manage) OR p.pm_id = $me`
`show_points = (has global manage) OR p.pm_id = $me OR (pm.member_role = 'member' AND pm.user_id = $me)` (but need left join member). But if user is observer/member, can_manage false. It's doable. However if user sees via group/team scope and is also member? Then member logic takes precedence according 6.2 order: PM, member, then scope. If user is observer and in_scope group, show_points false anyway. Good. We can compute in SQL with left join current member row.

But if user sees via group/team scope and not member, can_manage false show_points false. Fine.

However project-access pure function still used for getAccess and maybe list computation. We could also use SQL return `member_role` and `direct_member` then service maps with resolve. But DoD says getAccess method exists. For list, we can rely SQL already.

But need ensure list filtering: 
- global manage: no filter besides deleted_at is null and status/keyword.
- non-global: filter `(p.pm_id = $me OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id=p.id AND pm.user_id=$me) OR p.id IN (subquery for in_scope projects only if maxScope in ('group','team')))`.
Since maxScope dependent on user. Service passes maxScope to repository. If maxScope all -> no extra filter (besides global? all maybe non-global? but all is a scope, if user has all scope but no project.edit? possible? Should they see all projects? 6.2 says maxScope all -> visible true. So if user has scope all, even without global manage, list filter should not filter. So repository should: if globalManage OR maxScope==='all' -> no visibility filter. Else condition includes pm_id/me OR member OR (in_scope if maxScope group/team).
For maxScope group/team, include in_scope. For self/related, only pm/member.
Thus service passes a boolean `canSeeAll` = globalManage || maxScope === 'all', and scopeKind for group/team.

Simpler: repository accepts `ctx` with permissions, scopes, userId. It can compute globalManage and maxScope itself using pure functions? repository should not contain business rules? But maxScope calculation is permission parsing, not DB business. Could import from project-access? But repository should be only SQL. We'll keep service computes.

Need compute maxScope in service maybe using a pure function. Could implement `maxDataScope(scopes)` in project-access exported? Not required but useful. Could define in project-access and use in service/list.

Let's define in project-access.ts:
```
export type ProjectAccessInput = {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
};
export interface ProjectAccessResult { visible: boolean; can_manage: boolean; show_points: boolean; }
export function hasPermission(permissions, code): boolean
export function maxDataScope(scopes): 'self'|'group'|'team'|'related'|'all' // return highest
export function resolveProjectAccess(input): ProjectAccessResult
```
pure.

MaxScope rank self=0, group=1, team=2, related=3, all=4. If scopes empty? Maybe defaults self? but likely at least one. Use reduce.

Service uses context from PermissionService.getCurrentUserContext(userId). This gives permissions sorted and scopes array. It returns scopes one element per current code but could be array. We compute maxScope.

Repository:
- listProjects(q, options: { userId, canSeeAll: boolean, scope?: 'group'|'team', status?, keyword? }): Promise<ProjectSummaryRow[]> where row includes fields and can_manage/show_points maybe? Could compute here. Need member_count: count project_member plus PM? Spec: member_count in list = 5. It says member_count. Probably count distinct project members + PM? In detail members include PM + project_member. So member_count should count PM plus project_member. If PM already in project_member maybe should not double count. Need distinct. We'll compute:
`member_count = (SELECT count(DISTINCT x.user_id) FROM (SELECT pm_id FROM project WHERE id=p.id UNION SELECT user_id FROM project_member WHERE project_id=p.id) x)`
But PM row always project row. Could SQL simpler:
`(SELECT count(DISTINCT user_id) FROM project_member WHERE project_id = p.id) + (CASE WHEN NOT EXISTS (SELECT 1 FROM project_member WHERE project_id=p.id AND user_id=p.pm_id) THEN 1 ELSE 0 END)`.
But if no members, +1 for PM. Good.
- task_total, task_accepted, progress, plan_start, plan_end computed via task aggregation. Need progress calculation using fixed_points. We can do a subquery with selected tasks and compute weighted average.
Progress formula: round(sum(effective_progress * fixed_points)/sum(fixed_points)) where effective_progress case status accepted/closed 100, rejected 0, else progress. Only status <> 'cancelled'.
SQL:
```
SELECT
  p.id, ...
  COALESCE(t.task_total,0) AS task_total,
  COALESCE(t.task_accepted,0) AS task_accepted,
  COALESCE(t.progress,0) AS progress,
  t.plan_start,
  t.plan_end
FROM project p
LEFT JOIN LATERAL (
  SELECT
    count(*) FILTER (WHERE status <> 'cancelled') AS task_total,
    count(*) FILTER (WHERE status IN ('accepted','closed')) AS task_accepted,
    CASE
      WHEN SUM(fixed_points) FILTER (WHERE status <> 'cancelled') = 0 THEN 0
      ELSE ROUND(SUM(CASE ... effective_progress END * fixed_points) FILTER (...) / SUM(fixed_points) FILTER (...))
    END AS progress,
    min(start_date) FILTER (WHERE status <> 'cancelled') AS plan_start,
    max(due_date) FILTER (WHERE status <> 'cancelled') AS plan_end
  FROM task
  WHERE task.project_id = p.id
) t ON true
```
But need exclude cancelled in sum for fixed_points and effective_progress * fixed_points. We need FILTER. Ensure numeric types. `ROUND` numeric returns numeric, pg parser numeric -> number. We can use:
```
CASE WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
ELSE ROUND(SUM(CASE WHEN t.status IN ('accepted','closed') THEN 100 WHEN t.status = 'rejected' THEN 0 ELSE t.progress::numeric END * t.fixed_points) FILTER (WHERE t.status <> 'cancelled') / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'))::integer END
```
`t.progress` is integer, multiply by numeric fixed_points -> numeric. Round returns numeric. Cast to integer? progress field is potentially integer in response? spec says progress 71, number. We can return integer but maybe numeric. Cast to integer is okay. But if exactly .5? Round rounds to nearest integer. We can `ROUND(...)::int`. 
`SUM(... FILTER ... )` returns numeric because fixed_points numeric. If no rows, returns null. Use COALESCE.
`plan_start` and `plan_end` are date, type parser returns string YYYY-MM-DD. min/max of date returns date. Good.

Need member_count query separately perhaps.

Can compute `can_manage` and `show_points` in SQL. But we can also compute in service after query? For list we can compute in SQL to avoid service needing member_role. But we have to pass permissions and userId. SQL can use boolean:
`can_manage = ($globalManage OR p.pm_id = $userId)`
`show_points = ($globalManage OR p.pm_id = $userId OR EXISTS (SELECT 1 FROM project_member cm WHERE cm.project_id = p.id AND cm.user_id = $userId AND cm.member_role = 'member'))`
This covers member member_role and observer false. If user is PM, yes true. If global manager, true.

So repository list returns summary rows with can_manage and show_points. Good.

Details:
Repository should fetch detail row plus current member_role for current user, in_scope boolean, members list, deliverables. Could split queries? We can do `findDetailScoped` returning project base plus member_role and in_scope.
The service can then call resolveProjectAccess and throw NOT_FOUND if not visible. But repository might already filter? We can fetch row by id without visibility filter, then service calls access. That's okay. But need ensure deleted/invisible -> 404. Service handles.
Detail row fields: id, code, name, description, difficulty, priority, status, pm_id, pm_name (join app_user), member_count, task_total, task_accepted, progress, plan_start, plan_end, deliverables, paused_at, created_at, member_role, in_scope.
Then service calls resolveProjectAccess({ userId, permissions, scopes, pmId, deleted: deleted_at != null? Actually deleted_at from row, memberRole, inScope}). If not visible throw AppError NOT_FOUND '项目不存在'. Then returns with can_manage/show_points. But detail response also needs members. So need separate `listMembers(q, projectId): Promise<MemberRow[]>` and call when visible. Or combine in one repository method with both? We can have repository `findDetail` returning base row; service if visible then calls `listMembers`. That's fine. But we also need pm role. listMembers includes PM and project_member, open_task_count. 

Alternatively repository `findProjectDetailBase(q, projectId, userId)` return base + member_role + in_scope. Then service calls `listMembers(q, projectId)` after visible. Simpler.

MemberRow should have user_id, display_name, member_role, is_pm, open_task_count.
SQL:
- Get PM and all project_member. We need PM always, with member_role deriving from project_member if exists else 'member'. `is_pm = user_id = pm_id`.
- open_task_count = count of tasks for that user in this project status not in cancelled, accepted, closed.
We can construct:
```
WITH members AS (
  SELECT u.id AS user_id, u.display_name, pm.member_role, (u.id = p.pm_id) AS is_pm
    FROM project p
    CROSS JOIN app_user u
    LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = u.id
   WHERE p.id = $1
     AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
)
SELECT m.user_id, m.display_name,
       COALESCE(m.member_role, 'member') AS member_role,
       m.is_pm,
       (SELECT count(*) FROM task t WHERE t.project_id = $1 AND t.owner_id = m.user_id AND t.status NOT IN ('cancelled','accepted','closed')) AS open_task_count
  FROM members m
 ORDER BY m.user_id ASC
```
But if PM not in project_member, left join gives null member_role -> coalesce 'member'. Need avoid duplicate if PM is also in project_member: left join gives one row if user=pm and pm exists; if user=pm and no pm record, row with pm null. Good. But CROSS JOIN with app_user then filter may include all? no.

Potential issue: if PM has a project_member record with observer role? Spec says member_role for PM if in project_member uses that role. In 6.7: PM member_role 取 project_member.member_role（PM 可能不在 project_member 表中，此时 member_role 取 'member'）。 So if PM is in project_member with 'observer', we use observer? It says yes. We'll implement COALESCE(pm.member_role,'member'). Good.

`member_count` for summary: count distinct user ids where u.id = pm_id OR project_member. Could use same CTE.

Need list SQL filter by scope:
Let's design repository `listProjects`:
Input: q, params:
```
userId: number
canSeeAll: boolean
scope: 'group' | 'team' | null  // null means no in_scope filter
status?: string
keyword?: string
```
where canSeeAll = globalManage || maxScope === 'all'. If canSeeAll, no visibility condition besides `p.deleted_at IS NULL`. Else:
- Always include global deleted condition.
- Add `AND (p.pm_id = $userId OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $userId) OR p.id = ANY($inScopeIds))` if scope group/team.
But `p.id = ANY($inScopeIds)` requires inScopeIds array. We can compute with subquery instead of array, avoiding dynamic parameter:
For group:
```
p.id IN (
  SELECT pm.project_id
    FROM project_member pm
    JOIN app_user u ON u.id = pm.user_id
   WHERE u.id IN (DIRECT_GROUP_USER_IDS_SQL?) -- but DIRECT_GROUP_USER_IDS_SQL returns user ids for current user group
  UNION
  SELECT p2.id
    FROM project p2
    JOIN app_user pmu ON pmu.id = p2.pm_id
   WHERE pmu.id IN (DIRECT_GROUP_USER_IDS_SQL with $userId)
)
```
But DIRECT_GROUP_USER_IDS_SQL is a CTE we can reuse but it expects `$1` as current user id and returns user ids. We need combine for pm and member. Could define a SQL constant `IN_SCOPE_PROJECT_IDS_SQL` for group and team. It might be easier with CTE:
```
WITH me AS (
  SELECT COALESCE(org_unit_id, -1) AS org_unit_id FROM app_user WHERE id = $userId
),
direct_units AS (
  SELECT org_unit_id AS id FROM me
  UNION
  SELECT child.id FROM org_unit child JOIN me ON child.parent_id = me.org_unit_id
),
scope_users AS (
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
)
SELECT DISTINCT p.id
  FROM project p
 WHERE p.deleted_at IS NULL
   AND (p.pm_id IN (SELECT id FROM scope_users)
        OR EXISTS (
          SELECT 1 FROM project_member pm WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
        ))
```
For team, tree recursive. Could simply inline group/team CTE in list query condition via EXISTS:
```
AND (
  p.pm_id = $userId
  OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $userId)
  OR EXISTS (
    SELECT 1
    FROM ...
  )
)
```
But this may be messy. Another approach: Service computes `inScopeProjectIds: number[]` by repository method `listInScopeProjectIds(q, userId, scope)`. Then list query uses `p.id = ANY($inScopeIds::bigint[])`. But service calls this separately. That's okay and maybe simpler. But spec D2 says list filtering in SQL; still done. We can have repository `listInScopeProjectIds(q, userId, scope): Promise<number[]>` executing the group/team CTE and returning ids. Then list query gets param array. This avoids massive SQL in list. But two queries per list acceptable.

We can define:
- `GROUP_SCOPE_PROJECT_IDS_SQL` and `TEAM_SCOPE_PROJECT_IDS_SQL` (or a method builds). They should be parameterized with `$1` userId.
`GROUP_SCOPE_PROJECT_IDS_SQL`:
```
WITH me AS (
  SELECT COALESCE(org_unit_id, -1) AS org_unit_id
    FROM app_user
   WHERE id = $1
),
direct_units AS (
  SELECT org_unit_id AS id FROM me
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
   AND (p.pm_id IN (SELECT id FROM scope_users)
        OR EXISTS (
          SELECT 1 FROM project_member pm
           WHERE pm.project_id = p.id
             AND pm.user_id IN (SELECT id FROM scope_users)
        ))
```
TEAM: recursive unit_tree as given. 
Could use same SQL with `$1::bigint` maybe not needed.

Then in service list:
- context = permissionService.getCurrentUserContext(userId)
- globalManage = hasPermission(perms,'project.edit') // hasPermission handles '*'
- maxScope = maxDataScope(scopes)
- if globalManage or maxScope==='all': canSeeAll true. Else:
  - if maxScope group/team: inScopeIds = repository.listInScopeProjectIds(q? db.query, userId, maxScope)
  - else empty.
- repository.listProjects(db, { userId, canSeeAll, inScopeIds, status, keyword })
- But repository.listProjects should accept Queryable? Since service may use db tx? Read only no tx needed. But use db (DbService) which is Queryable. For test direct SQL insert no issue.

We need list status filter and keyword ILIKE. Repository should build dynamic SQL with parameters. But we want SQL constants. Dynamic where clauses with fixed placeholders is fine; we build array of conditions and params. But need ensure no SQL injection. We can construct parameterized query string.

Could write repository list method constructing SQL:
```
const params: unknown[] = [];
const conditions: string[] = ['p.deleted_at IS NULL'];
if (!canSeeAll) {
  conditions.push(`(p.pm_id = $${params.push(userId) - 1} ... 
  ...
)
```
But dynamic condition using `$n` works. Need careful. Better to always pass userId even if canSeeAll? not needed.
For keyword: escape and use `(p.name ILIKE $n ESCAPE '\' OR p.code ILIKE $n ESCAPE '\')`.
Need escape backslash first then `%` `_`. The pattern param is `%escaped%`.
For status: `p.status = $n`.
For inScopeIds: `p.id = ANY($n::bigint[])`.
We cannot use dynamic IN with empty array? If maxScope group/team and inScopeIds empty, ANY(empty) false. Fine. Need param typed bigint[]; pg array must be passed as JS array. But test warning about same `$n` used in different types? We won't reuse param. Good.

Need include can_manage/show_points in select:
```
((${canSeeAll} OR p.pm_id = $userIdPlaceholder) AS can_manage,
(((${canSeeAll}) OR p.pm_id = ${userIdPlaceholder} OR EXISTS (... member_role='member' ... )) AS show_points
```
But if canSeeAll false, we still need userId param for pm/show. So pass userId always. If canSeeAll true, we can avoid but okay. We'll always pass userId early.

Alternatively compute in SQL:
`can_manage = ($globalManage OR p.pm_id = $userId)`. But globalManage boolean parameter cannot be used directly? yes `$globalManageParam` may be boolean. We'll pass as boolean or use `$canSeeAll` maybe. But can_manage should be globalManage not canSeeAll? canSeeAll includes scope all. If scope all but no project.edit, can_manage false. So need globalManage specifically. We can pass `globalManage` boolean to repository not `canSeeAll`. For can_manage use globalManage. For visibility, use `canSeeAll = globalManage || maxScope === 'all'`. Could pass both. To simplify, repository list params: { userId, globalManage, canSeeAll, inScopeIds?, status?, keyword? }.
Then can_manage: `$globalManage OR p.pm_id = $userId`.
show_points: `$globalManage OR p.pm_id = $userId OR EXISTS (SELECT 1 ... member)`.
Visibility: if !canSeeAll add conditions.

But need ensure show_points for member who is PM? pm_id catches. For member, show_points = member_role maintain. Good.
For group/team scope with user might also be PM? pm catches first. Good.

Need also `member_count`.
SQL select:
```
SELECT
  p.id, p.code, p.name, p.description, p.difficulty, p.priority, p.status,
  p.pm_id,
  u.display_name AS pm_name,
  (SELECT count(DISTINCT x.user_id) FROM (
     SELECT p.pm_id AS user_id
     UNION
     SELECT pm.user_id FROM project_member pm WHERE pm.project_id = p.id
  ) x)::int AS member_count,
  COALESCE(t.task_total, 0)::int AS task_total,
  COALESCE(t.task_accepted, 0)::int AS task_accepted,
  COALESCE(t.progress, 0)::int AS progress,
  t.plan_start,
  t.plan_end,
  ($globalManage OR p.pm_id = $userId) AS can_manage,
  ($globalManage OR p.pm_id = $userId OR EXISTS (...) ) AS show_points
FROM project p
JOIN app_user u ON u.id = p.pm_id
LEFT JOIN LATERAL (...) t ON true
WHERE ... conditions ...
ORDER BY p.created_at DESC
```
Need `ROUND` from numeric returns numeric, casting to int may fail if null? COALESCE handles. `member_count` subquery can return bigint count; cast int.

For detail base:
```
SELECT p.id, p.code, p.name, p.description, p.difficulty, p.priority, p.status,
       p.pm_id, u.display_name AS pm_name,
       p.deliverables, p.paused_at, p.created_at, p.deleted_at,
       (same member_count) AS member_count,
       (same task metrics) AS task_total, task_accepted, progress, plan_start, plan_end,
       pm.member_role,
       (in_scope bool) AS in_scope
FROM project p
JOIN app_user u ON u.id=p.pm_id
LEFT JOIN project_member pm ON pm.project_id=p.id AND pm.user_id=$userId
LEFT JOIN LATERAL (...) t ON true
WHERE p.id = $projectId
```
`in_scope` for detail: need computed based on current user's scope. But detail service doesn't know scope? We can compute in service. But repository method can compute `in_scope` using a subquery of project id in scope ids? But that depends on scope (group/team). For detail, service can compute after? Maybe easier: service has maxScope and can get inScopeSet? But to compute in_scope for a specific project, we can call repository `isProjectInScope(q, userId, projectId, scope): Promise<boolean>` after initial fetch. Or include in detail query using EXISTS with group/team CTE inline based on passed `scope`. Since only one project id, we can have repository method accept scope and calculate in_scope via SQL expression:
For group:
`EXISTS (SELECT 1 FROM scope_users su WHERE su.id = p.pm_id OR EXISTS (SELECT 1 FROM project_member pm2 WHERE pm2.project_id=p.id AND pm2.user_id=su.id))`
But that would mean any scope_user is PM or member. Since scope_users is current user group/team set. We can compute with CTE inside. Simpler: service could call `repository.listInScopeProjectIds(q, userId, scope)` once? But for detail maybe just check if projectId in list. However detail fetch can happen separately. We can call listInScopeProjectIds for detail after? It could be costly but one project. Alternative repository method `isProjectInScope` returns boolean. We'll implement `isProjectInScope(q, userId, projectId, scope)`. In SQL, use similar group/team CTE and check if any scope user is pm or member of that project.

We can have repository method for group and team separately? Or build dynamically but parameterized. We'll write:
```
private projectInScopeSql(scope: 'group' | 'team'): string {
  if (scope === 'group') { ... }
  else { ... }
}
```
with CTE and then `SELECT EXISTS (SELECT 1 FROM scope_users su WHERE su.id = p.pm_id OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = su.id)) AS in_scope FROM project p WHERE p.id=$projectId`. Params userId, projectId. Or return boolean.

Actually listInScopeProjectIds uses same CTE but returns all project ids. We can define two SQL constants: `GROUP_SCOPE_USER_IDS_SQL`? The spec says repository 照抄 DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL as constants. We should include those two constants exactly. Then use them inside larger CTE? We could define those constants and use them with placeholders. But they are standalone CTE needing `$1` as user id. For list in scope project ids, we can compose:
```
const GROUP_SCOPE_PROJECT_IDS_SQL = `
WITH scope_users AS (
${DIRECT_GROUP_USER_IDS_SQL} -- but this includes WITH me... can't nest directly
)
SELECT ...
`
```
Not straightforward because CTE definitions can't contain top-level WITH. But we can incorporate directly.

Spec says repository must 照抄 DIRECT_GROUP_USER_IDS_SQL and TEAM_USER_IDS_SQL 两个 SQL 常量（原文照抄，不改 SQL 内容）。We can define them exactly as in tasks-crud. We can also define our own combined CTE with those user selection logic inline (same content) or reuse via string interpolation? Better define `DIRECT_GROUP_USER_IDS_SQL` exactly as given and `TEAM_USER_IDS_SQL` exactly as given, then in listInScopeProjectIds use a CTE that is not exactly but equivalent. But having constants satisfies.

We need `listInScopeProjectIds`:
For group:
```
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
   AND (p.pm_id IN (SELECT id FROM scope_users)
        OR EXISTS (
          SELECT 1 FROM project_member pm
           WHERE pm.project_id = p.id
             AND pm.user_id IN (SELECT id FROM scope_users)
        ))
`;
```
This doesn't reuse the exact constants. Could define a helper function that returns the scope users CTE based on scope, but then constants still exist. That's okay.
Similarly TEAM.

Or we can use constants in listInScopeProjectIds via:
```
const userScopeCte = scope==='group' ? DIRECT_GROUP_USER_IDS_SQL.replace('FROM app_user me', 'FROM (SELECT $1::bigint AS me_id)')? Not safe. Keep separate.

Need ensure SQL constants are "原文照抄". We'll place exact strings.

Service methods:
- `async list(actor, query)`:
  - ctx = await permissionService.getCurrentUserContext(actor.id)
  - globalManage = hasPermission(ctx.permissions, 'project.edit')
  - maxScope = maxDataScope(ctx.scopes)
  - canSeeAll = globalManage || maxScope === 'all'
  - let inScopeIds: number[] = []
  - if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
       inScopeIds = await repository.listInScopeProjectIds(this.db, actor.id, maxScope)
    }
  - items = await repository.list(this.db, { userId: actor.id, globalManage, canSeeAll, inScopeIds, status: query.status, keyword: query.keyword })
  - return { items }
- `async get(actor, id)`:
  - ctx = await permissionService.getCurrentUserContext(actor.id)
  - base = await repository.findDetailBase(this.db, id, actor.id) // includes member_role and deleted_at? and maybe no in_scope
  - if not base throw NOT_FOUND
  - const inScope = await repository.isProjectInScope(this.db, actor.id, id, maxScope) maybe compute only if needed.
  - const access = resolveProjectAccess({ userId: actor.id, permissions: ctx.permissions, scopes: ctx.scopes, pmId: base.pm_id, deleted: base.deleted_at !== null, memberRole: base.member_role, inScope })
  - if !access.visible throw NOT_FOUND '项目不存在'
  - members = await repository.listMembers(this.db, id)
  - return { ...fields, can_manage: access.can_manage, show_points: access.show_points, members }

But computing in_scope in service with repository.isProjectInScope is okay. But if maxScope not group/team, inScope false.
Need pass maxScope to repository list? list handled.

`getAccess(userId, projectId)` method should return ProjectAccessResult. It should:
- ctx = permissionService.getCurrentUserContext(userId)
- base = repository.findProjectForAccess(projectId, userId) maybe returns { pm_id, deleted_at, member_role } and inScope
- compute inScope if group/team
- resolve.

We'll implement `getAccess(userId, projectId): Promise<ProjectAccessResult>`:
  - ctx
  - row = await repository.findAccessBase(projectId, userId) with member_role and deleted_at
  - if !row return visible false? maybe project not found → false.
  - maxScope
  - inScope = (maxScope group/team) ? await repository.isProjectInScope(...) : false
  - resolve.

Need ensure NOT_FOUND thrown in get. Could call getAccess then if not visible throw. But getAccess returns false if not found; get can distinguish.

DTO:
- `ProjectListQuerySchema = z.object({ status: z.enum(['active','paused','completed','cancelled']).optional(), keyword: z.string().max(100).optional() })`
- `ProjectIdParamSchema = z.coerce.number().int().positive()`.
Type exports.

Controller:
- @Controller('projects')
- @RequirePerm('project.view')
- @Get() list(@Query(new ZodValidationPipe(ProjectListQuerySchema)) query, @Req() request: AuthedRequest) => service.list(request.user.id, query)
- @Get(':id') get(@Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id, @Req() request) => service.get(request.user.id, id)

Need import Req? yes. `type AuthedRequest = FastifyRequest & { user: { id: number } };` The guard attaches user? From auth guard probably attaches user object with id. Other controllers use same.

Module:
- imports: [DbModule] only? PermissionService is global. Do we need RbacModule import? RbacModule is @Global, so no. But to inject PermissionService, provider resolution should find global module. Nest will. Use no imports? But might need DbService from DbModule (import). We'll import DbModule. Also provide Clock. No AuditModule needed.

Need app.module import and add.

Now test file.

Need ensure tests access route correctly and insert necessary permissions. Permissions `project.view`, `project.create`, `project.edit`, `project.delete`. They go into permission table. `permission` table likely has code unique. Support test inserts permissions as needed. We'll insert project permissions before roles. We need BOSS role with '*' permission? How to seed '*'? Permission table may not allow code '*'. In spec role permission is `'*'` in permissions array effectively. But how to grant '*'? In `role` and `role_permission`, we can create a permission row with code '*'? The permission resolution `resolveEffectivePermissions` likely treats '*' specially regardless. Actually `DEFAULT_ROLE_PERMISSIONS` maybe boss has. But our custom test can set role permissions? We can create a permission code '*'? The `permission` table likely code unique, can insert code '*'. But `resolveEffectivePermissions` maybe recognizes '*' from role_permission? To be safe, insert `permission` with code '*' and grant to boss role. However `resolveEffectivePermissions` might treat a permission entry with code '*' as wildcard. The shared function likely does. We'll do that. Alternatively BOSS role might be seeded existing immutable from migrations? But test DB migrations include seeds? `runMigrations` just migrations, not seeds. So role/permission tables empty. Support test creates roles/permissions. We'll create boss role, grant permission code '*'.

But there may be unique constraint on permission.code. Fine.

Need insert role and grant. `seedRole` helper.

Need create org_unit and associate users. We can insert org_unit rows `INSERT INTO org_unit (type, name) VALUES ('group', 'G1') RETURNING id`. Need org_unit table requires name not null; parent_id nullable, leader_user_id nullable. Unique? not specified. Fine. Then update app_user.org_unit_id after creating users. But `insertUser` currently no org_unit. We can modify our own insertUser to accept optional orgUnitId? The test file can define helper. We can insert user without org_unit, then later update. But `app_user.org_unit_id` is bigint FK, nullable. Good.

Need create users with roles and org unit. We'll create org units first:
- group G1, group G2. Team? manager scope team; team scope requires recursive org unit. Manager global manage (project.edit) sees all, no need. But if we want team scope maybe not tested aside from manager global. Boss all.
- For team recursion, no need.

Need set `primary_role_id` to roleId in insertUser. Also user_role. Good.
Need period row. Task table references period(id). We'll insert one period with month maybe '2025-01'. Project tasks have period_id. Use that.

Projects:
P1 code `PRJ-001`, name `研发工作台`, pm_id eA, created_by eA, status 'active'.
P2 code `PRJ-002`, name `网关项目`, pm_id other user (not in G1, no members), created_by other, status for keyword/status filtering maybe P2 paused at test 16? But test 9/10 just see P1 P2. Test 16 status filter active only returns P1 (P2 paused). So set P2 status 'paused' in beforeAll. But tests 14/15 keyword don't require specific status. Fine.
P3 pm eA, deleted_at not null.
P4 pm eA? For progress 算例2 use P4. Need P4 visible by eA? test 13 as eA? likely eA logs in. So P4 pm eA or member eA. Use pm eA, no members. Insert tasks there.

P2 pm must be "其他用户（不属于组长组）". Create `otherUser` with role maybe engineer self but not in group? Could use eC? Managed: eC observer P1 and not in group. But P2 pm should be "其他用户" not eC maybe distinct. Let's create `otherPmId` with engineer role self, org_unit G2. Fine.

P1 members:
- eB (member)
- eC (observer)
No group relation: eA, eB in G1; eC in G2. 
Group_leader in G1, scope group. So group_leader sees P1 because pm eA in G1 and member eB in G1. Good.
Manager sees all due project.edit.
BOSS sees all.

eD in G2, not member. Should not see P1.

Need create eD role and user.

Need insert tasks.

Tasks need many fields: task_no unique, title, owner_id, project_id nullable now (but FK exists), category check values A B C D W4, work_type_code text, work_type_snapshot jsonb, fixed_points numeric, priority check, status, start_date, due_date, plan_days numeric 0.5 granular? check plan_days >=0 and plan_days = round(plan_days*2)/2, progress integer 0-100, dod_snapshot jsonb, is_cross_month boolean default false? task表 has default? migration says task has some defaults? We need provide not null fields:
- task_no, title, owner_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, created_by, period_id.
- project_id, is_cross_month? has default false, source_type/source_id nullable, period_id not null. We can rely defaults for created_at updated_at. But `dod_snapshot jsonb not null` no default; provide '[]'. `work_type_snapshot jsonb not null` provide '{}'.
- `plan_days` numeric; use 1.0 or 0.5.
- `fixed_points` numeric; use numbers.
- `progress` integer.
- `start_date`/`due_date` date strings '2025-01-01'.
- `created_by` same owner.

Category values for fixed points: Use 'A'.

Test progress:
P1 tasks:
- task 1: 20 fixed_points, status 'accepted'. progress can be 0 (ignored for accepted? effective 100). owner eA.
- task 2: 10 fixed_points, status 'active', progress 50.
- task 3: 5 fixed_points, status 'cancelled', progress 0.
P4 tasks for 算例2:
- task 1: 20 accepted
- task 2: 10 active progress 50
- task 3: 5 cancelled
- task 4: 5 rejected, progress 0.
Then P4 progress 71.

Need task_no unique values.

Test cases:
Use helper `loginCookie(userId, username)` as in support. But we have fastify available only after app created in beforeAll.

We need `inject` method. Use GET only mostly.

Let's design test file.

At top imports.
`let db: TestDatabase; let app: TestApp; let fastify: FastifyInstance;`
IDs variables:
```
let bossId, managerId, groupLeaderId, eAId, eBId, eCId, eDId, otherPmId;
let bossRoleId, managerRoleId, groupRoleId, engineerRoleId, salesRoleId;
let group1Id, group2Id;
let p1Id, p2Id, p3Id, p4Id;
let periodId;
```
Constants.

BeforeAll:
- create db/app
- seed permissions: insert `'*', 'project.view','project.create','project.edit','project.delete'`? `'*'` maybe conflict with existing? not. Insert all.
- seed roles:
  - boss role data_scope all, grant '*'
  - manager role data_scope team, grant project.view, project.create, project.edit, project.delete
  - group leader role data_scope group, grant project.view
  - engineer role data_scope self, grant project.view
  - sales role data_scope related, no project perms
- create users with roles and org units.
- update app_user set org_unit_id.
- insert period.

Need when creating role and user. insertUser should insert app_user and user_role. Let's write helper.

But app_user has `primary_role_id` FK referencing role. Need insert role before user. Good.
Need org_unit before user? user can be created with org_unit null, then update. Or we can insert with org_unit by adding column in insertUser. Better update after.

Insert org units:
```
const g1 = await db.pool.query<IdRow>(`INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`);
const g2 = ...
```
Need return id maybe Int? id bigint type parser returns number.

Create users:
```
bossId = await insertUser('boss_user', bossRoleId, group1Id? no, maybe group1?)
```
Boss data scope all, no org needed.
Manager maybe org_unit group1? for team recursion but not used. no matter.
Group leader must org_unit group1.
eA, eB org_unit group1.
eC, eD, otherPm org_unit group2.
Sales org_unit null.

We'll update:
```
await db.pool.query(`UPDATE app_user SET org_unit_id=$1 WHERE id=$2`, [group1Id, groupLeaderId])
```
etc. `$1` bigint vs org_unit_id bigint consistent.

Need period. `INSERT INTO period (month, status) VALUES ('2025-01','active') RETURNING id`. Need check period table maybe has month unique? not issue maybe. Use one period.
Projects:
P1:
```
INSERT INTO project (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
VALUES ('PRJ-001','研发工作台','研发工作台项目','M','P2','active',$eAId,$eAId,'[]'::jsonb)
RETURNING id
```
pm_id and created_by bigint, parameters consistent. 
P2 status paused, name '网关项目', code 'PRJ-002', pm otherPmId.
P3 deleted_at = now() maybe `CURRENT_TIMESTAMP`.
P4 code 'PRJ-004' name '进度算例2' active.
Project member inserts:
- P1 eB member
- P1 eC observer
No P2 members.

Tasks insert:
Need helper `insertTask(projectId, ownerId, fixedPoints, status, progress)`. Need unique task_no. Use increment. Fields:
```
INSERT INTO task
 (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, created_by, period_id)
VALUES ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
```
Need `work_type_code` text not null but no FK? The task table says `work_type_code text not null` no FK? likely. 'WT' fine. But there may be work_type table? no FK.
`fixed_points` numeric -> number.
`plan_days` numeric 1.0 maybe okay (check plan_days = round(plan_days*2)/2 -> 1.0 okay).
`period_id` bigint param.
Returning id.
Need `status` in check. Use string values.
Use `$1` for task_no, etc. Params all consistent types.

In beforeAll after insert tasks, done.

Tests:
Define helper `getJson(res)` or use res.json.

Need cookie helper.
Need inject method with GET and optional query. We can define:
```
async function injectAs(userId, username, url) {
  return fastify.inject({ method:'GET', url, headers: { cookie: cookie(userId, username) } });
}
```
No write.

Test 1 sales access list 403: 
```
const res = await injectAs(salesId, SALES, '/api/projects');
expect(res.statusCode).toBe(403);
expect(res.json<{code:string}>().code).toBe('PERM_FORBIDDEN');
```
Test 2 details 403 with `/api/projects/${p1Id}`.

Test 3 eD list excludes P1: eD sees maybe P4? P4 pm eA? eA not in G2, eD in G2 not member, so eD self scope no projects (P2 pm otherPm in G2 but eD not pm/member? P2 pm otherPm, no members. eD self sees none). So list items should not include p1Id. Ensure no project perhaps. `const body = res.json<{items: Array<{id:number}>}>(); expect(body.items.some(i => i.id === p1Id)).toBe(false)`.
Test 4 eD details P1 404.

Test 5 eA PM detail can_manage true show_points true.
Test 6 eB member detail can_manage false show_points true.
Test 7 eC observer detail show_points false. Note eC observer P1, but eC is in G2, not group scope, self sees as member (observer). So visible. can_manage false. show_points false.
Test 8 group leader list contains P1 and detail can_manage false show_points false. leader group G1: P1 pm eA in G1, member eB in G1. Should visible. But leader may also see? P2? P2 pm otherPm in G2 not in group, no members, so not visible. List has P1 only (plus maybe none). Check list includes p1Id and detail fields false.
Test 9 manager sees all: list contains p1Id and p2Id. Manager global edit, can_manage true. But list maybe includes P1,P2,P4? P4 active, also visible. Check at least p1 p2.
Test 10 boss sees all: list contains p1Id p2Id.
Test 11 soft deleted P3 404: eA details `/api/projects/${p3Id}` -> 404.
Test 12 progress example 1: eA details P1 progress 83 task_total 2 task_accepted 1.
Test 13 progress example 2: eA details P4 progress 71 task_total 3 task_accepted 1. Note P4 has 4 tasks but cancelled excluded; task_total 3 (accepted active rejected). Good.
Test 14 keyword code: `GET /api/projects?keyword=PRJ-001` as manager (seeing all) should only return P1. Use manager. `items.length ===1`, id p1. 
Test 15 keyword name: `GET /api/projects?keyword=研发` as manager, only P1 name contains 研发. P2 网关项目; P4 maybe name progress? Set P4 name '算例二' maybe not containing 研发. Ensure P1 only. 
Test 16 status filter: manager `GET /api/projects?status=active` should only active project(s). P1 active, P4 active, P3 soft deleted excluded. It would return P1 and P4. Test spec says only P1? The test says P1 active P2 paused, status=active 只返回 P1. But we have P4 active too! This is a conflict: P4 created for progress example, active status. Test 16 as written in spec #16 says P1 active、P2 paused, status=active只返回P1. But with P4 active, status active would include P4. Need set P4 status? If set P4 paused also, then status active only P1 (P3 deleted). But P4 tasks still progress computed regardless status? project status doesn't affect task progress. We can set P4 status 'paused' to avoid appearing in active list. But does P4 still visible? yes. Test 13 uses details P4 by id. Fine. So set P4 status 'paused'. Then status active only P1 (P2 paused, P3 deleted, P4 paused). Good.

But test 9 manager sees all includes P4 too; fine. Test 10 boss too. 

Test 17 invalid status 400: manager `GET /api/projects?status=invalid` -> 400 VALIDATION_FAILED.
Test 18 invalid id 400: manager `GET /api/projects/abc` -> 400 VALIDATION_FAILED.

Potential issue: Authorization guard. Global AuthGuard uses AuthService/PermissionService. It requires JWT cookie `rdw_session`. We sign token with fastify.jwt.sign as in support. The AuthGuard likely verifies token. It also loads user and permissions. Good.

Potential issue: The test app's global AuthGuard may require `X-Requested-With` for all non-GET? We only GET.

Potential issue: AuthGuard might check `@RequirePerm('project.view')` and call permissionService.getCurrentUserContext. Good.

Potential issue: route order: static routes before parameter routes. projects has only GET, no static vs param conflict. fine.

Need openapi projects.yaml.

Let's write YAML. Use refs to components. Could define root path:
```
/projects:
  get:
    operationId: listProjects
    tags: [projects]
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 项目状态精确筛选
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    &project_summary
                    type: object
                    required: [id, code, name, description, difficulty, priority, status, pm_id, pm_name, member_count, task_total, task_accepted, progress, plan_start, plan_end, can_manage, show_points]
                    properties:
                      id: type integer format int64
                      code: string
                      name: string
                      description: string
                      difficulty: enum [S,M,L,XL]
                      priority: enum [P0,P1,P2,P3]
                      status: enum [active,paused,completed,cancelled]
                      pm_id: integer int64
                      pm_name: string
                      member_count: integer
                      task_total: integer
                      task_accepted: integer
                      progress: integer
                      plan_start: type: [string, 'null'] format: date? maybe nullable
                      plan_end: type: [string, 'null'] format: date
                      can_manage: boolean
                      show_points: boolean
      '400': ref
      '401': ref
      '403': ref
```
Need plan_start/plan_end nullable: `type: [string, 'null']` with format date? YAML can. 
For datetime fields detail: created_at format date-time, paused_at datetime nullable. Also deliverables array.

`/projects/{id}`:
parameters id path required schema integer int64 minimum 1.
get:
 responses 200 schema detail object. We can reuse summary via anchor but detail adds fields. YAML anchors can't easily merge with extension? Could define detail separately referencing same properties? Simpler write detail full.

Detail required include id, code, name, description, difficulty, priority, status, pm_id, pm_name, member_count, task_total, task_accepted, progress, plan_start, plan_end, can_manage, deliverables, paused_at, created_at, show_points, members.
Properties:
- deliverables: array of objects {text string, done boolean} required text done.
- paused_at: type [string,null] format date-time
- created_at: string date-time
- members: array of object required user_id, display_name, member_role, is_pm, open_task_count; user_id integer, display_name string, member_role enum [member, observer], is_pm boolean, open_task_count integer.

Error 400,401,403,404.

Need ensure YAML refs use components paths existing. `#/components/responses/BadRequest` etc likely exist in openapi.base.yaml. We'll trust.

Potential issue: OpenAPI lint may require operationId unique etc. Fine.

Now code.

Need not import subpath from shared; only from '@rdw/shared'. We need `ERROR_MESSAGES_ZH`, `ErrorCode`. packages/shared/src/index.ts exports * from errors. AppError imports from '@rdw/shared'. We'll in app-error maybe not needed but if service throws AppError we need import AppError only from common. No shared import needed in our code? project-access doesn't need shared. Service uses AppError from '../../common/errors/app-error'; error code string? AppError constructor type ErrorCode from shared; we pass 'NOT_FOUND' etc typed as ErrorCode. TypeScript will infer string literal as ErrorCode? Since ErrorCode union likely includes those. Good.

Need repository imports `Queryable` from '../../db/types'. Not import pg directly.

Need project-access pure function with types. Ensure no Nest import.

Let's draft files.

### project-access.ts
```ts
export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const SCOPE_RANK: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

export function hasPermission(permissions: readonly string[], code: string): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

export function maxDataScope(scopes: readonly string[]): DataScope {
  let result: DataScope = 'self';
  for (const scope of scopes) {
    if (isDataScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[result]) {
      result = scope;
    }
  }
  return result;
}

function isDataScope(value: string): value is DataScope {
  return value === 'self' || value === 'group' || value === 'team' || value === 'related' || value === 'all';
}

export function resolveProjectAccess(input: ProjectAccessInput): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } = input;
  if (deleted) return { visible: false, can_manage: false, show_points: false };

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);
  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }
  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }
  return { visible: false, can_manage: false, show_points: false };
}
```
Note `DataScope` export maybe. `maxDataScope` default if scopes empty returns self. Good.

### projects.dto.ts
```ts
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});
export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();
export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;
```
Need maybe `keyword` empty but no issue.

### projects.repository.ts
We'll define interfaces and class.

Types:
```ts
export interface ProjectSummaryRow {
  id: number; code: string; name: string; description: string; difficulty: string; priority: string; status: string;
  pm_id: number; pm_name: string; member_count: number; task_total: number; task_accepted: number; progress: number;
  plan_start: string | null; plan_end: string | null; can_manage: boolean; show_points: boolean;
}
export interface ProjectDetailBaseRow extends ProjectSummaryRow {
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
```
Note `member_role` in ProjectDetailBaseRow can be null; in MemberRow always 'member'|'observer' because coalesce.

SQL constants:
- `DIRECT_GROUP_USER_IDS_SQL` and `TEAM_USER_IDS_SQL` exactly.
- `GROUP_SCOPE_PROJECT_IDS_SQL` and `TEAM_SCOPE_PROJECT_IDS_SQL` composed.

Let's write constants carefully.

`DIRECT_GROUP_USER_IDS_SQL`:
```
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
```
`TEAM_USER_IDS_SQL` exactly from spec.

For group project ids:
```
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
```
Similar team with recursive.

`PROJECT_SUMMARY_SELECT_SQL` maybe not necessary. We'll construct in method.

Repository methods:

`listInScopeProjectIds(q, userId, scope): Promise<number[]>`:
```
const sql = scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
const result = await q.query<{ id: number }>(sql, [userId]);
return result.rows.map(r=>r.id);
```

`isProjectInScope(q, userId, projectId, scope): Promise<boolean>`:
```
const sql = scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
const result = await q.query<{ in_scope: boolean }>(sql, [userId, projectId]);
return result.rows[0]?.in_scope ?? false;
```
We can avoid separate SQL by using listInScopeProjectIds and includes? service can call that and check. But listInScopeProjectIds returns array; for one project maybe okay. But high overhead maybe. Simpler in service for getAccess: `const inScope = maxScope group/team ? (await repository.listInScopeProjectIds(...)).includes(projectId) : false`. This could be heavy for large projects. Better separate SQL. We'll implement `isProjectInScope` with CTE and `WHERE p.id = $2`.

Let's create `GROUP_PROJECT_IN_SCOPE_SQL`:
```
WITH me AS (...), direct_units AS (...), scope_users AS (...)
SELECT EXISTS (
  SELECT 1
    FROM project p
   WHERE p.id = $2
     AND p.deleted_at IS NULL
     AND (p.pm_id IN (SELECT id FROM scope_users)
          OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id IN (SELECT id FROM scope_users)))
) AS in_scope
```
Same for team.

`list(q, input)`:
Types:
```
interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}
```
We need build SQL with params. Let's choose all params using `$n`. We'll build dynamic query. We need careful parameter indexing. We'll make array `params: unknown[]` and `conditions: string[] = ['p.deleted_at IS NULL']`.
`canManageSql` has $globalManage bool and $userId. We need userId param.
We'll start params: [userId, globalManage]? But userId only used if globalManage? always used for pm_id match and show_points.

Better:
- always add userId as `$1`.
- always add globalManage as `$2`.
Then dynamic additional placeholders start at 3.
Visibility condition when !canSeeAll:
  - `(p.pm_id = $1 OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $1)`
  - if scope group/team (inScopeIds provided): add `OR p.id = ANY($3::bigint[])`; params.push(inScopeIds)
  - close `)`
Then status `$4` etc.
But if canSeeAll false and scope group/team inScopeIds empty, `p.id = ANY(ARRAY[]::bigint[])` false. Fine.

Dynamic query builder:
```
const params: unknown[] = [userId, globalManage];
const conditions: string[] = ['p.deleted_at IS NULL'];
if (!canSeeAll) {
  conditions.push(`(
    p.pm_id = $1
    OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $1)
    ${inScopeIds.length > 0 ? `OR p.id = ANY($${params.push(inScopeIds)}::bigint[])` : ''}
  )`);
}
if (status) {
  params.push(status);
  conditions.push(`p.status = $${params.length}`);
}
if (keyword) {
  const escaped = escapeLike(keyword);
  const pattern = `%${escaped}%`;
  params.push(pattern);
  conditions.push(`(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`);
}
```
But using `p.id = ANY(${params.push(inScopeIds)}::bigint[])` works: params.push returns new length. But if inScopeIds empty, we may skip this OR. Fine.

Note `ESCAPE '\'` in TS string. SQL string: `(p.name ILIKE $n ESCAPE '\\' OR ...)`. In SQL, standard_conforming_strings on, backslash is literal. To escape backslash in pattern we need `ESCAPE '\'` (single backslash). In TS template, `'\\'` yields backslash string in SQL? Actually `\\` in TS string literal -> one backslash. We'll use `ESCAPE '\\'` which in SQL is one character backslash. Good.

`escapeLike` function:
```
function escapeLike(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}
```
Order: backslash first. In TS regex `\\` is one backslash. Replacement `\\\\` yields two backslashes. Then `%` -> `\%`, `_` -> `\_`.

But SQL pattern string we build after escaping, then wrap `%...%`. If original has backslash, escaped to double backslash. Good.

Select SQL:
```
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
  (SELECT count(DISTINCT x.user_id)
     FROM (
       SELECT p.pm_id AS user_id
       UNION
       SELECT pm.user_id FROM project_member pm WHERE pm.project_id = p.id
     ) x)::int AS member_count,
  COALESCE(t.task_total, 0)::int AS task_total,
  COALESCE(t.task_accepted, 0)::int AS task_accepted,
  COALESCE(t.progress, 0)::int AS progress,
  t.plan_start,
  t.plan_end,
  ($2 OR p.pm_id = $1) AS can_manage,
  ($2 OR p.pm_id = $1 OR EXISTS (
    SELECT 1 FROM project_member cm
     WHERE cm.project_id = p.id
       AND cm.user_id = $1
       AND cm.member_role = 'member'
  )) AS show_points
FROM project p
JOIN app_user u ON u.id = p.pm_id
LEFT JOIN LATERAL (
  SELECT
    count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
    count(*) FILTER (WHERE t.status IN ('accepted','closed'))::int AS task_accepted,
    CASE
      WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
      ELSE ROUND(
        SUM(
          CASE
            WHEN t.status IN ('accepted','closed') THEN 100
            WHEN t.status = 'rejected' THEN 0
            ELSE t.progress
          END::numeric * t.fixed_points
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
```
Need casting `t.progress::numeric` because progress integer but `CASE` returns integer for one branch and `100`/`0` for others. If we write `CASE ... THEN 100 ... ELSE t.progress END::numeric * t.fixed_points`. We need cast entire CASE to numeric: `(CASE ... END)::numeric * t.fixed_points`. Should be okay. Let's write:
```
SUM(
  (CASE
    WHEN t.status IN ('accepted','closed') THEN 100
    WHEN t.status = 'rejected' THEN 0
    ELSE t.progress
  END)::numeric * t.fixed_points
) FILTER (WHERE t.status <> 'cancelled')
```
Good.

But careful: `$2 OR p.pm_id = $1` where `$2` is boolean parameter. PostgreSQL accepts boolean with OR. Type inference? `$2` is boolean, `p.pm_id = $1` boolean, OR fine. `$1` used as bigint in `p.pm_id = $1` and `pm.user_id = $1` and `cm.user_id = $1`, all bigint. In visibility subquery we also use `$1` bigint. That's same param reused in same type bigint, okay. `$2` used only boolean. Good.

For `show_points` exists subquery uses `$1` bigint. okay.

`findDetailBase(q, projectId, userId)`:
SQL:
```
SELECT
  p.id, p.code, p.name, p.description, p.difficulty, p.priority, p.status,
  p.pm_id, u.display_name AS pm_name,
  p.deliverables,
  p.paused_at, p.created_at, p.deleted_at,
  (member_count subquery)...
  task metrics...
  pm.member_role
FROM project p
JOIN app_user u ON u.id = p.pm_id
LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
LEFT JOIN LATERAL (...) t ON true
WHERE p.id = $1
```
Params: [projectId, userId].
Need member_role column name: left join `pm.member_role`. If no row, null.

`deliverables` jsonb type parser? pg returns JSON object/array by default? node-postgres returns parsed object for json/jsonb. We'll type as `Array<{ text: string; done: boolean }>`. okay.
`paused_at` timestamptz -> Date|null. `created_at` Date.
`deleted_at` Date|null.

`listMembers(q, projectId)`:
SQL as above.
Params [projectId].
`member_count` maybe not needed in detail base? Detail response also has member_count. We computed.

`findAccessBase(q, projectId, userId)` for getAccess:
```
SELECT p.pm_id, p.deleted_at, pm.member_role
FROM project p
LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
WHERE p.id = $1
```
But if project not exists returns no rows. Good.

`listInScopeProjectIds`, `isProjectInScope` methods.

Need `project-access.ts` maybe import into service.

### projects.service.ts
```ts
import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { PermissionService } from '../rbac/permission.service';
import { hasPermission, maxDataScope, resolveProjectAccess, type ProjectAccessResult } from './project-access';
import type { ProjectListQuery } from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor { id: number; }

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
      inScopeIds = await this.repository.listInScopeProjectIds(this.db, actor.id, maxScope);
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
      inScope = await this.repository.isProjectInScope(this.db, actor.id, id, maxScope);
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

    const { deleted_at: _deletedAt, member_role: _memberRole, ...summary } = base;
    // Actually base includes member_count etc. We need output fields order maybe not important. Remove deleted_at, member_role.
    return {
      ...summary,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  async getAccess(userId: number, projectId: number): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);
    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }
    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(this.db, userId, projectId, maxScope);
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
Need base type `ProjectDetailBaseRow` includes member_role, deleted_at. When spreading summary, we need avoid these but also paused_at etc. We can destructure explicitly:
```
const { deleted_at, member_role, ...rest } = base;
return { ...rest, can_manage: ..., show_points: ..., members };
```
`rest` includes paused_at, created_at. Good.

But base also includes `can_manage` and `show_points`? Our `ProjectDetailBaseRow extends ProjectSummaryRow` which includes can_manage/show_points computed in list only? In detail base, we should not include can_manage/show_points; those computed by service. So define `ProjectDetailBaseRow` not extending ProjectSummaryRow but similar without can_manage/show_points, or define separately. We can define `ProjectDetailBaseRow` with fields from summary except can_manage/show_points. We'll not extend summary.

Let `ProjectSummaryRow` include can_manage/show_points. `ProjectDetailBaseRow` interface with all fields including `member_role` and no can_manage/show_points. Or could include them as null? Better separate:
```
export interface ProjectSummaryRow {
  id; code; name; description; difficulty; priority; status; pm_id; pm_name; member_count; task_total; task_accepted; progress; plan_start; plan_end; can_manage; show_points;
}
export interface ProjectDetailBaseRow {
  id; code; name; description; difficulty; priority; status; pm_id; pm_name; member_count; task_total; task_accepted; progress; plan_start; plan_end; deliverables; paused_at; created_at; deleted_at; member_role;
}
```
Good.

### projects.controller.ts
```ts
import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ProjectIdParamSchema, ProjectListQuerySchema, type ProjectListQuery } from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema)) query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }
}
```
Need request.user type { id: number }. Actor interface is { id }. fine.

### projects.module.ts
```ts
import { Module } from '@nestjs/common';
import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
```
Do we need export? no.

### app.module.ts modify
Add import `import { ProjectsModule } from './modules/projects/projects.module';` and add `ProjectsModule,` in imports array.

Need ensure no other changes.

Now write full file contents.

Let's think about TypeScript strictness. In repository, `Queryable` from '../../db/types'. We need `q.query<RowType>` works.

Potential issue: `z.coerce.number()` for param. If route `/projects/abc`, Fastify/Nest param is string, Zod coerces to number? `z.coerce.number()` on string 'abc' throws ZodError, caught by HttpExceptionFilter 400. Good.

Potential issue: `ProjectListQuerySchema` with `z.enum([...]).optional()`. If query param absent undefined. Good.

Potential issue: `keyword` max 100. If omitted undefined. Query object typed maybe `keyword?: string`. Fine.

Potential issue: list service `query` object guaranteed by pipe. Type `ProjectListQuery`.

Potential issue: `AppError` error message passed '项目不存在'. Good.

Potential issue: `permissions.includes('*')` in controller guard? AuthGuard handles.

Potential issue: `PermissionService` injection in projects module. Since RbacModule is @Global and exports PermissionService, should work.

Potential issue: `DbModule` is not global but imported. Good.

Potential issue: `Clock` provider in module, but not used in service? Task says business time only Clock, but read-only service doesn't use time. Still module provides Clock? spec module 2.1 says register Clock. Good.

Potential issue: In `projects.repository.ts`, SQL constants `DIRECT_GROUP_USER_IDS_SQL` and `TEAM_USER_IDS_SQL` must be "原文照抄". We'll include exact strings.

Potential issue: In repository `list`, the canSeeAll and inScopeIds. If `canSeeAll` true, we skip visibility condition. But our SQL still includes `p.deleted_at IS NULL` always. Good.

Potential issue: `listInScopeProjectIds` includes deleted_at IS NULL. Good.

Potential issue: `isProjectInScope` includes `p.deleted_at IS NULL` so soft deleted false; but service already handles deleted via resolve input. In `getAccess`, row deleted true returns false regardless inScope. Fine.

Potential issue: `findDetailBase` doesn't exclude soft deleted. Service resolves after. Good.

Potential issue: detail member list should include PM even if project soft deleted? service only fetches members after visible; for deleted invisible throws. Fine.

Potential issue: In list, if user has permission project.view but maxScope 'related' and no global manage, canSeeAll false, inScopeIds empty, condition only pm_id or member. Good.

Potential issue: `member_count` counts distinct pm and members. Good.

Potential issue: Test progress. Our SQL `plan_start` for P1 tasks: all status not cancelled -> contains accepted task and active task. min start_date maybe all same '2025-01-01', max due_date '2025-01-10'. Not relevant. Progress:
P1 tasks: fixed_points 20 status accepted, 10 status active progress 50, 5 cancelled.
Task total filter status<>'cancelled' count accepted + active = 2, accepted count 1. progress calculation:
sum((CASE accepted 100)::numeric * 20 + (active) progress 50::numeric * 10) = 2000+500=2500. sum fixed 30. ROUND(2500/30)=83.333 -> PG ROUND numeric to integer? Actually `ROUND(numeric)` returns numeric with scale 0, e.g., 83. `::int` casts numeric to integer, rounds? Cast numeric to int rounds to nearest? PostgreSQL cast numeric to int rounds. According docs numeric to int rounds to nearest integer. 83.333 -> 83. Good.
P4 tasks: 20 accepted, 10 active 50, 5 cancelled, 5 rejected. Task total status<>cancelled count 3. Sum effective: 2000+500+0=2500. Sum fixed 35. ROUND(71.428)=71. Good.

Potential issue: `round` with integer division? We use numeric. good.

Potential issue: Task `fixed_points` numeric(8,2). `20` passed as number, pg param numeric inferred numeric? okay.

Potential issue: In test insert user, app_user table has many columns not null: password_hash, status, token_version etc. Support helper works. We'll use same. But our insertUser same as support. Need `primary_role_id` maybe not null? It is nullable. We set.

Potential issue: `role` table columns: code, name, description, data_scope, is_default, is_immutable, is_active. Support inserts with `is_default true, is_immutable false, is_active true`. Good.

Potential issue: `permission` table likely has columns `id, code`. Could code be unique. INSERT works.

Potential issue: Insert `permission` code '*' might conflict with permission table checks? Code is text. fine.

Potential issue: `role_permission` join. grant function uses `SELECT $1, id FROM permission WHERE code = $2`. Good.

Potential issue: Need `project.view` permission for all except sales. We grant boss '*' but also maybe need project.view? Wildcard should cover. In `hasPermission`, permissions includes '*'. AuthGuard checks `@RequirePerm('project.view')` maybe uses `permissions.includes('project.view') || permissions.includes('*')`. We rely. Good.
But `PermissionService.getCurrentUserContext` resolves effective permissions and might not include '*' from permission record? `resolveEffectivePermissions` from shared likely treats '*' as special. If we insert permission row code '*', it should include in role permissions and resolver handles. Should be fine.

Potential issue: For manager role, we grant project.create/edit/delete/view. Good.

Potential issue: `group_leader` role has only project.view. Good.

Potential issue: Need `sales` role no project.view. Good.

Potential issue: eD user project.view self. good.

Potential issue: eA/eB/eC engineer role all have project.view self.

Potential issue: otherPm also engineer role self maybe.

Potential issue: group leader org unit G1. eA/eB org unit G1. G1 type group. The DIRECT_GROUP_USER_IDS_SQL for group leader:
me org_unit G1. direct_units = G1 plus children whose parent_id=G1. scope_users = users in G1 or child units. eA/eB in G1. Good. eC/eD in G2 not included. So P1 visible to leader via pm eA/member eB. Good.

Potential issue: manager global manage project.edit sees all, even data scope team. Good.

Potential issue: boss all. good.

Potential issue: eD self and in G2; not member P1; pm eA not same. Not visible. good.

Potential issue: P2 pm otherPm in G2, no members. For manager/boss visible. For group leader, otherPm not in G1, no members in G1 -> not visible. For eA? P2 pm otherPm, eA not member -> not. So test 9 manager list includes P2. Good.

Potential issue: P4 pm eA active? We set status paused to avoid status active list. But eA is PM so visible. test 13 eA details P4. Good. P4 for eD? eD self, P4 pm eA not member, not visible. fine. Manager/boss see P4 too.

Test 16 status active with manager: Manager sees all active projects: P1 active only (P4 paused, P2 paused, P3 deleted). Good.

Now ensure test inserts P4 with pm eA and status paused. Then P1 progress tasks. P4 tasks also.

Need handle unique task_no across all tasks. Set helper with counter.

Let's write test helper `insertTask` returns id. It needs `taskNo` generated. Use a `taskSeq` variable.

Potential issue: `period_id` we get from inserted period. Need period row. The support test inserted period with month MONTH but not return id. We'll return id.

Need `project` table `created_at`, `updated_at` defaults. `deleted_at` for P3 use `CURRENT_TIMESTAMP`. Since type timestamptz. good.

Need `app_user.org_unit_id` update after user creation. But `insertUser` may insert `primary_role_id` but not `org_unit_id`. okay.

Maybe `app_user` has `org_unit_id` FK to org_unit; if we insert org_unit before user, update okay.

Now finalize file contents.

Let's write repository file with interfaces and constants carefully.

Need avoid `any` etc. Import type PG Query? Not needed.

Repository:
```
import type { Queryable } from '../../db/types';

const DIRECT_GROUP_USER_IDS_SQL = `...`;
const TEAM_USER_IDS_SQL = `...`;
...
export class ProjectsRepository {
  async listInScopeProjectIds(q: Queryable, userId: number, scope: 'group' | 'team'): Promise<number[]> { ... }
  async isProjectInScope(q: Queryable, userId: number, projectId: number, scope: 'group' | 'team'): Promise<boolean> { ... }
  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> { ... }
  async findDetailBase(q: Queryable, projectId: number, userId: number): Promise<ProjectDetailBaseRow | null> { ... }
  async listMembers(q: Queryable, projectId: number): Promise<ProjectMemberRow[]> { ... }
  async findAccessBase(q: Queryable, projectId: number, userId: number): Promise<ProjectAccessRow | null> { ... }
}
```
Need export interfaces.

`params.push(inScopeIds)` type unknown[] okay. But if inScopeIds empty we don't add. For `p.id = ANY($n::bigint[])`, cannot reuse param. Good.

One concern: `params.push(inScopeIds)` returns length and we use `$${params.push(inScopeIds)}` but that mutates. We'll write:
```
if (inScopeIds.length > 0) {
  params.push(inScopeIds);
  conditions.push(`... OR p.id = ANY($${params.length}::bigint[])`);
}
```
But need include the OR within parentheses. We can build `memberOrPmClause` string:
```
const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $1))`;
let visibilityClause = memberOrPmClause;
if (inScopeIds.length > 0) {
  params.push(inScopeIds);
  visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
}
conditions.push(visibilityClause);
```
But `memberOrPmClause` already has parentheses; wrapping again safe. Use.

However if inScopeIds empty, visibilityClause = `(p.pm_id = $1 OR EXISTS (...))`. Good.

Need ensure `$1` used both pm_id and user_id, both bigint. Fine.

Now select SQL:
```
(${globalManagePlaceholder} OR p.pm_id = $1) AS can_manage
```
where globalManage param is `$2`. Since we pushed [userId, globalManage]. Good.

`show_points` similar with `$2` and `$1`.

Detail SQL:
`member_role` column from project_member `pm.member_role` maybe type text; parser returns string but TS type `'member'|'observer'|null`.

`findAccessBase`: `member_role` field may be null; query row type.

`listMembers` open_task_count count returns bigint by pg count, parser bigint -> number. `::int` maybe make integer. We'll cast count to int: `count(*)::int AS open_task_count`.

Now test file length. We'll craft carefully.

Let's think about Vitest and test helpers. The test file imports `createTestDatabase` and `createTestApp`. Need `TestApp`, `TestDatabase` type. use `FastifyInstance` from fastify. We'll sign cookie.

Potential issue: `fastify.jwt.sign` may not be available if we get via `getHttpAdapter().getInstance()` but support uses it; good.

Potential issue: `afterAll` close app/drop db. Good.

Potential issue: We need `period` table maybe has columns `month,status` and maybe unique month. We'll insert one. Could there be existing period rows from migrations? None. Good.

Potential issue: `project` table has `description text not null default ''`, `deliverables jsonb not null default '[]'`, `updated_at` default. We'll provide all required.

Potential issue: `project_member` composite PK, insert fine.

Potential issue: `app_user.primary_role_id` and `user_role`. We use support helper. Good.

Test variables naming. Let's write:

```
const BOSS = 'proj_boss';
const MANAGER = 'proj_manager';
const GROUP_LEADER = 'proj_group_leader';
const EA = 'proj_ea';
const EB = 'proj_eb';
const EC = 'proj_ec';
const ED = 'proj_ed';
const SALES = 'proj_sales';
const OTHER_PM = 'proj_other_pm';
```

`cookie` function same.

`injectAs`:
```
async function get(userId: number, username: string, url: string) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: { cookie: cookie(userId, username) },
  });
}
```

`seedRole`, `grant`, `insertUser` same.

`insertTask`:
```
let taskSeq = 0;
async function insertTask(projectId: number, ownerId: number, fixedPoints: number, status: string, progress: number): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-${String(taskSeq).padStart(3, '0')}`;
  const res = await db.pool.query<IdRow>(`
    INSERT INTO task
      (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
       fixed_points, priority, status, start_date, due_date, plan_days, progress,
       dod_snapshot, created_by, period_id)
    VALUES
      ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
    RETURNING id
  `, [taskNo, `任务${taskNo}`, ownerId, projectId, fixedPoints, status, progress, periodId]);
  return res.rows[0]!.id;
}
```
Need `$3` ownerId bigint used for owner_id and created_by, both bigint. Good. `$8` periodId bigint. `projectId` bigint? Actually project.id bigint; we pass number. fine.
`fixedPoints` numeric; okay.
`work_type_snapshot` jsonb '{}'; `dod_snapshot` '[]'.

BeforeAll sequence:
- createTestDatabase/createTestApp
- get fastify
- insert permissions:
```
for (const code of ['*', 'project.view', 'project.create', 'project.edit', 'project.delete']) {
  await db.pool.query(`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`, [code]);
}
```
- create org units:
```
const g1 = await db.pool.query<IdRow>(`INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`);
group1Id = g1.rows[0]!.id; 
const g2...
```
- roles:
```
const bossRole = await seedRole('boss', 'all');
await grant(bossRole, '*');
...
```
But `seedRole` inserts role with code same as name. Boss code 'boss'; maybe role code unique not conflict. fine.
- users:
```
bossId = await insertUser(BOSS, bossRole);
...
```
- update org_unit for relevant:
```
await db.pool.query(`UPDATE app_user SET org_unit_id=$1 WHERE id=$2`, [group1Id, groupLeaderId]);
await db.pool.query(... group1, eAId)
...
```
Potential issue: boss/manager/sales no org.
- insert period:
```
const periodRes = await db.pool.query<IdRow>(`INSERT INTO period (month, status) VALUES ('2025-01','active') RETURNING id`);
periodId = periodRes.rows[0]!.id;
```
- insert projects:
Need created_by and pm_id. Use query.
```
async function insertProject(code,name,status,pmId,deleted=false): Promise<number>
```
But simple direct.

We need p1Id, p2Id, p3Id, p4Id.
```
const p1 = await db.pool.query<IdRow>(`INSERT INTO project (code,name,description,difficulty,priority,status,pm_id,created_by,deliverables) VALUES ('PRJ-001','研发工作台','项目','M','P2','active',$1,$1,'[]'::jsonb) RETURNING id`, [eAId]);
```
`$1` used twice both bigint, okay.
P2:
```
status 'paused', pm otherPmId, created_by otherPmId.
```
P3:
```
status 'active', pm eA, created_by eA, deleted_at CURRENT_TIMESTAMP
```
P4:
```
status 'paused', pm eA, created_by eA.
```
- members:
```
INSERT INTO project_member (project_id,user_id,member_role) VALUES ($1,$2,'member')`, [p1Id,eBId]
...
```
- tasks:
P1 tasks:
```
await insertTask(p1Id, eAId, 20, 'accepted', 0);
await insertTask(p1Id, eAId, 10, 'active', 50);
await insertTask(p1Id, eAId, 5, 'cancelled', 0);
```
P4 tasks:
```
await insertTask(p4Id, eAId, 20, 'accepted', 0);
await insertTask(p4Id, eAId, 10, 'active', 50);
await insertTask(p4Id, eAId, 5, 'cancelled', 0);
await insertTask(p4Id, eAId, 5, 'rejected', 0);
```
Need owner maybe eA. okay.

Now tests `describe('projects read', () => { ... })`.

Need body types helper:
```
interface IdItem { id: number }
interface ProjectListBody { items: Array<IdItem & { can_manage?: boolean; show_points?: boolean; }> }
interface ProjectDetailBody { id: number; can_manage: boolean; show_points: boolean; progress: number; task_total: number; task_accepted: number; }
```
We'll just cast via res.json<...>(). It's test.

Test 1/2.
Test 3: eD list maybe items array. Use `const body = res.json<{ items: Array<{ id: number }> }>(); expect(body.items.some(item => item.id === p1Id)).toBe(false);`
Test 4.
Test 5 detail eA P1.
Test 6 eB detail.
Test 7 eC detail.
Test 8 group leader list/detail.
Test 9 manager list contains p1 p2.
Test 10 boss list contains p1 p2.
Test 11 eA P3 404.
Test 12 eA P1 progress 83.
Test 13 eA P4 progress 71.
Test 14 keyword code manager, `/api/projects?keyword=${encodeURIComponent('PRJ-001')}`. The URL should encode? PRJ-001 okay.
Test 15 keyword name manager, `/api/projects?keyword=${encodeURIComponent('研发')}`.
Test 16 status active manager.
Test 17 invalid status manager.
Test 18 invalid id manager.

Need ensure query parameter encoded for Chinese. Use encodeURIComponent('研发') => `%E7%A0%94%E5%8F%91`. Fastify inject handles. Good.

Test 9 manager list body full; check ids includes p1Id/p2Id. 
```
const body = res.json<{ items: Array<{ id: number }> }>();
expect(body.items.map(i=>i.id)).toEqual(expect.arrayContaining([p1Id,p2Id]));
```

Test 10 same.

Now openapi. We'll write.

Potential issue: `docs/api/paths/projects.yaml` path should start with `/projects` not `/api/projects`. Good.

Now output format: need first JSON meta, then each file blocks. We'll ensure exact file content.

Let's construct full file contents now in final answer.

Need self-review in meta. Should mention D1-D6.

Before final, let's double-check potential TypeScript issues.

In repository `list` method build SQL with `conditions.join(' AND ')`. Conditions array maybe empty? but always deleted_at. Good.

`globalManage` param `$2` passed boolean. In PostgreSQL, `$2 OR ...` when `$2` parameter type is boolean, okay. But node-postgres might infer boolean. fine.

`inScopeIds` typed `number[]`; passed to `ANY($n::bigint[])`. Need pg knows array type. It likely infers from JS array? We specify `::bigint[]` so server parse as bigint array. Should be okay. But if inScopeIds empty, we skip adding param. Good.

`keyword` pattern uses `ILIKE $n ESCAPE '\\'`. In SQL string inside template, we need actual backslash in SQL. We write `ESCAPE '\\'` in TS template. That yields `ESCAPE '\'` in SQL? Wait TS string: `'\\'` is a string with one backslash. Template literal `ESCAPE '\\'` becomes `ESCAPE '\'` in resulting SQL, which is correct. Good.

But the pattern string escaping:
```
function escapeLike(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}
```
Test:
original `a\b%c_d`. replace backslash: `a\\b%c_d`? `'\\\\'` replacement string yields two backslashes. Then `%` -> `\%`, `_` -> `\_`. Pattern `a\\b\%c\_d`. SQL LIKE with ESCAPE '\' treats `\\` as literal backslash? Wait escaping backslash maybe tricky. The spec says: THS in TS 把输入中的 `\`、`%`、`_` 各前缀一个 `\`（先处理反斜杠）即为合格写法. So original backslash -> `\\` (two backslashes) in pattern. This is accepted. Our replace does that. Good.

Potential issue: If keyword empty string, we don't add condition because `if (keyword)` false for ''. Good.

`ProjectListQuerySchema` `keyword: z.string().max(100).optional()` allows empty string. Fine.

`ProjectIdParamSchema` `z.coerce.number().int().positive()` for route with 'abc', Zod throws. Good.

Potential issue: In controller, for list we pass `request.user` to service which expects Actor. request.user type `{ id: number }` okay. For `get` same.

Potential issue: In service, `context.scopes` type `string[]` from permission service. Good.

Potential issue: In `project-access.ts`, `maxDataScope` uses `isDataScope` and rank. If scopes contains invalid, ignore. Fine.

Potential issue: `resolveProjectAccess` memberRole null means not member. For PM case memberRole may also be 'observer'? But PM check before member, so PM returns management. Good.

Potential issue: Soft deleted check first. Good.

Potential issue: In repository detail SQL, we select `pm.member_role` from left join. If user is PM but also project_member with role? It could be observer. But service passes pmId and memberRole, resolve checks PM before member and returns can_manage true. For show_points true. That's fine. Detail members list uses project_member role for PM (maybe observer) but show_points remains true due PM. Spec show_points = can_manage or PM or member_role='member'. Since PM true. Good.

Potential issue: For detail `member_count` computed same. Fine.

Potential issue: In list summary, `show_points` SQL: For PM, `$2 OR p.pm_id=$1` true, so true. For member 'member', second part? We have `$2 OR p.pm_id = $1 OR EXISTS(...)`. Good. For observer, false unless global/PM. Good.

Potential issue: In list summary for user with globalManage false and canSeeAll true? We pass globalManage (=false?), canSeeAll maybe true due all scope. can_manage false, show_points false. For user with all scope but project.edit false sees all and show_points false. SQL visibility no filter because canSeeAll true. can_manage = ($2 OR p.pm_id=$1) = pm only. show_points pm/member. Good.

Potential issue: `canSeeAll` can be true due maxScope all. In repository `list`, we pass `canSeeAll` true, so no visibility condition. But can_manage uses globalManage false. Good.

Potential issue: `isProjectInScope` for maxScope all not called. Good.

Potential issue: `getAccess` if row missing returns false. Good.

Potential issue: `findAccessBase` may return null memberRole but if deleted true, resolve catches.

Now consider `AppError` import. In service we import from `'../../common/errors/app-error'`. That file imports `ERROR_MESSAGES_ZH` from `@rdw/shared` and uses. Not our concern. Our service uses `new AppError('NOT_FOUND', '项目不存在')`. Good.

Now test file type issues:
- `IdRow` interface used.
- Imports from test helpers: path './helpers/test-app', './helpers/test-db'. Since test file located `apps/api/test/projects-read.spec.ts`, relative works.
- We need `beforeAll` timeout maybe 120000. Use same.

`cookie(userId, username)` sign. 
- `fastify.jwt.sign` type may be any? Since fastify has jwt plugin. We used support same.

Potential issue: `get` URL with Chinese should use `encodeURIComponent`. Good.

Potential issue: `res.json<{ code: string }>().code` for error body. okay.

Potential issue: `status` query invalid. Zod pipe throws, HttpExceptionFilter map? global filter maybe catches ZodError? In support no 400 tests but there is global exception filter for Zod probably. Should be fine.

Now think about the global AuthGuard: It requires `@RequirePerm('project.view')` and checks effective permissions. Our controller has this. Good.

Need ensure no `@Public` etc.

Now write openapi YAML with correct formatting.

Potential issue: OpenAPI uses `type: [string, 'null']` for nullable fields. In YAML, list. We'll use:
```
plan_start:
  type: [string, 'null']
  format: date
```
But OpenAPI 3.1 supports type array. project uses 3.1. Good. Similarly paused_at nullable datetime. created_at non-null datetime.

For members `[member, observer]`.

Now final answer with JSON meta then file blocks. Need include exact file paths relative repo root. Paths:
- apps/api/src/modules/projects/project-access.ts
- apps/api/src/modules/projects/projects.dto.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.module.ts
- apps/api/src/app.module.ts
- docs/api/paths/projects.yaml
- apps/api/test/projects-read.spec.ts

We need output entire content, no omissions.

Let's produce files carefully.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/project-access.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.module.ts","apps/api/src/app.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-read.spec.ts"],"needs":[],"concerns":["projects 模块仅实现了只读列表与详情，未实现创建/修改/删除等后续接口；契约只覆盖 GET /projects 与 GET /projects/{id}。","测试中为了满足用例 16 的 status=active 只返回 P1，P4 被设置为 paused；P4 仍可作为进度算例 2 的详情访问，不影响断言。","权限解析依赖 PermissionService 注入，RbacModule 为 @Global，因此 projects.module 未显式导入 RbacModule。"],"self_review":"D1 已创建 6 个模块文件并在 app.module 注册；控制器级 @RequirePerm('project.view') 已加。D2 可见性过滤在 repository SQL 中完成，can_manage/show_points 在 SQL 与纯函数中按规格计算。D3 进度算例 83/71 通过 SQL 聚合实现，测试覆盖。D4 18 个用例已按要求实现，无 skip/only。D5 projects.yaml 仅包含两个 projects 路由。D6 未运行命令，但代码遵守参数化 SQL、无 any/@ts-ignore、未硬编码密钥、未修改只读文件。"}
```

<<<FILE path="apps/api/src/modules/projects/project-access.ts">>>
export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const SCOPE_RANK: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

function isDataScope(value: string): value is DataScope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

/** 判断是否拥有指定权限；'*' 视为拥有全部权限。 */
export function hasPermission(
  permissions: readonly string[],
  code: string,
): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

/** 取数据范围最大值：self < group < team < related < all。 */
export function maxDataScope(scopes: readonly string[]): DataScope {
  let result: DataScope = 'self';
  for (const scope of scopes) {
    if (isDataScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[result]) {
      result = scope;
    }
  }
  return result;
}

/**
 * 项目访问权限纯函数。判定顺序必须与规格 6.2 一致：
 * 软删 → 全局管理 → PM → 成员 → 数据范围。
 */
export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } =
    input;

  if (deleted) {
    return { visible: false, can_manage: false, show_points: false };
  }

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return { visible: false, can_manage: false, show_points: false };
}
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import type { Queryable } from '../../db/types';

/** 原文照抄自 tasks/crud/tasks-crud.repository.ts。 */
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

/** 原文照抄自 tasks/crud/tasks-crud.repository.ts。 */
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
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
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
    const { deleted_at: _deletedAt, member_role: _memberRole, ...summary } = base;

    return {
      ...summary,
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
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  type ProjectListQuery,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }
}
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
<<<END>>>

<<<FILE path="apps/api/src/app.module.ts">>>
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/guards/auth.guard';

import { AuthModule } from './modules/auth/auth.module';
import { AcceptanceModule } from './modules/acceptance/acceptance.module';
import { AppealsModule } from './modules/appeals/appeals.module';
import { BossModule } from './jobs/boss.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { CycleChangeModule } from './modules/cycle-change/cycle-change.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DbModule } from './db/db.module';
import { EvidenceModule } from './modules/evidence/evidence.module';
import { FilesModule } from './modules/files/files.module';
import { HealthModule } from './health/health.module';
import { InitModule } from './modules/init/init.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ParamsModule } from './modules/params/params.module';
import { PeriodModule } from './modules/period/period.module';
import { PlansModule } from './modules/plans/plans.module';
import { PointsModule } from './modules/points/points.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { RolesModule } from './modules/roles/roles.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { SupportModule } from './modules/support/core/support.module';
import { ContentCoreModule } from './modules/content/core/content-core.module';
import { ContentFlowModule } from './modules/content/flow/content-flow.module';
import { SuggestionsModule } from './modules/suggestions/suggestions.module';
import { ProvidersModule } from './modules/ai/providers/providers.module';
import { AiSettingsModule } from './modules/ai/settings/ai-settings.module';
import { AiRuntimeModule } from './modules/ai/runtime/ai-runtime.module';
import { TasksCrudModule } from './modules/tasks/crud/tasks-crud.module';
import { TasksFlowModule } from './modules/tasks/flow/tasks-flow.module';
import { UsersModule } from './modules/users/users.module';
import { WorkTypesModule } from './modules/work-types/work-types.module';

@Module({
  imports: [
    DbModule,
    EvidenceModule,
    FilesModule,
    HealthModule,
    AuthModule,
    AcceptanceModule,
    AppealsModule,
    BossModule,
    CalendarModule,
    CycleChangeModule,
    DashboardModule,
    InitModule,
    RbacModule,
    RolesModule,
    SettlementModule,
    SupportModule,
    ContentFlowModule,
    ContentCoreModule,
    SuggestionsModule,
    ProvidersModule,
    AiSettingsModule,
    AiRuntimeModule,
    TasksFlowModule,
    TasksCrudModule,
    UsersModule,
    ParamsModule,
    PeriodModule,
    PlansModule,
    PointsModule,
    ProfileModule,
    ProjectsModule,
    WorkTypesModule,
    NotificationsModule,
  ],
  // 全局默认拒绝：未标注 @Public 或 @RequirePerm 的路由一律 403
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
<<<END>>>

<<<FILE path="docs/api/paths/projects.yaml">>>
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
<<<END>>>

<<<FILE path="apps/api/test/projects-read.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let bossId!: number;
let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'proj_boss';
const MANAGER = 'proj_manager';
const GROUP_LEADER = 'proj_group_leader';
const EA = 'proj_ea';
const EB = 'proj_eb';
const EC = 'proj_ec';
const ED = 'proj_ed';
const SALES = 'proj_sales';
const OTHER_PM = 'proj_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function get(userId: number, username: string, url: string) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: {
      cookie: cookie(userId, username),
    },
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, ownerId, projectId, fixedPoints, status, progress, periodId],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  bossId = await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eCId = await insertUser(EC, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole);

  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    groupLeaderId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eAId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eBId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eCId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    otherPmId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-001', '研发工作台', '研发工作台项目', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-002', '网关项目', '网关项目', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, deleted_at)
     VALUES
       ('PRJ-003', '已删除项目', '已删除项目', 'M', 'P2', 'active', $1, $1, '[]'::jsonb, CURRENT_TIMESTAMP)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-004', '进度算例二', '进度算例二项目', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p4Id = p4Result.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'observer')`,
    [p1Id, eCId],
  );

  // P1 进度算例 1
  await insertTask(p1Id, eAId, 20, 'accepted', 0);
  await insertTask(p1Id, eAId, 10, 'active', 50);
  await insertTask(p1Id, eAId, 5, 'cancelled', 0);

  // P4 进度算例 2
  await insertTask(p4Id, eAId, 20, 'accepted', 0);
  await insertTask(p4Id, eAId, 10, 'active', 50);
  await insertTask(p4Id, eAId, 5, 'cancelled', 0);
  await insertTask(p4Id, eAId, 5, 'rejected', 0);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects read', () => {
  it('sales 访问项目列表返回 403', async () => {
    const res = await get(salesId, SALES, '/api/projects');
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales 访问项目详情返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员列表不含 P1', async () => {
    const res = await get(eDId, ED, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.some((item) => item.id === p1Id)).toBe(false);
  });

  it('eD 非成员访问 P1 详情返回 404', async () => {
    const res = await get(eDId, ED, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 为 PM 时 can_manage=true', async () => {
    const res = await get(eAId, EA, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(true);
    expect(body.show_points).toBe(true);
  });

  it('eB 普通成员 can_manage=false、show_points=true', async () => {
    const res = await get(eBId, EB, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(true);
  });

  it('eC observer show_points=false', async () => {
    const res = await get(eCId, EC, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(false);
  });

  it('组长看得到 eA 的项目且 can_manage=false、show_points=false', async () => {
    const listRes = await get(groupLeaderId, GROUP_LEADER, '/api/projects');
    expect(listRes.statusCode).toBe(200);
    const listBody = listRes.json<{ items: Array<{ id: number }> }>();
    expect(listBody.items.some((item) => item.id === p1Id)).toBe(true);

    const detailRes = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}`,
    );
    expect(detailRes.statusCode).toBe(200);
    const body = detailRes.json<{ can_manage: boolean; show_points: boolean }>();
    expect(body.can_manage).toBe(false);
    expect(body.show_points).toBe(false);
  });

  it('manager 看全部项目', async () => {
    const res = await get(managerId, MANAGER, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([p1Id, p2Id]),
    );
  });

  it('boss 看全部项目', async () => {
    const res = await get(bossId, BOSS, '/api/projects');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([p1Id, p2Id]),
    );
  });

  it('软删项目所有人 404', async () => {
    const res = await get(eAId, EA, `/api/projects/${p3Id}`);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled', async () => {
    const res = await get(eAId, EA, `/api/projects/${p1Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      progress: number;
      task_total: number;
      task_accepted: number;
    }>();
    expect(body.progress).toBe(83);
    expect(body.task_total).toBe(2);
    expect(body.task_accepted).toBe(1);
  });

  it('进度算例 2：再加 5 分 rejected', async () => {
    const res = await get(eAId, EA, `/api/projects/${p4Id}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      progress: number;
      task_total: number;
      task_accepted: number;
    }>();
    expect(body.progress).toBe(71);
    expect(body.task_total).toBe(3);
    expect(body.task_accepted).toBe(1);
  });

  it('keyword 按 code 筛选', async () => {
    const res = await get(
      managerId,
      MANAGER,
      `/api/projects?keyword=${encodeURIComponent('PRJ-001')}`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('keyword 按 name 筛选', async () => {
    const res = await get(
      managerId,
      MANAGER,
      `/api/projects?keyword=${encodeURIComponent('研发')}`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('status 筛选', async () => {
    const res = await get(managerId, MANAGER, '/api/projects?status=active');
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
  });

  it('非法 status 返回 400', async () => {
    const res = await get(managerId, MANAGER, '/api/projects?status=invalid');
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('非法 id 返回 400', async () => {
    const res = await get(managerId, MANAGER, '/api/projects/abc');
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});
<<<END>>>