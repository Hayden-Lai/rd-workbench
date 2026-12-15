# PRJ-02A 第 0 轮 backend 原始回复（2026-12-15 15:39:09 北京时间）

<details><summary>思考过程</summary>

We need output code. We need read spec. Need implement projects module. Need know current files perhaps not listed fully: common/decorators, pipes etc. Need infer exports/imports. Need check shared errors. We have signature list truncated, but enough. Need inspect app.module existing. Need understand test helpers. We can't read repo but spec provides. We need output files:

apps/api/src/modules/projects/projects.module.ts
projects.controller.ts
projects.service.ts
projects.repository.ts
projects.dto.ts
project-access.ts
apps/api/src/app.module.ts
docs/api/paths/projects.yaml
apps/api/test/projects-read.spec.ts

Need ensure compile/lint/test. Need adhere to restrictions.

Let's plan.

Need project access pure function. Input simplified per correction section 10 item 4. Use:
interface ProjectAccessInput {
 userId: number;
 permissions: string[];
 scopes: string[];
 pm_id: number;
 deleted: boolean; // or deleted_at?
 member_role: 'member'|'observer'|null;
 in_scope: boolean;
}
Output {visible, can_manage, show_points}. But spec 6.2 originally detailed with member_user_ids etc. Correction accepts simplified. We'll implement simplified. Need functions:
maxScope? We can export helper? Only required `resolveProjectAccess`. Need hasPermission. Need scope rank. We'll define internal. Input `scopes: string[]` likely strings. Service gets context.scopes but simplified by SQL? Actually service needs compute in_scope. Let's design repository returns project row (raw DB fields) plus member_role and in_scope. Then service calls resolveProjectAccess with userId/perms/scopes/pm_id/deleted/member_role/in_scope.

Need determine visibility in SQL list. Spec says list filtering in SQL. We can generate SQL with scope conditions. Need build query that returns only visible projects and all summary fields. But `can_manage` per row depends on permissions/pm_id. `show_points` not in list? List only can_manage. Need include member_count, task_total/task_accepted/progress/plan_start/plan_end/pm_name. Can compute list in one SQL with lateral aggregates and scope where.

Repository methods:
- listProjects(q, ctx? maybe input with userId, permissions, scopes, status?, keyword?) returning ProjectSummaryRow[].
- getProjectDetail(q, userId, permissions, scopes, id) returns detail row or null with member_role/in_scope etc.
But service needs access compute. It can call repository.findProjectAccessRow? Or repository.findProjectById returns row fields incl pm_id/deleted/member_role/in_scope. Then service calls access. Detail then repository. Need list filtering SQL with expressions.

Need understand `scopes` from PermissionService returns `effective.scopes` as array length 1 sorted? In code returns `scopes: [resolved.dataScope]`? Actually signatures say scopes: string[]. We'll handle array.

Data range max rank: self=0 group=1 team=2 related=3 all=4. In spec order self<group<team<related<all. For visibility:
- manager? Global manager with project.edit or '*' sees all non-deleted. Already before scope.
- `maxScope === 'all'` visible all
- `maxScope === 'group'` visible if in_scope (PM or member in group/team set) per spec: group means PM or member belongs to current user's group user ids (direct group + child? DIRECT_GROUP_USER_IDS_SQL includes me.org_unit and children). `in_scope` computed as PM or any member in group or team set? But for maxScope group vs team need different sets. Correction simplifying to in_scope boolean; service will compute one `in_scope` based on SQL. Need repository computes `in_scope` according to current user's group/team? Because pure function doesn't know scope? input includes in_scope. So service must compute in_scope based on maxScope? Could repository return `in_group_scope` and `in_team_scope` separately perhaps. But correction says `in_scope:boolean` (PM or any member in current user group/team user set), single? It says service first in SQL calculates in_scope:boolean（PM 或任一成员是否在当前用户 group/team 用户集合中）. Ambiguous group/team. Need distinguish because maxScope group should not use team set? Spec says group -> pm/member group ids; team -> pm/member team ids. If `in_scope` is "group/team" combined, then group scope might see via team membership incorrectly. But maybe group and team sets? In original data: group = direct units, team = recursive subtree. Combined would widen for group. But correction simplified accepted, maybe they expect one boolean for both? "in_scope:boolean（PM 或任一成员是否在当前用户 group/team 用户集合中）" could mean for current scope (group or team). Service could pass `inGroup:boolean`, `inTeam:boolean` to pure function? It says input includes `in_scope`; output spec in 6.2 original has pm_group_user_ids etc. The correction says "两种写法都接受". We can use richer input to be precise: include `in_group_scope` and `in_team_scope`. But DoD `project-access.ts` signature? Not fixed. We can define:
interface ProjectAccessInput {
 userId;
 permissions: string[];
 scopes: string[];
 pm_id: number;
 deleted: boolean;
 member_role: 'member'|'observer'|null;
 in_group_scope: boolean;
 in_team_scope: boolean;
}
Then access:
if deleted false, if global true, if pm, if member_role non-null, then maxScope:
- all true
- group visible if in_group_scope
- team visible if in_team_scope
- self no.
show_points etc.
This is consistent and not overexpose. Service/repository must compute both. Repository SQL can compute in_group_scope and in_team_scope. Use group/team SQL constants.

Need list filtering in SQL: For each project, determine visible via same access? SQL conditions:
deleted_at IS NULL
AND (
  $isGlobalManager (has project.edit or '*') OR p.pm_id = $userId
  OR EXISTS (select 1 from project_member pmx where pmx.project_id=p.id and pmx.user_id=$userId)
  OR ($maxScope='all')
  OR ($maxScope='group' AND (pm or member in group ids))
  OR ($maxScope='team' AND (pm or member in team ids))
)
But `project.edit` permission and '*' can be computed in service into flags `isGlobalManager`. Pass maxScope string. Could use SQL parameters. Conditions must not expand. Need perhaps `self` does no scope. `related` not in spec for project visibility except self? Spec says group/team. related max? Original visibility says group/team; maxScope related would not give project visibility. In matrix sales no permission anyway. But a user with project.view and scope related? Not specified. The max scope order includes related; visibility only if group/team/all. So related = false. Good.

Need member_count for list and detail. Could count project_member plus PM? Spec detail says members includes PM + all project_member records, PM always appears. But list `member_count` likely member count? Response schema says member_count 5. Is that count distinct users including PM? In detail probably number of members? We need decide. For list, "member_count": likely 项目成员数. We can count distinct users in project_member (not include PM unless PM in project_member?). For detail, `members` array includes PM + project_member rows, with PM always. If PM not in project_member, member_role 'member'. But member_count in summary should perhaps count `members` rows? The spec list field says member_count 5 maybe total members. Detail also member_count. Need consistency. We can compute member_count as number of members incl PM. But PM might have member record; ensure no duplicate.

Need progress aggregation: tasks not cancelled. Need task_total, task_accepted, progress, plan_start, plan_end. Could use SQL aggregate.

Need date formatting: DB date parser already returns 'YYYY-MM-DD' strings, but in task table start_date/due_date date. We can use MIN/MAX directly; pg date type parser returns string. Fine.

Progress calculation: SQL sum. Need fixed_points numeric, progress integer. Effective progress:
CASE WHEN status IN ('accepted','closed') THEN 100 WHEN status='rejected' THEN 0 ELSE progress END. Use `COALESCE(SUM(effective_progress*fixed_points)/NULLIF(SUM(fixed_points),0),0)`. Round. Need integer. In PG: `ROUND(SUM(...) / SUM(...))` yields numeric maybe. Need cast to integer. Use `COALESCE(ROUND(...)::int,0)`. sum fixed_points numeric -> round numeric, cast int. Task total count. task_accepted count status in accepted/closed.

Need plan_start/end: MIN/MAX task start/due, filtered non-cancelled (spec says only status <> cancelled tasks? plan_start/end based on tasks maybe likely same). We'll aggregate non-cancelled. Could include only non-cancelled. Need if no tasks null.

Need list response only `{items}` not page/pageSize/total because spec 4.1 response only items. The general API says list usually pagination, but projects spec deliberately no page params; response only items. Do that.

Need get detail:
Repository should fetch project base fields (id, code, name, description, difficulty, priority, status, pm_id, pm_name, deliverables, paused_at, created_at) and access inputs (pm_id, deleted, member_role, in_group_scope, in_team_scope) plus aggregate summary and maybe members separate.

Could have one SQL query with joins to member and tasks:
- Base project row plus access.
- Summary via lateral subqueries.
- Members separate repository method.

Need avoid N+1 maybe okay. But detail needs members. We can implement repository.getProjectDetail(q, id, userId, permissions?) returning row with aggregates and access fields, then service calls repository.listMembers(q, id).

However easier: Repository methods:

```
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
 can_manage: boolean; // maybe not set in repo? Service sets
}
export interface ProjectAccessRow {
 id: number;
 pm_id: number;
 deleted: boolean;
 member_role: 'member' | 'observer' | null;
 in_group_scope: boolean;
 in_team_scope: boolean;
}
```

Actually list SQL can compute can_manage too via permissions flags? But service can compute using row fields. Better repository returns raw fields including `pm_id`, `member_role`, `in_group_scope`, `in_team_scope`. List result rows include access info and summary. Service maps each row via resolveProjectAccess and returns view.

But for list we need `deleted` false by SQL; for pure function input can set deleted false. We can include `deleted` from p.deleted_at IS NULL (false). For detail repository may return deleted from actual. If soft deleted, we still need retrieve? We can simply query by id WITH deleted? But service should return null -> AppError NOT_FOUND. Could repository query visible condition in SQL? Spec says detail not visible -> 404. SQL can filter too. But service needs access logic pure? We can query row with deleted allowed and then compute access; easier and still SQL doesn't leak? It returns row only to service; security fine. But data range detail should be SQL? Spec says list filtering in SQL, detail can service. Yet original says data range in repository SQL. We can implement detail query with access fields and service computes visibility. But that would be "service check". Is that acceptable? D2 says 可见性和 can_manage/show_points按规格; 列表过滤在 SQL 中完成. So detail can compute service. Fine. List must filter SQL.

Need list SQL with filtering. Build scope clause safely. This is static structure with parameters. Could use SQL `EXISTS` etc.

Need query builder for list. We'll use CTE `group_ids` and `team_ids`? We have constants with `$1` user id. To avoid same $1 type confusion. We can embed as CTEs with placeholders. Need parameter order. Since these constants use `$1`, in outer query if used as subquery in EXISTS with different user id placeholder? Could define `group_user_ids` CTE copying DIRECT_GROUP_USER_IDS_SQL. But constant has `$1`; if used inside outer query `IN (${DIRECT_GROUP_USER_IDS_SQL})`, parameter numbering might conflict/ambiguous. Better use CTE at top with your own placeholder numbers. We can copy SQL content into CTEs with explicit parameter positions. But DoD says "照抄两个 SQL 常量（原文照抄，不改 SQL 内容）" in repository. So define those constants as exact. Then use them. We can use them in main query with careful parameters. Could use separate queries? Or embed:
```
WITH me_ids AS ( ... ),
project_access AS (
SELECT p.*,
 EXISTS(SELECT 1 FROM project_member pm WHERE pm.project_id=p.id AND pm.user_id=$1) AS is_member,
 COALESCE((SELECT pm2.member_role ...), NULL) AS member_role,
 EXISTS (
   SELECT 1 FROM project_member pm3 WHERE pm3.project_id=p.id AND pm3.user_id IN (${DIRECT_GROUP_USER_IDS_SQL})
 ) OR p.pm_id IN (${DIRECT_GROUP_USER_IDS_SQL}) AS in_group_scope,
 ...
)
SELECT ...
FROM project_access p
WHERE p.deleted_at IS NULL AND (
 $2::boolean = true OR p.pm_id = $3 OR p.is_member
 OR $4::text = 'all'
 OR ($4 = 'group' AND p.in_group_scope)
 OR ($4 = 'team' AND p.in_team_scope)
)
```
But `${DIRECT_GROUP_USER_IDS_SQL}` contains `WHERE id = $1`, causing duplicate `$1` in CTE maybe not allowed as CTE SUBQUERY? It is okay but params need pass userId once. However if the same `$1` appears in `pm_user_ids` and in outer query is_member uses `$2`, we'd need assign $1 to group SQL user. Let's structure with `project_scope AS (SELECT p.*, EXISTS ...` and use `user_user` CTE? Maybe simpler: First compute group and team ids arrays as separate DB query in repository before executing list. But list filtering must be SQL. We can compute dynamic user ids arrays in service? No repository should have Queryable. We can query group ids and team ids separately using constants, then pass arrays to list as `= ANY($n)`. But DoD says repository SQL, no issue. Use params. That reduces complexity.

Repository.listProjects:
1. `const groupIds = await listGroupMemberIds(q, userId)` using DIRECT_GROUP_USER_IDS_SQL.
2. `const teamIds = await listTeamMemberIds(q, userId)` using TEAM_USER_IDS_SQL.
3. Then SQL:
```
SELECT p.id,...,
 EXISTS(... pm.user_id = $1) AS is_member,
 (
   SELECT COALESCE(pm.member_role, 'member')? Hmm for access member_role: if current user is member; else null
 ) AS member_role,
 (p.pm_id = ANY($2) OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = ANY($2))) AS in_group_scope,
 (... teamIds) AS in_team_scope
FROM project p
JOIN app_user pmu ON pmu.id = p.pm_id
LEFT JOIN LATERAL (...) summary ON true
WHERE p.deleted_at IS NULL
AND (
 $3::boolean = true OR p.pm_id = $1 OR EXISTS(... pm.user_id=$1)
 OR $4::text = 'all'
 OR ($4::text = 'group' AND in_group...)
 OR ($4::text = 'team' AND in_team...)
)
[AND status... keyword...]
ORDER BY p.created_at DESC
```
Need not use aliases in WHERE maybe LATERAL. Could define CTE. Let's use CTE to avoid alias visibility in WHERE.

But `ANY($2::bigint[])` requires array bigint; groupIds number[]; pg can infer varchar? We can pass as `$2::bigint[]`. In SQL, `= ANY($2::bigint[])`. Good.

member_role for PM if no member record: correction simplified input member_role null? For PM handling: if pm_id=userId, access PM before member. For show_points PM true. So member_role can be null if PM not in project_member. If PM also member maybe member_role returned but PM checked first. Fine.

For member check if current user is member even if not PM: return member_role. Good.

Need list can_manage computed service. Service needs row with pm_id/member_role/in_group/in_team. So list row type includes these hidden fields mapped out.

Could list SQL call resolve? No access pure in service.

Need status filter: Zod enum and pass to SQL `p.status = $n`. keyword: escape. Need build query static with optional clauses. Could use dynamic SQL with guard. Since parameters only values. Repository method can construct WHERE based on filter. Dynamic SQL is allowed if static conditions whitelisted and params array. We can build:
```
const conditions: string[] = [...]
const params: unknown[] = [userId, groupIds, teamIds, isGlobal, maxScope]
if (filter.status) { params.push(filter.status); conditions.push(`p.status = $${params.length}`); }
...
```
Need `p` alias. But CTE? We'll use CTE `project_data AS (SELECT ... )`. Then final SELECT FROM project_data WHERE. Conditions can reference `project_data` columns? We can use `pd`. Better filter after CTE:
```
WITH project_data AS (
  SELECT p.*, pmu.display_name,
         EXISTS(...) AS is_member,
         ...
         (SELECT...) AS member_role,
         (p.pm_id = ANY($2::bigint[]) OR EXISTS(... ANY($2::bigint[]))) AS in_group_scope,
...
  FROM project p JOIN app_user pmu ...
),
summary AS (
SELECT *,... FROM project_data
)
SELECT * FROM summary WHERE deleted_at IS NULL AND ( ... )
```
Conditions reference `deleted_at`, `pm_id`, `is_member`, `in_group_scope`, `in_team_scope`, status, code/name. Okay alias `pd`.

But `$2::bigint[]` repeated. Could use `ANY($2::bigint[])` okay.
Params:
$1 = userId
$2 = groupIds
$3 = teamIds
$4 = isGlobalManager boolean
$5 = maxScope
Then filters: status $6, keyword $7. Could use `keyword` for both name/code with cast text:
`(p.name ILIKE $7 OR p.code ILIKE $7)`, but DB column `name` text, code varchar. Parameter type text. Fine. Use `ILIKE` with escape. We want LIKE `%...%`. Need escape backslash, %, _ and use `LIKE '%' || $7::text || '%' ESCAPE '\'`? In PG default escape is backslash. But need escape backslash too: replace \ -> \\, % -> \%, _ -> \_. We pass already escaped string. Could use `p.name ILIKE '%' || $7 || '%' ESCAPE '\'`? Simpler use `LIKE $7` where $7 = `%escaped%`. But SQL string with ESCAPE default backslash. We'll parameterize full pattern. `name ILIKE $7 OR code ILIKE $7`. Need escaping function in service/dto/repository? Spec says repository should escape? We'll implement helper in repository or service. Could be private function in repository `escapeLike`. Since repository handles SQL.

However keyword in spec says LIKE; ILIKE is case-insensitive. Chinese unaffected. fine.

Need avoid same placeholder types. Group/team arrays typed `bigint[]`. userId can be number; comparing `p.pm_id = $1`, if $1 is number pg can infer bigint? In previous examples parameter type could be detected from column bigint. They had warning when same parameter used with text and bigint. We're not using same param across types: userId only bigint columns, group/team arrays cast bigint. Good.

Need `PERM_FORBIDDEN` mapping: guard already. Tests expect 403.

Need `AuthGuard` maybe uses permission service and if no @RequirePerm? Controller class @RequirePerm. Good.

Need route `GET /projects/:id`. Static vs param no issue.

Need `permissions.includes('project.view')` permissions from context includes effective sorted. AuthGuard check likely handles '*'? The guard maybe uses Permissions. We trust. Controller class decoration only.

Need `projects.service.ts`:
```
@Injectable()
export class ProjectsService {
 constructor(db, repo, permissionService, clock?) {}
 async list(actor, query) {
  const context = await permissionService.getCurrentUserContext(actor.id);
  const isGlobal = hasPermission(context.permissions,'project.edit');
  const maxScope = maxScope(context.scopes);
  const rows = await repo.list(db, actor.id, context.permissions? actually pass isGlobal, maxScope)
  return {items: rows.map(row=>{
    const access=resolveProjectAccess({...});
    return toSummary(row,access.can_manage)
  })}
 }
 async get(actor,id) {
  const context = await permission...
  const row = await repo.findDetail(db, id, actor.id, isGlobal?, maxScope?) maybe repo returns access fields.
  if (!row) throw AppError('NOT_FOUND','项目不存在')
  const access=resolveProjectAccess({userId, permissions, scopes, pm_id:row.pm_id, deleted:row.deleted, member_role:row.member_role, in_group_scope:row.in_group_scope, in_team_scope:row.in_team_scope})
  if(!access.visible) throw AppError('NOT_FOUND','项目不存在')
  const members=await repo.listMembers(db,id)
  return {...toSummary, deliverables, paused_at, created_at, show_points, members}
 }
 async getAccess(userId, projectId): Promise<ProjectAccessResult> { // DoD requires.
   const context=await permission...; const row=await repo.findAccessRow(db, projectId, userId, maxScope?) maybe.
   if(!row) throw? Should return? DoD says getAccess. Spec says method to reuse, maybe returns result. We can have repository.findAccessById(q, projectId, userId, maxScope?) returning access fields. Then resolve.
 }
}
```
Need `maxScope` helper exported? Could in project-access.ts export `maxDataScope`. DoD only says exports resolveProjectAccess. We can also export. But service can use. Need avoid circular? No.

Need `getAccess` exists with Promise<ProjectAccessResult> per DoD. For not found? Maybe return visible false. Spec DoD: "projects.service.ts 提供 getAccess(userId, projectId): Promise<ProjectAccessResult> 方法". We'll implement:
```
async getAccess(userId: number, projectId: number): Promise<ProjectAccessResult> {
 const context = await permissionService.getCurrentUserContext(userId);
 const row = await repository.findProjectAccessRow(this.db, projectId, userId, getMaxScope(context.scopes));
 if (!row) return {visible:false,can_manage:false,show_points:false};
 return resolveProjectAccess({...});
}
```
Repository findProjectAccessRow can compute member_role and in_group/in_team. But if project deleted, row includes deleted true. Need compute group/team even for deleted? Just compute. It returns row by id regardless visibility. Fine. But if id not exists returns null; returning false access. Good.

But list/detail can reuse `getAccess`? For list, would query access row per project N+1. Not ideal. Instead list SQL includes access fields; service maps. For detail, can query basic row + access fields; or use getAccess and detail repository separately. Fine.

Need repository methods:
```
import { Queryable } from '../../db/types';
export const DIRECT_GROUP_USER_IDS_SQL = `... exact`;
export const TEAM_USER_IDS_SQL = `... exact`;
export interface ProjectSummaryRow {... access fields}
export interface ProjectDetailRow extends ProjectSummaryRow { deliverables: Array<{text:string;done:boolean}>; paused_at: Date|null; created_at: Date; deleted: boolean; member_role... in_group_scope...}
export interface ProjectMemberRow {...}
export class ProjectsRepository {
 async list(q, input: {userId, groupIds, teamIds, isGlobalManager, maxScope, status?, keywordEscaped?}) : Promise<ProjectSummaryRow[]>
 async findDetail(q, id, input?): Promise<ProjectDetailRow|null>
 async findAccessRow(q,projectId,userId): Promise<ProjectAccessRow|null> // can compute group/team using queries
 async listMembers(q,projectId): Promise<ProjectMemberRow[]>
 private async listGroupMemberIds(q,userId), listTeamMemberIds
}
```
But service can call repository.listGroupMemberIds? Let's encapsulate. For list query, repository itself computes group/team. For getAccess detail, repository findProjectAccessRow can compute group/team. For details, we don't need compute in findDetail except access fields. Let's design repository methods with minimal service delegation.

Option A: repository methods accept full context:
```
list(q, ctx: ProjectQueryContext): Promise<ProjectSummaryRow[]>
findDetail(q, id: number, userId: number): Promise<ProjectDetailRow|null>
findProjectAccess(q, projectId: number, userId: number): Promise<ProjectAccessRow|null>
```
Inside list, compute group/team arrays using constants. Inside findProjectAccess, compute group/team. Good. `ProjectQueryContext` in repository file might include userId, isGlobalManager, maxScope, status, keyword. But repository shouldn't know permissions? fine.

Need list SQL with access info. `list` compute group/team arrays, then query. Use `isGlobalManager, maxScope` passed.

Need detail query: `findDetail(q,projectId,userId)` can compute group and team arrays. Then query base + counts + access. But to compute group/team arrays within same SQL, we can use CTEs with constants and explicit parameters. Let's formulate detail SQL with CTEs.

```
WITH group_ids AS (
  materialized? Not needed
  WITH me AS (... $1)
  ...
), team_ids AS (... $2) -- but constants use $1 each. If placed as CTE, duplicate $1 not allowed? Actually parameter number same, okay if same type. But one CTE's $1 and another CTE's $1 are same parameter, which is userId, correct. So we can define:
group_ids AS (
  ... WHERE id = $1
),
team_ids AS (
  ... WHERE me.id = $1  -- but this second uses same $1, okay if PostgreSQL allows referencing same parameter in multiple subqueries. It does.
)
```
Then outer uses `$2`? No, user id still $1. Good. But need group/team constants exact; if embed them as CTE bodies, we "照抄" content but text may differ indentation? It says exact SQL content. Could define constants then interpolate into CTE body? E.g.
```
const GROUP_IDS_CTE = `
group_ids AS (
${DIRECT_GROUP_USER_IDS_SQL.trim()}
),
team_ids AS (
${TEAM_USER_IDS_SQL.trim()}
)`
```
That keeps exact content while uses $1. But DIRECT_GROUP_USER_IDS_SQL string contains CTE? It starts `WITH me AS (...)` itself. Interpolating into outer CTE would create nested WITH? Not allowed in CTE definitions? You can't have WITH inside CTE subquery like `group_ids AS ( WITH me AS ... )`. Actually CTE query can include `WITH`? Yes a query can start with WITH? In a CTE definition `group_ids AS ( WITH me AS ... SELECT DISTINCT ... )` is valid? PostgreSQL: each CTE subquery can be a SELECT/INSERT/UPDATE/DELETE, not a WITH. I think WITH is not allowed inside parentheses for CTE. Hmm `WITH RECURSIVE unit_tree AS (...) SELECT ...` cannot be nested as CTE expression. So can't simply interpolate full WITH SQL into CTE. Therefore use separate queries `pool.query(DIRECT_GROUP_USER_IDS_SQL,[userId])`. That is easiest and exact constants. Then pass arrays to main query. For findAccess too. Fine.

So repository will run two extra queries per list/detail. Acceptable.

Need `listGroupMemberIds` exact:
```
const result = await q.query<{id:number}>(DIRECT_GROUP_USER_IDS_SQL, [userId]);
return result.rows.map(r=>r.id);
```
same for team.

Then main query uses arrays.

Need detail query:
```
const groupIds = await listGroup...
const teamIds = await listTeam...
const result = await q.query<ProjectDetailRow>(PROJECT_DETAIL_SQL, [projectId, userId, groupIds, teamIds]);
```
SQL:
```
SELECT
 p.id, p.code, p.name, p.description, p.difficulty, p.priority, p.status,
 p.pm_id, pmu.display_name AS pm_name,
 p.deliverables, p.paused_at, p.created_at,
 p.deleted_at IS NOT NULL AS deleted,
 EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $2) AS is_member,
 COALESCE((SELECT pm2.member_role FROM project_member pm2 WHERE pm2.project_id=p.id AND pm2.user_id=$2), 'member')? Wait member_role null for non-member. Need `NULLIF(...,'')` but use correlated:
 (SELECT pm2.member_role FROM project_member pm2 WHERE pm2.project_id=p.id AND pm2.user_id=$2) AS member_role,
 (p.pm_id = ANY($3::bigint[]) OR EXISTS (SELECT 1 FROM project_member pm3 WHERE pm3.project_id = p.id AND pm3.user_id = ANY($3::bigint[]))) AS in_group_scope,
 (p.pm_id = ANY($4::bigint[]) OR EXISTS (...)) AS in_team_scope,
 COALESCE(stats.member_count,0) AS member_count,
 COALESCE(stats.task_total,0) ...
FROM project p
JOIN app_user pmu ON pmu.id = p.pm_id
LEFT JOIN LATERAL (
 SELECT COUNT(DISTINCT u.id)::int AS member_count? 
) stats ON true
WHERE p.id = $1
```
Need member_count. Maybe count distinct users among project_member plus PM always:
```
SELECT COUNT(DISTINCT member_ids.user_id)::int
FROM (
  SELECT $2::bigint AS user_id  -- pm? But detail pm_id p.pm_id; correlated?
  UNION
  SELECT pm.user_id FROM project_member pm WHERE pm.project_id = p.id
) member_ids
```
But LATERAL can reference p. We can do:
```
LEFT JOIN LATERAL (
 SELECT COUNT(DISTINCT t.user_id)::int AS member_count
 FROM (
   SELECT p.pm_id AS user_id
   UNION
   SELECT pm.user_id FROM project_member pm WHERE pm.project_id = p.id
 ) t
) m ON true
```
This counts PM always. Good. However if PM also in project_member, UNION distinct avoids duplicate.

Tasks stats:
```
LEFT JOIN LATERAL (
 SELECT
   COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
   COUNT(*) FILTER (WHERE t.status IN ('accepted','closed'))::int AS task_accepted,
   COALESCE(ROUND(
     SUM(CASE WHEN t.status IN ('accepted','closed') THEN 100
              WHEN t.status='rejected' THEN 0
              ELSE t.progress END * t.fixed_points)
     / NULLIF(SUM(CASE WHEN t.status <> 'cancelled' THEN t.fixed_points ELSE 0 END),0)
   )::int,0) AS progress,
   MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
   MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
 FROM task t WHERE t.project_id = p.id
) ts ON true
```
Need ensure `CASE ... END * t.fixed_points` type numeric. `progress` integer -> numeric? fixed_points numeric. Good.
`NULLIF(SUM(...), 0)` returns numeric. round numeric, cast int. If no non-cancelled tasks, sum null -> null, coalesce to 0. Good.
But `SUM(CASE WHEN t.status <> 'cancelled' THEN t.fixed_points ELSE 0 END)` not null if no tasks? It returns null. `NULLIF(SUM(...),0)` returns null; division null => null; coalesce 0.

Task total count filter no group? Good.

Need list summary query similar but no delicate members? Use same stats. Need only non-deleted. It can group/team arrays passed.

List query SQL (with dynamic conditions) might be:
```
SELECT pd.id,... pd.pm_id maybe, pd.member_role, pd.in_group_scope, pd.in_team_scope
FROM (
SELECT p.id,...,
 EXISTS ...,
 (...) member_role,
 (...) in_group_scope,
 (...) in_team_scope,
 COALESCE(m.member_count,0) member_count,
 ...
FROM project p
JOIN app_user pmu...
LEFT JOIN LATERAL stats...
) pd
WHERE pd.deleted_at IS NULL
 AND (
   $4::boolean OR pd.pm_id = $1
   OR pd.is_member
   OR $5::text = 'all'
   OR ($5::text = 'group' AND pd.in_group_scope)
   OR ($5::text = 'team' AND pd.in_team_scope)
 )
 [filters]
ORDER BY pd.created_at DESC
```
Need ensure `$4` is boolean, `$5` text. We pass bool.

But `pd.pm_id = $1`: $1 userId. Good.
Params order:
- SQL outer params:
1 userId
2 groupIds bigint[]
3 teamIds bigint[]
4 isGlobalManager boolean
5 maxScope string
then filters after. But note group/team placeholders $2/$3 in inner. And `$4/$5` in outer. Fine.

Potential issue `$2::bigint[]` used with empty array? `ANY(ARRAY[]::bigint[])` returns false; okay.

Need list query exact field order irrelevant.

Need status filter dynamic:
```
if (filter.status) {
 params.push(filter.status);
 conditions.push(`pd.status = $${params.length}`);
}
if (filter.keyword) {
 params.push(formatLike(filter.keyword));
 conditions.push(`(pd.name ILIKE $${params.length} OR pd.code ILIKE $${params.length})`);
}
```
Need escaping function:
```
function escapeLike(value: string): string {
 return value.replace(/[\\%_]/g, '\\$&');
}
function containsPattern(value:string): string {
 return `%${escapeLike(value)}%`;
}
```
But PG LIKE with backslash default escapes? Standard conforming strings: PostgreSQL LIKE default escape character is backslash if standard_conforming_strings on; okay. Need `ILIKE` with `%` string and `ESCAPE '\'` not necessary default. But if literally `\` in pattern, we escaped to `\\`, PG pattern recognizes `\\` as literal backslash? With default escape, `\\` means backslash; and `\%` means percent. Good. But usage `ILIKE $n` with string starts `%...%`, okay. To be explicit, include `ESCAPE '\\'`? SQL string `ESCAPE '\'`? In SQL source we need write `ESCAPE '\\'` if standard_conforming_strings. But hard to. Maybe rely default.

Need service `list` passes `keyword` raw? Repository does escape. Better repository gets raw `keyword` and escapes. Or service/dto? Repository should not expose; fine.

Need map row to view:
```
private toSummary(row: ProjectSummaryRow, canManage: boolean) {
 return {id, code, name, description, difficulty, priority, status, pm_id, pm_name, member_count, task_total, task_accepted, progress, plan_start, plan_end, can_manage: canManage}
}
```
Note list response in 4.1 has can_manage. Good.

Detail returns summary fields, plus deliverables etc. `paused_at` Date|null should map to ISO? Response spec says paused_at null; for non-null perhaps date-time. Since pg timestamptz returns Date by pg. Nest serializes Date to ISO. We can keep Date. But spec example `paused_at: null`, `created_at` ISO. Fine. `deliverables` jsonb parsed by pg automatically? pg returns parsed JS object/array for json/jsonb depending parser. Should be array of objects; okay.

Need `show_points` service access. Show points for member observer false. For group/team scope false. For all scope without global false? Spec access step 5 all: visible true, show_points false unless global/pm/member. Good.

Need `resolveProjectAccess` pure function. We'll implement:
```
export type DataScope = 'self'|'group'|'team'|'related'|'all';
export type MemberRole = 'member'|'observer';
export interface ProjectAccessInput { userId:number; permissions:string[]; scopes:string[]; pm_id:number; deleted:boolean; member_role: MemberRole|null; in_group_scope:boolean; in_team_scope:boolean; }
export interface ProjectAccessResult { visible:boolean; can_manage:boolean; show_points:boolean; }
const SCOPE_RANK: Record<string, number> = { self:0, group:1, team:2, related:3, all:4};
export function hasPermission(permissions:string[], code:string): boolean { return permissions.includes('*') || permissions.includes(code); }
export function maxDataScope(scopes:string[]): string { return scopes.reduce... unknown }
export function resolveProjectAccess(input): ProjectAccessResult { ... }
```
Need TypeScript strict: `scopes[0] ?? 'self'`. Validate scopes unknown? Internal only. `maxDataScope`:
```
return input.scopes.reduce((max,scope)=> SCOPE_RANK[scope] > SCOPE_RANK[max] ? scope : max, 'self');
```
But if invalid, guarded by object. Could ignore invalid. Since scopes from permission. Fine.
Maybe use `input.scopes.reduce((max, scope) => (SCOPE_RANK[scope] ?? 0) > (SCOPE_RANK[max] ?? 0) ? scope : max, 'self')`.
No any.

Access logic as spec:
```
if (input.deleted) return false;
if (hasPermission(input.permissions,'project.edit')) return {visible:true,can_manage:true,show_points:true};
if (input.pm_id===input.userId) return {visible:true,can_manage:true,show_points:true};
if (input.member_role) { visible true; can_manage false; show_points input.member_role==='member'; }
const max = maxDataScope(input.scopes);
if (max==='all') return {visible:true,can_manage:false,show_points:false};
if (max==='group' && input.in_group_scope) ...
if (max==='team' && input.in_team_scope) ...
return false;
```
What if member_role null but user is PM not handled? handled. Good.

Need `member_role` from repository for PM maybe if PM also project_member; but PM step first. `show_points` true.

Need ensure `permissions.includes('*')` works as "project.edit" and even project.view? Pure has `hasPermission` for edit. Good.

Need service `getAccess` and `list` uses `PermissionService` (import from rbac/permission.service). Is RbacModule global. We can inject PermissionService. ProjectsModule imports DbModule and maybe RbacModule? RbacModule is global, so no need imports. But `PermissionService` provider is global; ProjectsModule doesn't need to import. In Nest, global modules can inject. We can import DbModule and maybe AuditModule not needed. Clock? spec says module register Clock. So include `Clock, clock` and import. We may not use Clock in service for read-only? DoD says module registering Clock. They might expect provider. Add it. Service doesn't use Clock, but injection maybe not needed. Could not inject Clock to avoid unused parameter? Constructor could accept Clock but unused, causing noUnusedParameters? TypeScript `noUnusedParameters` maybe enabled. Instead module providers can include Clock token but service not inject; that's okay. But ESLint may flag? No. We can include `{ provide: Clock, useValue: clock }` as provider. Fine.

Need controller:
```
@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
 constructor(private readonly projectsService: ProjectsService) {}

 @Get()
 async list(@Query(...))...
 @Get(':id')
 async get(@Param(...))...
}
```
Need use FastifyRequest? For actor user id. Add `@Req() request: AuthedRequest`. Use `projectsService.list(request.user.id, query)`. Import type FastifyRequest.

Need DTO:
```
export const ProjectIdParamSchema = z.coerce.number().int().positive();
export const ProjectListQuerySchema = z.object({
 status: z.enum(['active','paused','completed','cancelled']).optional(),
 keyword: z.string().max(100).optional(),
});
export type ProjectListQuery = z.infer...
```
No page. Should we define `keyword` optional only? Query may include `status`. `z.string().max(100).optional()`. Maybe empty string allowed? `z.string()` allows empty. Fine.

Need error handling: `AppError('NOT_FOUND','项目不存在')`. `AppError` type ErrorCode union; NOT_FOUND exists. fine.

Need app.module import ProjectsModule at correct alphabetical maybe.

Need `projects.yaml` contract. We need follow docs/api openapi conventions. Base components? Paths file can refer `#/components/parameters/Page`, etc. But our list no page. Use `$ref` responses. Need understand component response names exist: BadRequest, Unauthorized, Forbidden, NotFound, etc. Probably. Use same as work-types. Need `security`? Existing paths probably no security at path level? Auth cookie maybe components/securitySchemes; not necessary. But check `check-openapi-routes.mjs` likely only paths match. We'll include summary, operationId, tags, responses. Use `application/json` schema.

Path `/projects`: get with parameters status, keyword. Responses 200, 400, 401, 403. 404 not for list. `/projects/{id}` parameters id, get responses 200, 400, 401, 403, 404. Use single quotes? YAML. Need valid.

Need define project summary schema in both maybe anchors. Use YAML anchor similar work-types. Fine.

Need test file. We need write all 18 cases plus setup. Need ensure test passes given helpers and DB schema from migrations. Need inspect migration tables and seed data. We need insert roles/permissions/users/org units/projects/members/tasks. Test can directly SQL.

Important: Need existing seed/database includes permissions? In support test they inserted permissions and roles manually. Our test should insert project permissions if not exists:
`project.view`, `project.create`, `project.edit`, `project.delete` maybe only needed. But role_permission insert selects permission by code; if not exists FK fail. We must insert permissions first. Use `ON CONFLICT (code) DO NOTHING`. Good.

Need build roles:
- boss role code, scope all, grant '*'? In permission table maybe `permission` row code '*'? Does resolveEffectivePermissions treat '*'? How roles default? In support test, no. To grant BOSS '*' likely need insert permission code '*'? Is permission table allowed code '*'? `permission.code` may not allow '*'? We need know schema. Could grant actual project.view etc, but DoD says BOSS permissions `'*'`. How do we create effective permissions '*' from DB? `resolveEffectivePermissions` might treat role permissions array containing `'*'`? If role has a permission code '*' row in role_permission, then effective permissions includes '*'. Need permission table with code '*'. Does permission table have a row '*'? Maybe seed includes? Unclear. In tests, they insert permissions by code. Could insert `permission (code) VALUES ('*') ON CONFLICT DO NOTHING` and grant boss role '*' via role_permission. But is `permission.code` unique text, no restrictions mentioned. Likely. The resolveEffectivePermissions in shared may treat role permission codes including `'*'`? It probably does permission union; if includes `'*'` then has all. Good. But check permission table may have foreign key? No.

But `grant(roleId,'*')` inserts role_permission with permission_id for code '*'. Good.

However `resolveEffectivePermissions` maybe filters permissions list and computes `permissions` as array, if a role has `*`, effective includes `*`. Good.

Need data scopes role.data_scope. `seedRole(code, scope)`.

Need users. `insertUser(username,roleId)`. Need org_unit? For group/team scope queries, current user must have org_unit_id not null. We need insert org_unit rows and set users' org_unit_id. For group_leader group contains eA and eB. But group id sets are computed via DIRECT_GROUP_USER_IDS_SQL using current user's org_unit_id and children. For group_leader with group scope, direct group query includes:
- me.org_unit_id
- child org_unit where child.parent_id = me.org_unit_id
So if eA/eB in same org_unit (or child), group leader's group set includes them. The group_leader user itself maybe also in same org_unit? For direct group query, if group_leader.org_unit_id set to group's org_unit, includes all users in that group. Good. We need set eA and eB org_unit_id to group_id; group_leader org_unit_id to group_id too. eD etc no org_unit in group? eD and eC should not be in group, so set org_unit_id = null (or another team not child). `TEAM_USER_IDS_SQL` uses recursive subtree for team. For manager team scope to see all? `maxScope=team` with in_team scope. But manager has project.edit -> global, so sees all regardless. Fine.

Need team and group query constants:
- DIRECT_GROUP_USER_IDS_SQL: me org_unit_id then union children (one level).
- TEAM_USER_IDS_SQL: recursive all descendants from me org_unit, plus me.

We only need group_leader group visibility for eA/eB. Since group_leader lacks project.edit; maxScope group. For visibility, P1 pm=eA, member eB. group_leader's group user set should include eA or eB. Set all three to same `org_unit` id. But note DIRECT_GROUP_USER_IDS_SQL: `direct_units` = me.org_unit UNION child units with parent_id=me.org_unit. Then select users whose org_unit_id in direct_units. If group_leader's org_unit_id = group_unit and eA/eB same group_unit, included. Good.

Need ensure `app_user.org_unit_id` column exists and FK. Yes.

Need project P1 code 'PRJ-001', name '研发工作台'. P2 'PRJ-002', name '网关项目'. P3 'PRJ-003' deleted. P4 for progress calc 2? Correction case 12 uses P1 tasks, 13 uses P4 tasks. We need create P4 accessible to eA. Could make P4 pm=eA no members. Good.

Need P1 members:
- eA is PM. Is eA also inserted in project_member? Spec says PM may not be in project_member, but test? For eA PM membership not needed. eB member, eC observer. We can insert eB member and eC observer.
P2 pm=other user not in group. Need another user `otherPm` maybe with role? We need insert user with role maybe engineer self and project.view? P2 doesn't need accessible to eA/eB/group because no members and P2 pm not group. But manager/boss tests need list both. For PM we can use `otherPm` user with maybe role engineer self. Not orphan? pm_id FK. Need insert.

P3 deleted pm=eA.

P4 pm=eA.

Tasks:
Case 12 (in P1): insert 20 fixed_points accepted, 10 active progress 50, 5 cancelled. Need task required fields:
`task_no` unique, title, owner_id (probably eA or any), project_id, category check values, work_type_code text, work_type_snapshot jsonb, fixed_points, priority, status, start_date, due_date, plan_days numeric 0.5, progress, dod_snapshot jsonb, created_by, period_id.
Need period_id exists. Insert period 'month'. `period` table fields maybe month, status. support test inserts `period (month, status) VALUES ($1,'active')`. We can do same. Need unique maybe. Use `ON CONFLICT (month) DO NOTHING`. Does period table have unique? likely. But if conflict maybe month. Use same month. We can insert one period and return id.
Need work_type maybe not needed (work_type_snapshot jsonb not FK? Work_type_code text no FK? In task DDL `work_type_code text not null` no FK per spec; work_type_snapshot jsonb. Fine.)
Need `priority` accepted P2. `status` values: accepted, active, cancelled, rejected. good.
`start_date`/`due_date` past. Ensure due dates produce plan_start/end; irrelevant.
`plan_days` numeric 0.5 step. We'll use `1.0` or `0.5`.
`dod_snapshot` jsonb '[]'
`is_cross_month false`
`is_sampled false`
`source_type null`
`source_id null`
`created_by` eA (but task owner could eA). period_id.
`created_at`, updated_at defaults.

Case 13 P4 tasks: same 4 tasks: 20 accepted, 10 active 50, 5 cancelled, 5 rejected. The first three plus rejected. Use separate project P4. But note progress case 12 uses P1 with 3 tasks and test detail as eA PM. Case 13 uses P4 with 4 tasks and eA PM. Good. We can insert tasks in beforeAll. But tests may run parallel? Vitest runs tests in file sequential by default; beforeAll inserts both. Fine. Case 12 query P1, case13 query P4, no interference.

Need test order and beforeAll data. We should insert all permission and roles users etc. Use different usernames unique. Need ensure `permission` table might already contain project.view? If from migrations seeds maybe. Use ON CONFLICT DO NOTHING. Then grant.

Need `app_user` insert requires `display_name`, password_hash, status, primary_role_id, token_version. Also maybe unique username. Set org_unit_id based on group.

Need create user helper that accepts orgUnitId? We'll implement:
```
async function insertUser(username, roleId, orgUnitId?: number|null): Promise<number> {
 INSERT ... org_unit_id ...
}
```
Need `org_unit_id` column exists; can include in INSERT. If omitted? fine.
Need create `org_unit`:
```
INSERT INTO org_unit (type,name,parent_id,leader_user_id) VALUES ('group','小组',$? maybe parent null, leader null) RETURNING id
```
Spec org_unit type 'team' or 'group'. For group leader, use type 'group'. Could also need team structure for manager? Not needed. But team query maybe uses recursive, any org_unit okay. Set group type group. Use id.

Need set group_leader, eA, eB org_unit_id = group_unit_id. eC/eD/other/sales/manager/boss? boss maybe null or another. For group query, eC not in group; set `org_unit_id` null. But group_leader's direct group includes group_unit; eC null not included. Good. However `TEAM_USER_IDS_SQL` for manager global not relevant. For group scope only.

Need ensure group leader's maxScope group and permissions only project.view. Grant group_leader project.view. data_scope group. Fine.

Manager: project.view, project.create/edit/delete, scope team. Boss: '*' scope all. Sales no project permissions, scope related maybe. Engineer eA/eB/eC/eD project.view scope self.

Need insert `role_permission` for '*' maybe permission code '*' introduced. Could conflict if permission table doesn't allow '*' due code check? We don't know. Could avoid inserting code '*' by granting actual `project.view`,`project.edit` to boss; then boss effective permissions includes project.view/edit but not literally '*'. The test only checks behavior, boss sees all due project.edit. DoD D2 mentions `*` handling conceptually. But if BOSS has actual project.edit, service sees global manager. fine. However spec says BOSS permissions `'*'`. To faithfully test wildcard, we can insert permission code '*' and grant. Risk: permission table could have check (code <> '*')? likely not. But if there is a permission row '*' seed already, our `ON CONFLICT DO NOTHING` okay. We can try. If permission seed has '*' already? use query. But `role_permission` FK. We'll insert permission '*'. If table check disallows, beforeAll fails, causing all skip. Not desired. Could instead grant boss both `project.view` and `project.edit`; no wildcard test. But auth for list controller uses project.view; boss has. service hasPermission('project.edit') true. Good. The wildcard behavior in pure function is tested? No. But service context permissions won't include '*'. DoD says include `'*'` considered. But we can still grant a permission with code '*' maybe okay.

Let's inspect `permission` schema? Not provided. Could be `code text not null unique`. No check likely. We'll insert `'*'` and `project.*`? Just stars. Grant star to boss. But role_permission and permission. Fine.

But `resolveEffectivePermissions` maybe has special handling for BOSS role? It maybe treats is_immutable? Not relevant. It just unions permission codes. If boss role has permission code `*`, effective includes `*`. Good.

Need `seedRole('boss','all')`.

Potential issue permission code `*` may fail because role_permission's permission_id selects id of permission code, no issue.

Now tests:
Need `inject` helper similar support. But for GET no x-requested-with needed. Use same.

Need JSON parse. After `res.json()`. Good.

Let's outline test code.

```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id:number }

let db: TestDatabase; let app: TestApp; let fastify: FastifyInstance;

let bossId, managerId, groupLeaderId, eAId, eBId, eCId, eDId, salesId, otherPmId;
let p1, p2, p3, p4;

const MONTH = new Date().toISOString().slice(0,7);
function cookie...
async function inject...
async function insertPermission(code)...
async function seedRole...
async function grant...
async function insertUser...
async function insertProject(input)...
async function insertMember...
async function insertTask...
```

Need task insertion helper for progress calculation:
```
interface TaskInput { projectId:number; fixedPoints:number; status:string; progress:number; taskNo:string; title:string; }
async function insertTask(...) {
 await db.pool.query(
 `INSERT INTO task (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id)
 VALUES ($1,$2,$3,$4,'A','DEV', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-02', 0.5, $7, '[]'::jsonb, false, false, null, null, $8, $9)
 RETURNING id`, [...])
}
```
Wait `work_type_snapshot` jsonb not null; `{}` maybe fine? DDL says jsonb; weird but '{}'::jsonb valid object. `dod_snapshot` likewise. Use `'[]'::jsonb` for dod? spec fields jsonb; either. Use `'{}'`.

`plan_days numeric(8,2) check >=0 and = round(plan_days*2)/2`, 0.5 okay.

Need `progress` integer. For accepted/closed progress maybe set 0? Spec effective progress ignores. Set 0? DDL allows. But task `progress` maybe check 0-100. We'll set 50 for active, 0 others.

Need `period_id`: insert period once. Task does not need status? yes.
`period` table may have unique month and columns. We can:
```
const periodRes = await db.pool.query<IdRow>(`INSERT INTO period (month,status) VALUES ($1,'active') ON CONFLICT (month) DO UPDATE SET status='active' RETURNING id`, [MONTH]);
```
Does `period` have unique constraint on month? likely. If no unique, ON CONFLICT invalid. Support test just inserted no conflict. Better `SELECT id FROM period WHERE month=$1`, if not insert. But before all no period. We can insert plain after checking. But if previous tests? Each database fresh per test file, so safe. Use:
```
const period = await db.pool.query<IdRow>(`INSERT INTO period (month,status) VALUES ($1,'active') RETURNING id`,[MONTH]);
```
Could fail if period table requires more columns not null. Support example used same columns. Good.

Need create projects with created_by. Helper:
```
INSERT INTO project (code,name,description,difficulty,priority,status,pm_id,deliverables,paused_at,created_by,deleted_at)
VALUES ($1,$2,$3,'M','P2',$4::text,$5,$6::jsonb,null,$7,$8)
RETURNING id
```
Parameters types: status text, difficulty/priority literals no issue; `$4::text` status maybe, pm_id $5, deliverables $6::jsonb, created_by $7, deleted_at $8. Use `$4` for status string not same as others. Need not cast unless ambiguous. Could use `$4::text`, `$5::bigint`. Use explicit.
For P3 deleted: pass new Date? `deleted_at` type timestamptz, pass `new Date().toISOString()` maybe parameter unknown. pg can handle string. Use `$8::timestamptz`. But we are not allowed business code new Date except tests? Tests can use `new Date()`, but project's Clock rule not tests? Hard rules "业务代码不直接 new Date" tests can. But avoid. Use `'2025-01-01T00:00:00.000Z'`. Fine.
For projects not deleted pass null.

`deliverables` JSON: in P1, maybe `[{"text":"需求文档","done":true}]`. For detail test not asserting exact maybe. Use '[]' or meaningful. We'll use JSON.stringify.

Need create member:
```
INSERT INTO project_member (project_id,user_id,member_role) VALUES ($1,$2,$3)
```
P1: eB member, eC observer.
No PM member.

Need other user for P2:
Insert `otherPm` with engineer role self and maybe org_unit null. Not in group.

Need boss/manager visibility: No data range for manager irrelevant due global. For boss wildcard maybe.

Need case:
1 sales list 403
2 sales detail 403
3 eD list does not contain P1
4 eD detail 404
5 eA PM detail can_manage true show_points true
6 eB member detail can_manage false show_points true
7 eC observer detail show_points false
8 group_leader list contains P1, detail can_manage false show_points false
9 manager list contains P1 and P2
10 boss list contains P1 and P2
11 soft-deleted P3 everyone 404 (use eA)
12 P1 progress 83
13 P4 progress 71
14 keyword by code returns only P1
15 keyword by name returns only P1
16 status filter active only P1 (P1 active, P2 paused)
17 invalid status 400
18 invalid id 400

Need P2 status set 'paused' for status filter. Earlier manager/boss list P1/P2 okay. P1 active.

Cases 14/15 use which user? Any with access to both. eA has P1 and P4, not P2? eA not PM/member P2, group? eA maxScope self no. So eA can't see P2. But keyword scenario says P1/P2 exist, filter should only return P1 regardless. Could use manager or boss to see both. Use manager for keyword/status. Good.

Case 16 status filter: manager sees P1 active & P2 paused. GET status=active returns P1 not P2. Good.

Case 12/13 eA.

Need list endpoint response only items. In test:
```
const body = res.json<{items: Array<{id:number,...}>}>()
```
`res.json<...>()` helper likely works. Good.

Potential issue `ZodValidationPipe` for `@Param` with coerce.z.number: if invalid string `abc` conversion fails -> ZodError -> 400? Need global filter maps ZodError to VALIDATION_FAILED 400. Probably. Existing tests perhaps.

Need check route static: `@Controller('projects')` and `@Get()` then `@Get(':id')` okay.

Need modules import. ProjectsModule imports DbModule. Clock provider. Maybe `RbacModule` global already no need. But `PermissionService` injectable: because RbacModule global with exports. Good. However global module must be imported in AppModule? It is already. Fine.

Need no direct imports from `@rdw/shared` except errors? For `ErrorCode`? We can import `AppError` only. Need no shared.

Need TypeScript path alias? We'll use relative imports as examples.

Potential issue `PermissionService.getCurrentUserContext` returns `{userId,permissions,scopes}`; no need `clock`. Good.

Need repository field types from pg. `deliverables` jsonb default type maybe unknown. In TS row type `deliverables: Array<{text:string; done:boolean}>`. Type assertion? We can type the query result `ProjectDetailRow` and pg returns row object with any? `q.query<ProjectDetailRow>` types rows as ProjectDetailRow. For jsonb, parser returns unknown but assigned as type via generic; no compile issue. But the returned object from pg could be anything, but TS trusts generic. Fine.

Need `paused_at` Date|null. `created_at` Date.

For list row `member_role` maybe `string|null` due pg; our type `'member' | 'observer' | null`. In `COALESCE`? We can cast in SQL `AS text` maybe. TypeScript generic will accept.

Need `is_member` bool not needed in row? We can omit, access only needs member_role. But list WHERE uses `pd.is_member`, can compute in CTE and not select. We can select if used. We'll include `is_member` maybe hidden; not returned. For detail not needed. For access input we only need member_role. `is_member` not needed.

For list query CTE:
```
WITH project_data AS (
 SELECT p.id..., pmu.display_name AS pm_name, p.created_at,
        EXISTS (...) AS is_member,
        (SELECT pm.member_role ...) AS member_role,
        (...) AS in_group_scope,
        (...) AS in_team_scope,
        COALESCE(m.member_count,0)::int AS member_count,
        ...
 FROM project p
 JOIN app_user pmu ON pmu.id=p.pm_id
 LEFT JOIN LATERAL (...)
)
SELECT ... FROM project_data pd
WHERE pd.deleted_at IS NULL AND ( ... )
...
```
Wait `pd.deleted_at` needs selected. We select p.deleted_at. Good.
No need group/team arrays in CTE.

Need DISTINCT? each project one row. fine.

Need sort `created_at DESC`; if identical, maybe id DESC for stable. Could add `pd.id DESC` for deterministic. Spec only created_at DESC. Add `pd.created_at DESC, pd.id DESC`.

Need aggregate member_count SQL:
```
LEFT JOIN LATERAL (
  SELECT COUNT(DISTINCT t.user_id)::int AS member_count
  FROM (
    SELECT p.pm_id AS user_id
    UNION
    SELECT pm.user_id
    FROM project_member pm
    WHERE pm.project_id = p.id
  ) t
) m ON true
```
`COUNT(DISTINCT t.user_id)::int`: `COUNT` returns bigint, cast integer. Good.

Task stats SQL:
```
LEFT JOIN LATERAL (
  SELECT
    COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
    COUNT(*) FILTER (WHERE t.status IN ('accepted','closed'))::int AS task_accepted,
    COALESCE(ROUND(
      SUM(
        (CASE WHEN t.status IN ('accepted','closed') THEN 100
              WHEN t.status = 'rejected' THEN 0
              ELSE t.progress END) * t.fixed_points
      ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
    )::int, 0) AS progress,
    MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
    MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
  FROM task t
  WHERE t.project_id = p.id
) ts ON true
```
Need `CASE ... END` arithmetic type: `CASE` result integer, fixed_points numeric -> numeric. good.
`NULLIF(SUM(...) FILTER...,0)` numeric. Good.

Issue `progress` integer 0-100; okay.

Need detail query similar but plus base fields, no visibility filter; Also include deleted, member_role, in_group, in_team. And summary. Could reuse SQL constants but not necessary.
```
const groupIds = await listGroup...
const teamIds = await listTeam...
return q.query<ProjectDetailRow>(PROJECT_DETAIL_SQL, [projectId, userId, groupIds, teamIds]);
```
SQL placeholders:
1 projectId
2 userId
3 groupIds bigint[]
4 teamIds bigint[]
No need isGlobal/maxScope because service resolves after row. Good.

Need `findProjectAccess` maybe same query but only access fields:
```
const groupIds=..., teamIds=...
const result=await q.query<ProjectAccessRow>(PROJECT_ACCESS_SQL,[projectId,userId,groupIds,teamIds])
```
SQL:
```
SELECT p.pm_id, p.deleted_at IS NOT NULL AS deleted,
       (SELECT pm.member_role ... ) AS member_role,
       (p.pm_id = ANY($3::bigint[]) OR EXISTS(...ANY($3::bigint[]))) AS in_group_scope,
       ...
FROM project p WHERE p.id=$1
```
Could reuse `findDetail` in service and call resolve; for getAccess can call `findDetail`? That does aggregate and joins, unnecessary but okay. DoD `getAccess` can call `findProjectAccess`. We'll implement `findAccessRow`.

Need listProjectAccess compute arrays each call. For list, repository.list computes arrays. Good.

Need `ProjectVisibilityInput` interface in repository:
```
export interface ProjectListFilter {
 status?: ProjectStatus;
 keyword?: string;
}
export interface ProjectQueryContext {
 userId: number;
 isGlobalManager: boolean;
 maxScope: string;
}
```
Repository method:
```
async list(q: Queryable, ctx: {userId; isGlobalManager; maxScope}, filter: {...}): Promise<ProjectSummaryRow[]>
```
Inside:
```
const groupIds = await this.listGroupMemberIds(q,ctx.userId);
...
return this.findVisibleProjects(q, groupIds, teamIds, ctx, filter)
```
But listGroup query outside main. Fine.

Need dynamic query construction with params:
```
const params: unknown[] = [ctx.userId, groupIds, teamIds, ctx.isGlobalManager, ctx.maxScope];
const predicates = [...];
if (filter.status) { params.push(filter.status); predicates.push(`pd.status = $${params.length}`); }
...
const where = predicates.length ? `WHERE ${predicates.join(' AND ')}` : '';
const sql = `${PROJECT_LIST_SQL} ${where} ORDER BY pd.created_at DESC, pd.id DESC`;
```
Need `PROJECT_LIST_SQL` contains `FROM ... project_data pd` and no WHERE? Could end with `SELECT ... FROM project_data pd`.
Then where appended.
`PROJECT_LIST_SQL` includes inner `WHERE`? No inner uses no where except lateral. Good.

But `PROJECT_LIST_SQL` with `$1...$5` in CTE/outer. We'll define:
```
const PROJECT_LIST_SQL = `
WITH project_data AS (
 ...
 FROM project p ...
)
SELECT pd.id,... FROM project_data pd
`;
```
where appended.

Need dynamic keyword pattern:
```
if (filter.keyword !== undefined && filter.keyword !== '') {
 const pattern = `%${escapeLike(filter.keyword)}%`;
 params.push(pattern);
 predicates.push(`(pd.name LIKE $${params.length} OR pd.code LIKE $${params.length})`);
}
```
Spec uses 模糊匹配 name/code; case-sensitive? Name Chinese. Code uppercase. Use `LIKE`. If user keyword lowercase? not specified. Use `LIKE`. Could `ILIKE` to be friendly. But exact spec says LIKE. Tests search exact code `PRJ-001`. Use LIKE. Fine.
Need whitespace: empty whitespace? spec empty string or not. We can check `trim()===''`? Not required. If keyword `''`, pattern `%%` would match all; spec says empty string not filter. We'll use `filter.keyword.length > 0`. But `''` skip. Good.
Need escape `%`, `_`, `\`. `escapeLike`.

Potential problem SQL `LIKE $n` with parameter string containing `%`; pg will treat `%` wildcard as intended. escape function before wrapping. Good.

Need `ProjectStatus` type maybe in dto. Repository can import type from dto? `import type { ProjectStatus } from './projects.dto';` Or define in project-access. Better define in dto:
```
export const PROJECT_STATUSES = ['active','paused','completed','cancelled'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
```
Repository can import type. But DTO file uses `z.enum(PROJECT_STATUSES)`? Zod 3 has `z.enum([...])`, not readonly maybe. Use `z.enum(['active',...])`. Export type.

In repository, filter status string maybe `ProjectStatus`.

Need `ProjectSummaryRow` has `created_at`? For sorting only. No need select? We select p.created_at then omit in response. Type row includes created_at? We can not select from list final but order by `pd.created_at`, so need select it. We can include hidden in row type or select with `created_at` and then service strips? If row type includes `created_at` and service toSummary destructures known fields, extra remains unused but object passed to toSummary. If row object has extra at runtime, toSummary returns exactly fields. Fine. But TypeScript row type must include created_at if selected? Generic doesn't care. But for clarity, include hidden? Could define `ProjectSummaryRow` with access fields and `created_at: Date`. extra not used. We'll include `created_at` in row type but not in view. Or final SELECT can omit created_at and order by an alias? Need order by created_at, so selected. Include.

Similarly `deleted_at` selected? Need WHERE on `pd.deleted_at`, so selected. include hidden `deleted_at: Date|null`. Good. `member_role`, `in_group_scope`, `in_team_scope` selected for access. `is_member` might not need select? But WHERE uses `pd.is_member`, so selected. Include hidden.

ProjectSummaryRow:
```
export interface ProjectSummaryRow {
 id:number; code:string; name:string; description:string; difficulty:string; priority:string; status:string;
 pm_id:number; pm_name:string; member_count:number; task_total:number; task_accepted:number; progress:number;
 plan_start:string|null; plan_end:string|null;
 deleted_at: Date|null;
 member_role: MemberRole | null;
 in_group_scope: boolean;
 in_team_scope: boolean;
 created_at: Date;
}
```
Need import MemberRole from project-access. That creates repository import from pure file same module. fine.

ProjectDetailRow extends:
```
export interface ProjectDetailRow extends ProjectSummaryRow {
 deliverables: Array<{text:string;done:boolean}>;
 paused_at: Date|null;
}
```
But `created_at` already in base. `deleted_at` used to compute deleted. Access function expects `deleted: boolean`, service can translate `row.deleted_at !== null`. Or could include `deleted` boolean in row. Easier in SQL alias `p.deleted_at IS NOT NULL AS deleted` but row type has boolean, not deleted_at. For list WHERE need deleted_at. Let's include both? We can select `p.deleted_at` and later pass `row.deleted_at !== null`. But `ProjectDetailRow` base includes deleted_at. Service can do. For access input field is `deleted: boolean`, not `deleted_at`. We'll map. That's fine.

Could define `deletedAt`? We use snake case due rows.

Need `ProjectDetailRow` has `member_role`, `in_group_scope`, etc from base. Good.

Repository `findDetail` returns base fields plus `deliverables, paused_at, created_at`. Base already has code... etc. Good.

Need `ProjectAccessRow`:
```
export interface ProjectAccessRow {
 pm_id:number;
 deleted: boolean;
 member_role: MemberRole|null;
 in_group_scope:boolean;
 in_team_scope:boolean;
}
```
SQL alias deleted. Good.

Need `findAccessRow` query. It doesn't need status. Good.

Need service mapping:
```
private toSummary(row: ProjectSummaryRow, canManage: boolean) { ...}
```
For detail:
```
const view = {
 ...this.toSummary(row, access.can_manage),
 deliverables: row.deliverables,
 paused_at: row.paused_at,
 created_at: row.created_at,
 show_points: access.show_points,
 members,
};
```
Order perhaps created_at before show_points? object order not important.

Need `list` returns `{ items }`.

Potential issue `getAccess` method duplicates permission service call. We'll implement.

Need `AppError` import path `../../common/errors/app-error`. Good.

Need module imports `DbModule`; maybe no `AuditModule`. Read-only no audit. Good.

Need test helper `createTestDatabase` with migration `app_user` table. Need know `role` table. Seed role. Good.

Potential issue app initialization requires `init.completed` set via helper; good.

Potential issue AuthGuard: It reads JWT cookie and calls PermissionService. We sign token with `{sub,username,tv}`. `verifyPayload` queries app_user and compares tv. We set token_version 0. Good.

Potential issue in PermissionService `scopes: [resolved.dataScope]`. `resolveEffectivePermissions` with role data_scope. Good.

Need ensure permissions inserted before app? Yes before users. Role permission insertion.

Need permission list for manager: `project.create`,`project.delete` should be inserted to satisfy grant; not used but spec says manager has. We'll insert all. For sales no project permissions; we may not grant any. But sales role maybe no permissions at all.

Need role code uniqueness. We use unique names based on test. Could use `prj_boss` etc to avoid potential seeds. Use prefix. But no issue. Use `prj_boss`, `prj_manager`, `prj_group_leader`, `prj_engineer`, `prj_sales` etc. However spec names fixed? Tests not checking code. Fine. But case user names arbitrary. Use `projects_boss` etc.

Need `permission` table may already have `project.view` from migrations? If so ON CONFLICT. Good.

Need `role_permission` maybe has unique role_id, permission_id. Good.

Need `user_role` insert. Good.

Need `app_user` insert with `org_unit_id` maybe FK. We'll include NULL for others. `primary_role_id` not null? yes. We set role id. `kpi_role_id`, etc null.

Need `display_name` maybe use username. `username` must unique. Use prefix.

Need `app_user.assess_adjust` maybe nullable. Fine.

Need `insertUser` SQL:
```
INSERT INTO app_user
  (username, display_name, password_hash, status, primary_role_id, token_version, org_unit_id)
VALUES ($1,$1,'hash','active',$2,$3,$4)
RETURNING id
```
Wait DDL has `token_version integer not null default 0`, no need pass. But support passes $2 role, 0. We'll pass explicit. $3 = token_version, $4 = org_unit_id. Fine.
Actually support code passes `VALUES ($1,$1,'hash','active',$2,0)` 6 columns (username,display_name,password_hash,status,primary_role_id,token_version). We'll extend.

Need `period` insert. Need `period` table maybe month unique? We'll do:
```
const periodResult = await db.pool.query<IdRow>(
 `INSERT INTO period (month, status) VALUES ($1,'active') ON CONFLICT (month) DO UPDATE SET status = EXCLUDED.status RETURNING id`,
 [MONTH]
);
```
If no unique, ON CONFLICT invalid. Better use:
```
const existing = await db.pool.query<IdRow>(`SELECT id FROM period WHERE month=$1`,[MONTH]);
let periodId = existing.rows[0]?.id;
if (!periodId) {
 const inserted = await db.pool.query<IdRow>(`INSERT INTO period (month,status) VALUES ($1,'active') RETURNING id`,[MONTH]);
 periodId=inserted.rows[0]!.id;
}
```
Period table likely has `month` unique because period_ensure etc. fine.

Need `insertProject`:
```
const res = await db.pool.query<IdRow>(
 `INSERT INTO project
  (code,name,description,difficulty,priority,status,pm_id,deliverables,paused_at,created_by,deleted_at)
 VALUES ($1,$2,$3,'M','P2',$4::text,$5::bigint,$6::jsonb,null,$7::bigint,$8::timestamptz)
 RETURNING id`,
 [code,name,description,status,pmId,JSON.stringify(deliverables),createdBy,deletedAt]
)
```
Careful parameter positions: $4 status text, $5 pm_id, $6 deliverables jsonb, $7 created_by, $8 deleted_at. Good.
Need description maybe ''. Use.
`difficulty` and priority literal, no param.

P3 deletedAt string not null. P4/P2 etc null.

`paused_at` null always.

Need `insertMember(projectId,userId,role)`: no conflict? only once. Use parameters $3::text maybe. fine.

Need `insertTask`:
```
const res=await db.pool.query<IdRow>(
`INSERT INTO task
 (task_no,title,owner_id,project_id,category,work_type_code,work_type_snapshot,fixed_points,priority,status,start_date,due_date,plan_days,progress,dod_snapshot,is_cross_month,is_sampled,source_type,source_id,created_by,period_id)
 VALUES ($1,$2,$3::bigint,$4::bigint,'A','DEV','{}'::jsonb,$5::numeric,'P2',$6::text,'2025-01-01','2025-01-31',0.5,$7::int,'[]'::jsonb,false,false,null,null,$8::bigint,$9::bigint)
 RETURNING id`,
 [taskNo,title,ownerId,projectId,fixedPoints,status,progress,createdBy,periodId]
)
```
Need `fixed_points` numeric: pass number; pg can infer. But to avoid type mismatch, `$5::numeric`.
Status `$6::text`, progress `$7::int`, createdBy `$8::bigint`, periodId `$9::bigint`. Good.
Maybe `work_type_snapshot` should be `'[]'::jsonb` not `{}`. DDL no check. Use '{}'.
`dod_snapshot` maybe '[]'.

Need task_no unique. Use e.g. `T-P1-001`. No conflict. Use `Math.random`? Avoid; fixed unique per DB. Fine.
Titles Chinese.

Need route tests. Let's write robust.

Potential issue list endpoint for eA returns P1 and P4? eA PM both. For case 3 eD list should not contain P1; may contain other? eD no projects. fine. Case 5 detail P1.

Need test manager list: manager global sees P1,P2,P3? P3 deleted not visible. It sees P1,P2,P4 maybe (P4 pm eA). Spec case 9 expects list includes P1 and P2; doesn't prohibit P4 since manager sees all non-deleted, including P4. But test list for manager might contain P4. Should assert includes P1/P2. Fine.
Case 10 boss sees all P1/P2/P4 excluding deleted P3. fine.

Case 14 keyword code using manager: list contains P1 and maybe P2? manager sees P2 too. Filter keyword=PRJ-001 returns only P1 (P4 maybe code PRJ-004). Good. Use manager.
Case 15 keyword=研发 returns only P1; P2 '网关项目', P4 perhaps '进度项目', no. Good.
Case 16 status active manager: P1 active, P4 active? P4 maybe active by default. That would return P1 and P4, violating "only P1" if P4 also active and manager sees P4. Oops! Need make P4 status maybe completed or paused to avoid active results? Spec case 16 "P1 active、P2 paused" only mentions P1/P2; but we create P4 for progress. We need ensure P4 doesn't interfere with list assertions. Options:
- Make P4 status 'completed' (or paused). Manager sees P4 but status active query excludes. Boss/manager all include P4 okay. Case 14/15 keyword P4 code/name not matching. Case 8 group_leader sees P1 only? group_leader group includes eA/eB, P4 pm eA -> group_leader also sees P4! Case 8 says list含P1; doesn't assert only P1. fine.
- P3 deleted.

So set P4 status 'completed' or 'paused'. Use 'completed'. But progress tests detail P4 works. Good.

Need P2 status 'paused', code 'PRJ-002', name '网关项目'. P4 code 'PRJ-004', name '进度项目'. Good.

Case 16 manager status active returns only P1 (P2 paused, P4 completed). Good.

Case 14 keyword PRJ-001 only P1. P4 code PRJ-004. good.
Case 15 keyword 研发 only P1 (description? name). good.

Need P1 `description` maybe '研发工作台项目'. Good.

Need `created_at` sorting maybe P2/P4 order irrelevant. For manager list includes.

Potential issue case 12: P1 progress task calculation includes only P1 tasks. P4 tasks separate. Good.

Need test detail progress for eA. eA PM sees P1. Good.

Need `task_accepted`: accepted+closed. In case 12 accepted one. good.

Need test `can_manage` for group_leader false. group_leader not project.edit, not pm, not member; in_group true. show_points false. good.
eC observer: eC not PM, member_role observer, visible, show_points false. case 7 details. But eC maxScope self; member record gives visibility. Fine.
eD not member: access false -> detail 404. List filter SQL should exclude. eD not PM/member and maxScope self no. Good.

Need `eB member` show points true, can_manage false.

Need boss wildcard maybe. If we grant '*' permission. Access `permissions.includes('*')` global -> project.edit true and show points. manager has actual. Good.
Controller guard checks `project.view`; Boss permissions includes '*' as wildcard. Does AuthGuard treat wildcard? We don't know. The global guard may call permissionService and then in `attachPermissions` check `requiredPermissions.every(perm => permissions.includes(perm) || permissions.includes('*'))` maybe. If not, boss with only '*' will fail 403. To avoid risk, we could grant boss actual project.view + project.edit in addition to '*'. Then controller passes. Do that. Insert three permissions for boss: '*', 'project.view', 'project.edit'. Then effective includes all; wildcard still tested in service? Boss permissions includes project.edit and project.view too. But service `hasPermission` sees project.edit. wildcard not specifically necessary. However safe.

Could just grant boss project.view and project.edit. Simpler and less risk. Pure wildcard is covered by function? not integrated. But DoD says BOSS `permissions: ['*']`. Hmm. But if AuthGuard's permission check doesn't handle '*', then actual code violates global rule. But signature not shown. Likely AuthGuard handles '*'. Still safe to grant actual too.

Need check `permission` code `'*'` maybe unique not exists. We'll insert and grant boss role star plus actual. If star insertion fails, test fails. Could avoid star entirely. But global rule "BOSS 恒拥有全部权限（有效权限为通配符 '*'）". The code `PermissionService` from shared likely returns '*' only if role has permission '*'. But to have boss effective `'*'`, need star. Could grant star and actual. Let's include star. There's no reason code '*' disallowed. We'll insert permissions list `['project.view','project.create','project.edit','project.delete','*']`. `permission.code` maybe varchar 64; star fits. Good.

Need for sales role no project permission. But sales role can have no permissions. We still need `seedRole` and not grant.

Potential issue `role` table has `data_scope` check perhaps allowed values self/group/team/related/all. Yes.

Need `app_user.primary_role_id` references role; role inserted. good.

Need `user_role` insert with `is_primary` bool. Fine.

Need create test data after creating app? We create app in beforeAll first. That app boot may connect to DB. Then insert data. Fine. If app boot runs migrations? createTestDatabase already run. Good.

Need ensure `period` exists before creating tasks. We insert period in beforeAll.

Need perhaps `work_type_code` can be arbitrary but task table might reference work_type? DDL says `work_type_code text not null` no FK. okay.

Need `category` must be 'A','B','C','D','W4'. Use 'A'.

Need `status` accepted etc. `task.status` check allows accepted, active, cancelled, rejected. good.

Need `priority` P2. good.

Need `progress` for active 50; for accepted, rejected, cancelled can be 0. DDL check 0-100. good.

Need `dod_snapshot jsonb not null`; use '[]'. `work_type_snapshot jsonb not null`; use '{}'. Good.

Need `start_date`/`due_date` date strings; type parser returns strings. okay.

Need test body response `id` is number due type parser. For pg bigint returned number. Good.

Need `created_at` detail maybe Date -> JSON string. Not asserted.

Potential issue `deliverables` from DB is objects, JSON parse maybe numbers? no.

Now OpenAPI path file. Need include components references. Need maybe `Page/PageSize` not used. Good.

Let's formulate valid YAML.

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
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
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
                    properties:
                      id: {type: integer, format: int64}
                      code: {type: string}
                      name: {type: string}
                      description: {type: string}
                      difficulty: {type: string, enum: [S,M,L,XL]}
                      priority: {type: string, enum: [P0,P1,P2,P3]}
                      status: {type: string, enum: [active,paused,completed,cancelled]}
                      pm_id: {type: integer, format: int64}
                      pm_name: {type: string}
                      member_count: {type: integer}
                      task_total: {type: integer}
                      task_accepted: {type: integer}
                      progress: {type: integer, minimum: 0, maximum: 100}
                      plan_start: {type: [string, 'null']}
                      plan_end: {type: [string, 'null']}
                      can_manage: {type: boolean}
      '400': {$ref: '#/components/responses/BadRequest'}
      '401': ...
      '403': ...
```
Need type syntax `type: [string, 'null']` maybe Redocly supports. Work-types used. Use.

Path `/projects/{id}`:
```
/projects/{id}:
  parameters:
    - name: id
      in: path
      required: true
      schema: {type: integer, format: int64, minimum: 1}
  get:
    operationId: getProject
    ...
    responses:
      '200':
        schema:
          type: object
          required: [... + deliverables,paused_at,created_at,show_points,members]
          properties:
            # can't merge anchor easily. Use allOf? Simpler duplicate or use $ref? 
```
Cannot use anchor to merge in YAML easily. Could use `allOf: [$ref?]` but anchor is inline object not component. Maybe define components? But paths file doesn't have components section? Typically each path file can define local components? Better duplicate full summary fields. Or use `*project_summary`? YAML alias can't merge object. We can define anchor `&project_summary_fields` for `properties`? Complex.

Simpler: duplicate all properties; verbose but okay. Need valid. Could define top-level `components` in paths file? OpenAPI merge might handle? The merged docs likely include components from base. But path file can include `components`? Probably merge script may include path files only as paths, not components. Let's not rely. Duplicate.

Define `project_summary` as anchor for first list items. For detail, duplicate properties in full. Fine.

Need ensure `required` includes `paused_at` type [string,null]? In spec example null. We'll set `required` includes `paused_at`; schema type [string,'null'] maybe. For `created_at` required string date-time. `deliverables` array.

Members item:
```
type: object
required: [user_id, display_name, member_role, is_pm, open_task_count]
properties:
 user_id: integer int64
 display_name: string
 member_role: {type: string, enum:[member,observer]}
 is_pm: boolean
 open_task_count: integer
```
Note PM not in project_member member_role in our response will be 'member', is_pm true. good.

Error responses.

Need `openapi checks only projects routes`: check-openapi-routes may match operationId? It likely reads Nest route and OpenAPI path. Paths exists. Good.

Potential issue OpenAPI paths file must use `/projects` not `/api/projects`? Existing work-types uses `/work-types`. Yes.

Now implementation details.

Let's draft `project-access.ts`.

```
export type ProjectScope = 'self' | 'group' | 'team' | 'related' | 'all';
export type ProjectMemberRole = 'member' | 'observer';

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pm_id: number;
  deleted: boolean;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

const SCOPE_RANK: Record<ProjectScope, number> = {
  self: 0, group: 1, team: 2, related: 3, all: 4,
};

export function hasPermission(permissions: string[], code: string): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

export function maxDataScope(scopes: string[]): ProjectScope {
  return scopes.reduce<ProjectScope>((max, scope) => {
    if (isProjectScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[max]) return scope;
    return max;
  }, 'self');
}

function isProjectScope(value: string): value is ProjectScope {
  return value === 'self' || value === 'group' || value === 'team' || value === 'related' || value === 'all';
}
```
But `Record<ProjectScope...>` indexing with string okay due reduce. fine.

Access:
```
export function resolveProjectAccess(input): ProjectAccessResult {
 if (input.deleted) return deny();
 if (hasPermission(input.permissions, 'project.edit')) return {true,true,true};
 if (input.pm_id === input.userId) return {true,true,true};
 if (input.member_role) { ... }
 const maxScope = maxDataScope(input.scopes);
 if (maxScope==='all') ...
 if (maxScope==='group' && input.in_group_scope)...
 if (maxScope==='team' && input.in_team_scope)...
 return deny();
}
```
Need avoid `deny` if no input. Fine.

Should we include `in_scope` single? We use two booleans. Good.

Do we need `hasPermission` exported? Could export. Fine.

Need maybe the pure function should use `permissions.includes('*')` rather than hasPermission for project.edit. It does via hasPermission.

DTO:
```
import { z } from 'zod';

export const ProjectStatusSchema = z.enum(['active','paused','completed','cancelled']);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ProjectListQuerySchema = z.object({
 status: ProjectStatusSchema.optional(),
 keyword: z.string().max(100).optional(),
});
export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();
```
Will `z.coerce.number()` with query? Param is string. fine.

Need `ProjectListQuerySchema` strip unknown? By default zod object strips unknown. Fine.

Controller:
```
import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
...
@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
 constructor(private readonly projectsService: ProjectsService) {}
 @Get()
 async list(@Query(new ZodValidationPipe(ProjectListQuerySchema)) query: ProjectListQuery, @Req() request: AuthedRequest) {
   return this.projectsService.list(request.user.id, query);
 }
 @Get(':id')
 async get(@Param('id', ...) id: number, @Req() request: AuthedRequest) {
   return this.projectsService.get(request.user.id, id);
 }
}
```
Need route method not conflict.

Service:
```
import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { PermissionService } from '../rbac/permission.service';
import { maxDataScope, resolveProjectAccess, type ProjectAccessResult } from './project-access';
import { ProjectsRepository, type ProjectDetailRow, type ProjectSummaryRow } from './projects.repository';
import type { ProjectListQuery } from './projects.dto';

export interface Actor { id: number; }

@Injectable()
export class ProjectsService {
 constructor(
   private readonly db: DbService,
   private readonly repository: ProjectsRepository,
   private readonly permissionService: PermissionService,
 ) {}

 async list(actorId:number, query: ProjectListQuery) {
   const context = await this.permissionService.getCurrentUserContext(actorId);
   const isGlobalManager = this.hasPermission(context.permissions,'project.edit');
   const maxScope = maxDataScope(context.scopes);
   const rows = await this.repository.list(this.db, {
     userId: actorId,
     isGlobalManager,
     maxScope,
   }, {
     status: query.status,
     keyword: query.keyword,
   });
   return { items: rows.map(row => this.toSummary(row, this.accessForRow(actorId, context.permissions, context.scopes, row).can_manage)) };
 }
```
Wait `accessForRow`: needs `pm_id, member_role, in_group_scope, in_team_scope, deleted = row.deleted_at !== null`. We can compute repeated. Better:
```
private accessForRow(userId, permissions, scopes, row: ProjectSummaryRow): ProjectAccessResult {
 return resolveProjectAccess({ userId, permissions, scopes, pm_id: row.pm_id, deleted: row.deleted_at !== null, member_role: row.member_role, in_group_scope: row.in_group_scope, in_team_scope: row.in_team_scope });
}
```
List row `deleted_at` null due SQL; but fine.
`hasPermission` could import from project-access. Use that.
`list` context once.

`get`:
```
async get(actorId, projectId) {
 const context = await this.permissionService.getCurrentUserContext(actorId);
 const row = await this.repository.findDetail(this.db, projectId, actorId);
 if (!row) throw new AppError('NOT_FOUND','项目不存在');
 const access = resolveProjectAccess({... row.deleted_at !== null ...});
 if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
 const members = await this.repository.listMembers(this.db, projectId);
 return { ...this.toSummary(row, access.can_manage), deliverables: row.deliverables, paused_at: row.paused_at, created_at: row.created_at, show_points: access.show_points, members };
}
```
`row` already has summary fields and `id` etc. `toSummary` strips. Good.

`getAccess`:
```
async getAccess(userId:number, projectId:number): Promise<ProjectAccessResult> {
 const context = await this.permissionService.getCurrentUserContext(userId);
 const accessRow = await this.repository.findAccessRow(this.db, projectId, userId);
 if (!accessRow) return {visible:false,can_manage:false,show_points:false};
 return resolveProjectAccess({ userId, permissions: context.permissions, scopes: context.scopes, pm_id: accessRow.pm_id, deleted: accessRow.deleted, member_role: accessRow.member_role, in_group_scope: accessRow.in_group_scope, in_team_scope: accessRow.in_team_scope });
}
```
Need type `ProjectAccessResult`.

`private toSummary(row, canManage)` returns all fields. Need ensure `PM name` string. Good.

Could use `Object` iteration? no.

Need `ProjectListQuery` type import, `status` optional. Fine.

Potential issue `context.permissions` maybe includes `'*'`; `accessForRow` uses `hasPermission` for project.edit. Good.

Repository:
Import:
```
import type { Queryable } from '../../db/types';
import type { ProjectMemberRole, ProjectScope } from './project-access';
import type { ProjectStatus } from './projects.dto';
```
Maybe `ProjectScope` for maxScope string; but repository `maxScope: string` okay.

Constants exact.

Interfaces.

`ProjectsRepository` class:
```
@Injectable()
export class ProjectsRepository {
  async list(...) {...}
  async findDetail(...) {...}
  async findAccessRow(...) {...}
  async listMembers(...) {...}
  private async listGroupMemberIds(...) {...}
  private async listTeamMemberIds(...) {...}
  private escapeLike(...) {...}
}
```
Need `@Injectable()`? Yes, provider. Import from `@nestjs/common`.

SQL constants for list/detail/access/members.

Let's craft SQL carefully.

`DIRECT_GROUP_USER_IDS_SQL` exact:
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
Exact from spec. Note starts newline. Fine.

`TEAM_USER_IDS_SQL` exact:
```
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
```
Keep exact.

Now list SQL:
```
const PROJECT_LIST_SQL = `
WITH project_data AS (
  SELECT
    p.id,
    p.code,
    p.name,
    p.description,
    p.difficulty,
    p.priority,
    p.status,
    p.pm_id,
    pmu.display_name AS pm_name,
    p.created_at,
    p.deleted_at,
    EXISTS (
      SELECT 1
        FROM project_member pm
       WHERE pm.project_id = p.id
         AND pm.user_id = $1
    ) AS is_member,
    (
      SELECT pm2.member_role
        FROM project_member pm2
       WHERE pm2.project_id = p.id
         AND pm2.user_id = $1
    ) AS member_role,
    (
      p.pm_id = ANY($2::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmg
         WHERE pmg.project_id = p.id
           AND pmg.user_id = ANY($2::bigint[])
      )
    ) AS in_group_scope,
    (
      p.pm_id = ANY($3::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmt
         WHERE pmt.project_id = p.id
           AND pmt.user_id = ANY($3::bigint[])
      )
    ) AS in_team_scope,
    COALESCE(m.member_count, 0)::int AS member_count,
    COALESCE(ts.task_total, 0)::int AS task_total,
    COALESCE(ts.task_accepted, 0)::int AS task_accepted,
    COALESCE(ts.progress, 0)::int AS progress,
    ts.plan_start,
    ts.plan_end
  FROM project p
  JOIN app_user pmu ON pmu.id = p.pm_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT t.user_id)::int AS member_count
      FROM (
        SELECT p.pm_id AS user_id
        UNION
        SELECT pmc.user_id
          FROM project_member pmc
         WHERE pmc.project_id = p.id
      ) t
  ) m ON true
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
      COUNT(*) FILTER (WHERE t.status IN ('accepted','closed'))::int AS task_accepted,
      COALESCE(ROUND(
        SUM(
          (CASE
             WHEN t.status IN ('accepted','closed') THEN 100
             WHEN t.status = 'rejected' THEN 0
             ELSE t.progress
           END) * t.fixed_points
        ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
      )::int, 0) AS progress,
      MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
      MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
    FROM task t
   WHERE t.project_id = p.id
  ) ts ON true
)
SELECT
  pd.id,
  pd.code,
  pd.name,
  pd.description,
  pd.difficulty,
  pd.priority,
  pd.status,
  pd.pm_id,
  pd.pm_name,
  pd.member_count,
  pd.task_total,
  pd.task_accepted,
  pd.progress,
  pd.plan_start,
  pd.plan_end,
  pd.created_at,
  pd.deleted_at,
  pd.member_role,
  pd.in_group_scope,
  pd.in_team_scope
FROM project_data pd
`;
```
Then method appends:
```
const predicates = [
 `pd.deleted_at IS NULL`,
 `(
   $4::boolean
   OR pd.pm_id = $1
   OR (
     SELECT EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = pd.id AND pm.user_id = $1)
   )
   OR $5::text = 'all'
   OR ($5::text = 'group' AND pd.in_group_scope)
   OR ($5::text = 'team' AND pd.in_team_scope)
 )`
];
```
But we don't select `is_member` in final; we can either select it too or use `EXISTS` subquery in predicate. We can select `pd.is_member` and use in predicate. I omitted it in final SELECT. Add `pd.is_member` to final SELECT and row type hidden. Or use subquery. Let's add `pd.is_member AS is_member` in final SELECT and use `pd.is_member` in predicate.
Final select add `pd.is_member`. Type row includes `is_member: boolean` hidden. Good.

Then final SQL:
```
const sql = `${PROJECT_LIST_SQL} WHERE ${predicates.join(' AND ')} ORDER BY pd.created_at DESC, pd.id DESC`;
```
`predicates` includes status/keyword if added.
Initial where always. Good.

Need if no filters:
`WHERE pd.deleted_at IS NULL AND (...)`.

Potential issue `pd.deleted_at IS NULL` works while final SELECT `pd.deleted_at` included. Good.

Params initial:
`[userId, groupIds, teamIds, isGlobalManager, maxScope]`. The first predicate uses $4. $5. Good.

Notice `PROJECT_LIST_SQL` uses `$1` userId in inner; same as predicate $1 in outer. So same parameter used in two places, both bigint. Fine. `$2` groupIds in inner only; `$3`. Good.

Need `status` filter after params:
```
if (filter.status) { params.push(filter.status); predicates.push(`pd.status = $${params.length}::text`); }
```
Use `::text` to avoid type? `pd.status` text, param unknown can infer text. Fine. Could just `= $$`.
Keyword:
```
params.push(`%${escapeLike(filter.keyword)}%`);
predicates.push(`(pd.name LIKE $${params.length} OR pd.code LIKE $${params.length})`);
```
`LIKE` with param string. Good.

Need `escapeLike` ensure backslash escaping. In TS:
```
private escapeLike(value: string): string {
 return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}
```
Regex character class `[\\%_]` matches backslash, percent, underscore. Replacement `\\${match}` yields backslash + matched. Good.

Potential issue if LIKE parameter includes backslash at end; pg defaults escape? okay.

Now `findDetail` SQL. Could be similar but static. Let's craft:
```
const PROJECT_DETAIL_SQL = `
SELECT
 p.id, p.code, p.name, p.description, p.difficulty, p.priority, p.status,
 p.pm_id, pmu.display_name AS pm_name,
 p.deliverables,
 p.paused_at,
 p.created_at,
 p.deleted_at,
 EXISTS (...) AS is_member,
 (SELECT pm.member_role ...) AS member_role,
 (...) in_group_scope,
 (...) in_team_scope,
 COALESCE(m.member_count,0)::int AS member_count,
 COALESCE(ts.task_total,0)...,
 COALESCE(ts.progress,0)...
 ts.plan_start, ts.plan_end
FROM project p
JOIN app_user pmu...
LEFT JOIN LATERAL ...
LEFT JOIN LATERAL ...
WHERE p.id = $1
`;
```
Params `[projectId, userId, groupIds, teamIds]`. Here `$1` project id, `$2` user id, `$3` group ids, `$4` team ids.
Need use `$1::bigint` maybe? p.id bigint; fine. `$2` used user id. Good.

`findAccessRow` SQL:
```
SELECT
 p.pm_id,
 p.deleted_at IS NOT NULL AS deleted,
 (SELECT pm.member_role ...) AS member_role,
 (p.pm_id = ANY($3::bigint[]) OR EXISTS (...ANY($3::bigint[]))) AS in_group_scope,
 (p.pm_id = ANY($4::bigint[]) OR EXISTS (...ANY($4::bigint[]))) AS in_team_scope
FROM project p
WHERE p.id = $1
```
Params `[projectId, userId, groupIds, teamIds]`.

`listMembers` SQL:
Need return PM + members sorted by user_id ascending. Members elements each must have `is_pm` boolean. Need PM member_role from project_member if exists else 'member'. Open task count for that user in project status not in cancelled, accepted, closed.

We need include PM always. We can use CTE:
```
SELECT
  u.id AS user_id,
  u.display_name,
  COALESCE(pm.member_role, 'member') AS member_role,
  (u.id = p.pm_id) AS is_pm,
  COUNT(t.id) FILTER (WHERE t.status NOT IN ('cancelled','accepted','closed'))::int AS open_task_count
FROM project p
JOIN app_user pmu ON pmu.id = p.pm_id
LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = u.id ??? 
...
```
Could start from distinct user set:
```
WITH project_users AS (
 SELECT p.pm_id AS user_id, true AS is_pm FROM project p WHERE p.id=$1
 UNION
 SELECT pm.user_id, (pm.user_id = p2.pm_id) AS is_pm? Hmm duplicate PM maybe.
)
```
Simpler:
Use `SELECT u.id ... FROM (SELECT pm_id ... UNION ALL SELECT user_id ...)`. Need project_member may include PM. We want one row per user, with is_pm based on pm id. We can:
```
SELECT
  u.id AS user_id,
  u.display_name,
  COALESCE(role.member_role, 'member') AS member_role,
  p.pm_id = u.id AS is_pm,
  COUNT(t.id) FILTER (WHERE t.status NOT IN ('cancelled','accepted','closed'))::int AS open_task_count
FROM (
  SELECT p.pm_id AS user_id
    FROM project p
   WHERE p.id = $1
  UNION
  SELECT pm.user_id
    FROM project_member pm
   WHERE pm.project_id = $1
) users
JOIN app_user u ON u.id = users.user_id
CROSS JOIN project p  -- one row; p.id=$1. But cross join with p okay. Need left join project_member role.
LEFT JOIN project_member role ON role.project_id = p.id AND role.user_id = u.id
LEFT JOIN task t ON t.project_id = p.id AND t.owner_id = u.id
WHERE p.id = $1
GROUP BY u.id, u.display_name, role.member_role, p.pm_id
ORDER BY u.id
```
Potential duplicate `CROSS JOIN project p` and `WHERE p.id=$1`, if subquery `users` already ensures project. Fine. But if project id invalid, no users rows and zero. Good.
Could instead:
```
FROM (SELECT pm_id AS user_id... ) users
JOIN app_user u...
JOIN project p ON p.id=$1
LEFT JOIN project_member role ...
...
GROUP BY...
```
`JOIN project p ON p.id=$1` okay.
Member role: For PM not in project_member, role.member_role null -> COALESCE 'member'. For PM in project_member with observer? Spec says PM member_role takes project_member.member_role? In 6.7 says PM member_role 取 project_member.member_role（PM 可能不在 project_member 表中，此时 member_role 取 'member'）. So if PM is an observer? odd but use project_member role. Our COALESCE does. Good.
`is_pm`: `p.pm_id = u.id`.
`open_task_count`: task owner? "该成员在本项目" likely task.owner_id = user. Yes.
Group by `role.member_role` when left join may conflict no. Good.
Need type `member_role` maybe null? COALESCE ensures string.
`is_pm` boolean.

Order by user_id. Spec says members sorted by user_id ascending. Good.

Potential issue `COUNT(t.id)` counts tasks if task owner match. If no tasks, 0. Count filter includes null? fine.

Now service detail `members` will include PM eA and eB, eC. eA open tasks maybe P1's 3 tasks owned by eA? We'll set owner eA for tasks, so open_task_count counts active only? For case 12, not assert open counts. Fine. But if we set owner eA, active task status active -> open, accepted/cancelled excluded. open_task_count 1. fine. eB/eC 0.

Need `ProjectMemberRow` type.

Now `ProjectSummaryRow` includes `deleted_at` and `is_member`. For detail, not necessary but consistent. We'll include. But `ProjectDetailRow` extends and `created_at` already. Good.

Need service `accessForRow` maps `deleted_at !== null`. Row from detail could deleted. Good.

Potential issue list SQL `member_role` subquery returns text maybe. Good.

Need `can_manage` for list row: service maps. For PM `can_manage true`. For group scope false.

Need `show_points` only detail.

Now module:
```
import { Module } from '@nestjs/common';
import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
 imports: [DbModule],
 controllers: [ProjectsController],
 providers: [ProjectsService, ProjectsRepository, { provide: Clock, useValue: clock }],
})
export class ProjectsModule {}
```
Does `Clock` exported as value? `import { Clock, clock } from '../../common/clock';` yes signature `export { Clock, clock }`. Good.

Need `PermissionService` available. RbacModule global. But check if `DbModule` global? DbModule maybe global? Signature says global? `db.module` says global module. In work-types imports both DbModule and AuditModule anyway. We import DbModule. Fine.

App module:
Add import and array. Need ensure alphabetical placement. We'll add after PointsModule? Projects before Profile? Let's place `ProjectsModule` after `PointsModule`. import after Plans? Use format.

Now tests: Need robust. Let's write full test file.

BeforeAll:
```
db = await createTestDatabase();
app = await createTestApp({ databaseUrl: db.url });
fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

await seedPermissions();
const bossRole = await seedRole('prj_boss','all');
...
await grant(bossRole,'*');
await grant(bossRole,'project.view');
await grant(bossRole,'project.edit');
...
const groupUnitId = await insertOrgUnit('group1','group');
bossId = await insertUser('prj_boss',bossRole,null);
managerId...
groupLeaderId = await insertUser('prj_group_leader',groupLeaderRole,groupUnitId);
eAId = await insertUser('prj_engineer_a',engineerRole,groupUnitId);
eBId = await insertUser('prj_engineer_b',engineerRole,groupUnitId);
eCId = await insertUser('prj_engineer_c',engineerRole,null);
eDId = await insertUser('prj_engineer_d',engineerRole,null);
salesId = await insertUser('prj_sales',salesRole,null);
otherPmId = await insertUser('prj_other_pm',engineerRole,null);

periodId = await ensurePeriod();
p1 = await insertProject({code:'PRJ-001',name:'研发工作台',description:'研发工作台项目',status:'active',pmId:eAId,createdBy:eAId,deletedAt:null});
...
p4 = await insertProject({code:'PRJ-004',name:'进度项目',description:'进度项目',status:'completed',pmId:eAId,...});
await insertMember(p1,eBId,'member'); await insertMember(p1,eCId,'observer');

await insertTask({projectId:p1,taskNo:'T-P1-001',title:'已验收任务',ownerId:eAId,fixedPoints:20,status:'accepted',progress:0});
await insertTask({...active 10 progress50});
await insertTask({...cancelled 5});
...
```
Need P2 pm=otherPmId; createdBy=otherPmId. P2 status paused.
P3 deleted pm=eAId.
P4 status completed.

Need ensure P4 tasks have status accepted, active, cancelled, rejected. `task status cancelled` allowed. Good.

Need perhaps task `task_no` max varchar32. Use.

Need helper `insertProject` accepts `status`. Use JSON deliverables maybe `[{text:'需求文档', done:true}]`. For P4 maybe '[]'. detail tests not assert. fine.

Potential issue project code varchar 32. Good.

Need `insertOrgUnit`:
```
INSERT INTO org_unit (type,name,parent_id,leader_user_id) VALUES ($1,$2,null,null) RETURNING id
```
type 'group'. Could name '项目测试组'.

Need `ensurePeriod`:
```
async function ensurePeriod(): Promise<number> {
 const existing = await db.pool.query<IdRow>(`SELECT id FROM period WHERE month=$1`,[MONTH]);
 if (existing.rows[0]) return existing.rows[0].id;
 const inserted = ...
 return inserted.rows[0]!.id;
}
```
Need note period `month` maybe column type text. Good.

Potential problem `MONTH` computed as current month; `period` table maybe unique month. fine.

Need afterAll close.

Test injection function:
```
async function inject(method,url,userId,username) {
 return fastify.inject({method,url,headers:{cookie: cookie(userId,username)}});
}
```
No payload. Use only GET.

Need case 17 invalid status: use manager or any project.view user. `GET /api/projects?status=invalid`. Since controller-level permission requires project.view; user must have it. Use eA. Response 400, code VALIDATION_FAILED. Good.
Case 18 invalid id: use eA.

Need `res.json<{ code:string; items?:...; can_manage?:...}>()` helper. We can call.

Potential issue Zod error response code might be "VALIDATION_FAILED" and status 400. Good.

Need test `eD list not contain P1`: eD may see no projects.
```
const body = res.json<{items: {id:number}[]}>(); expect(body.items.some(...)).toBe(false)
```
Could P4? eD not PM. no.

Case 3 says "eD 非成员列表不含 P1" (not asserting absence of others). Use eD.

Case 4 detail P1 404.

Case 5 eA detail P1:
```
const body=res.json<{can_manage:boolean; show_points:boolean}>(); expect(body.can_manage).toBe(true); expect(body.show_points).toBe(true)
```

Case 8 group_leader list and detail:
```
const list = await inject('GET','/api/projects',groupLeaderId,...)
expect(status 200); expect(items.some(id=p1)).toBe(true)
const detail = ...
expect(detail.can_manage false; show_points false)
```

Case 9 manager list:
`ids = body.items.map`; expect includes p1,p2; maybe p4 too no issue.

Case 10 boss same.

Case 12:
```
const detail = await inject('GET',`/api/projects/${p1}`, eAId,...)
expect status 200
const body = detail.json<{progress:number; task_total:number; task_accepted:number}>();
expect(body.progress).toBe(83); ...
```

Case 13 detail P4 71.

Case 14:
```
const body=await (manager).json<{items:{id:number,code:string}[]}>();
expect(body.items.map(id)).toEqual([p1])? maybe only P1 due keyword. Use toEqual([p1]).
```
But list sorting created_at desc. Only one result. fine.
Case 15 similar with `encodeURIComponent('研发')` in URL; Fastify inject URL can have Chinese. Use `encodeURIComponent`.
Case 16 status=active only P1.

Potential issue URL query with Chinese: `fastify.inject` may parse; use `encodeURIComponent`. Good.

Need code for status filter:
```
const res=await inject('GET',`/api/projects?status=active`, managerId,...)
```

Now D6 lint: Need no `any`. Tests can define interfaces. No unused imports. Ensure `beforeAll` long timeout 120000.

Potential lint rules: no `@ts-ignore`. no unused vars. Ensure all declared variables used. In test, `bossId` maybe used? If we assign but never use? TS noUnusedLocals maybe? If variable declared and assigned but not used could error. We need use all or omit. We'll use actual IDs in tests? BossId managerId etc used. `salesId` used. `otherPmId` used create P2. `p3` used test 11. `p4` used tests. `eCId` used member/test. `eDId` used tests. `bossId` used. `managerId` used. `groupLeaderId` used. `eAId`, `eBId` used. Good.
`periodId` local used tasks.
No unused functions? We'll define helper and use. `insertOrgUnit` used. `insertUser`, `seedRole`, `grant`, `insertPermission`, `insertProject`, `insertMember`, `insertTask`, `ensurePeriod`. Good.
`FastifyInstance` used. `IdRow` used.
`MONTH` used.

Potential issue test helper `createTestApp` type `TestInjectionResponse` has `json<T>()` returns T. Good.

Need no `new Date()` in test? We use only maybe no. For deleted_at string. MONTH uses new Date().toISOString. support test uses new Date. It's okay. But root rule says business code not directly new Date; tests can? The rule "业务代码不直接 new Date()/Date.now()" not tests. Fine.

Now check app.module imports. We'll output full file with ProjectsModule added.

Need `docs/api/paths/projects.yaml`. Ensure no tab, valid. We'll use flow style.

Need maybe openapi checker expects `operationId` unique. Fine.

Let's consider repository `findDetail` and `list` use `Queryable` parameter but service passes `DbService`. DbService implements query method with same signature, structurally compatible Queryable. Good.

Potential issue service `list` passes `this.db` (DbService) to repository method typed Queryable. Structurally yes.

Potential issue `DbService` provider is global? ProjectsModule imports DbModule but repository uses no injection of Db. Service injects DbService; DbModule exports? DbModule global? work-types imports DbModule to have provider. Good.

Potential issue `PermissionService` not available because RbacModule global imported after? It is in AppModule imports. Global modules need imported once in AppModule. It is. fine.

Potential issue router path `/projects` maybe conflicts with existing? none.

Now deeper check: list SQL `pd.member_role` type might be `string | null`. For non-member, subquery returns null. For PM, if no project_member, null; access PM checks before member, fine. For member, text. Good.

Need `in_group_scope`/`in_team_scope` if groupIds/teamIds empty. `ANY($2::bigint[])` with empty array. The parameter type might be `[]` (unknown). We cast in SQL. fine.

Need `listGroupMemberIds` query with `$1` exact constant. Query returns rows with `id` bigint -> number parser. Good.

Potential issue `DIRECT_GROUP_USER_IDS_SQL` for user with `org_unit_id` null: `COALESCE(org_unit_id,-1)`; `direct_units` includes -1; then child.parent_id = -1 none, select users org_unit_id=-1 none. Good. No rows. team query: recursive seed only if org_unit_id not null; no rows. Good.

Now service `maxDataScope(context.scopes)`. `context.scopes` is string[] maybe includes undefined? no.

Need pure function input `in_group_scope` and `in_team_scope`. But DoD maybe expects field named `in_scope`? We use two. The correction allows simplified input with `in_scope`. To be safe, maybe also include `in_scope?: boolean`? But service can pass. We don't need. If reviewer follows original spec, might look for `in_scope` field. But task says `resolveProjectAccess` can use simplified form with `in_scope`. We can define input with both `in_group_scope` and `in_team_scope`; that's a valid alternative? It says "两种写法都接受". Our approach is more precise, should pass. But concern: pure function input spec (DoD maybe) expected `in_scope:boolean`. D4 tests? They don't import pure function; integration only. D1 only file. okay.

Could define input also `in_scope?: boolean` optional and use it for group/team? Not needed. Could make our function accept `in_scope` optional:
```
in_group_scope: boolean;
in_team_scope: boolean;
```
fine.

Potential issue service `getAccess` return `{visible:false,...}` for missing project. DoD maybe tests? No. fine.

Now compile and lint concerns:
- TypeScript no `@Injectable` imported? yes.
- `clock` imported from common/clock. Path `../../common/clock` index exists. Good.
- `ZodValidationPipe` import path matches.
- `AppError` import path. Good.
- Use `z.coerce.number()` from Zod 3.25, okay.
- `ProjectStatusSchema.optional()` on enum; type infer okay.

Potential issue `keyword` query parameter comes as string | undefined. `z.string().max(100).optional()` works.
- `z.coerce.number().int().positive()` for param string; if undefined? param required. Good.

Need `ProjectListQuery` type exported. No `z.infer` with zod.preprocess? no.

Now consider pg query typing: `q.query<ProjectSummaryRow>(sql, params)` where `params` is `unknown[]`; okay.

Need dynamic SQL build uses `params.length` inside method. But we added initial params as array; use `params.push`. Good.

Potential issue first predicate includes `pd.is_member` but final SELECT didn't include until we add. Good.

Let's ensure list SQL final select includes `pd.is_member`. We'll do.

Potential issue `PROJECT_LIST_SQL` contains placeholders $1-$5, while dynamic WHERE appends with `$${params.length}`. Good.

Potential issue `filter.keyword` could be `undefined`, check:
```
const params: unknown[] = [...]
const predicates = [...]
if (filter.status) ...
if (filter.keyword) ...
```
`filter.keyword` maybe empty string; skip if `filter.keyword.trim() === ''`? Spec empty string not add. Do:
```
if (filter.keyword !== undefined && filter.keyword !== '') {
 const keyword = filter.keyword.trim();
 if (keyword !== '') { ... }
}
```
But `LIKE` case-sensitive; maybe use original trimmed. Fine.
Need `escapeLike` private static? method.

Potential issue `status` filter type maybe `ProjectStatus | undefined`, but `if (filter.status)` false if status empty? enum no empty. fine.

Need `project_status` check not in SQL? Zod and DB check. good.

Now detail SQL with `p.deliverables` jsonb returned as array. Fine.

Potential issue `p.paused_at` timestamptz -> Date. If `null`, pg returns null. Good.
`created_at` Date.

Now `listMembers` SQL: Let's ensure `GROUP BY u.id, u.display_name, role.member_role, p.pm_id` with left join role. If duplicate role? one per user due project_member PK. fine.
`COUNT(t.id) FILTER ...`: `t.id` could be null, filter excludes null. Good.
`ORDER BY u.id`.

Potential issue project p cross join with users subquery; If project has no users (pm always? pm_id not null, so at least PM), fine. `JOIN project p ON p.id = $1` after users. But if users subquery returns rows and project id invalid? would cause no rows because where? We have `WHERE p.id = $1`. Good.
Could use `CROSS JOIN project p WHERE p.id=$1`. Fine.
Let's write:
```
FROM (
 SELECT p.pm_id AS user_id FROM project p WHERE p.id=$1
 UNION
 SELECT pm.user_id FROM project_member pm WHERE pm.project_id=$1
) users
JOIN app_user u ON u.id = users.user_id
JOIN project p ON p.id = $1
LEFT JOIN project_member role ON role.project_id = p.id AND role.user_id = u.id
LEFT JOIN task t ON t.project_id = p.id AND t.owner_id = u.id
GROUP BY u.id, u.display_name, role.member_role, p.pm_id
ORDER BY u.id
```
This includes task conditions in LEFT join; count filter uses t.status. Fine. But for PM role, `role.member_role` null -> COALESCE. Good.

Potential issue `UNION` removes duplicate PM if in project_member. good.

Now project detail uses `member_count` from distinct pm+members. List uses same. Good.

Need test expects `member_count`? not asserted. Fine.

Now check `task_total` for P1 case 1: project has 3 tasks; filter status <> cancelled counts accepted and active =2; cancelled excluded. `COUNT(*) FILTER status <> 'cancelled'` = 2. good.
`task_accepted` = accepted + closed =1. good.
`progress` = 83.
P4 has 4 tasks; not cancelled = accepted, active, rejected =3 (cancelled excluded). task_accepted=1. progress 71. Good.

Need ensure `SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')` in P4 includes accepted 20 + active 10 + rejected 5 =35. Good.

Now service detail `show_points` for eA PM true.

Now test case 7 eC observer: In detail, `member_role` select `observer`. `resolveProjectAccess` member branch visible true can false show false. Good.

Now list visibility for eC observer: SQL conditions include exists member. good.

Now group leader list: group leader not global; maxScope group; SQL inner `in_group_scope` computed groupIds. groupIds includes eA/eB/groupLeader (same org_unit). For P1 pm eA in groupIds, true. Visible. For P4 pm eA also visible -> list includes P4 as well as P1. Case 8 only asserts includes P1; detail P1 can_manage false etc. Good.

Need eD list: groupIds? eD org_unit null; no scope. SQL no member/PM. maxScope self not all/group/team -> no. P4 pm eA not eD; no. good.

Now manager list SQL: isGlobalManager true -> all nondeleted. It sees P1, P2, P4. Good.

Boss wildcard: if grant star and actual. `isGlobalManager` true.

Need `sales` list: controller guard checks permission; sales no project.view. If boss wildcard grants? sales not. 403.

Potential issue AuthGuard may check `permissions.includes(required)` but our sales role has no permissions. It should throw AppError PERM_FORBIDDEN. Good.

Now `getAccess` method perhaps unused in service; but exported method. fine.

Now docs yaml: Need ensure `type: [string, 'null']` works in Redocly. Work-types uses `type: [string, 'null']`; okay.

Need `plan_start`/`plan_end`: schema type [string,'null']; format maybe date. Could add format date for non-null? In union not easy. Not necessary. Required fields includes plan_start/plan_end.
`paused_at` type [string,'null'] format date-time? Could leave. `created_at` string date-time.

Need `deliverables` required; items object with text string, done boolean.
`members` array. `open_task_count` integer minimum 0. `member_role` enum.
`can_manage`,`show_points` boolean.

Need maybe `progress` type integer `minimum:0 maximum:100`.

Now concern: openapi path file may need `components` references with proper capitalization: work-types uses `#/components/responses/BadRequest` etc. We'll use same.

Now no need to output builds.

Let's ensure no "其余不变". We output full files.

Before final, let's think about hidden pitfalls:

1. `PermissionService.getCurrentUserContext` is async. Service uses it. AuthGuard maybe already attaches permissions to request, but we use service anyway. Fine.

2. `DbService` uses `query` with `params?: readonly unknown[]`. Passing `unknown[]` okay (mutable is assignable to readonly). Good.

3. `Queryable.query` generic with `params?: readonly unknown[]`; our repository methods call q.query with arrays. fine.

4. Type of `groupIds` returned from `q.query<{id:number}>` is number[]; `ANY($2::bigint[])` accepts number[]? pg driver converts JS number array to Postgres array; parameter type cast to bigint[] but driver might send as text[] if no type. The cast in SQL helps. Good.

5. `p.pm_id = ANY($2::bigint[])` uses $2 multiple times. If groupIds array empty, pg may infer as bigint[] from cast. fine.

6. In list SQL we use `$4::boolean` and `$5::text`. pass boolean/string. good.

7. `filter.keyword` pattern uses `LIKE $n`. Parameter type may be text. good.

8. Test `inject` with Chinese URL. Need use `encodeURIComponent`. In Fastify, route query parsed. Good.

9. `seedRole` inserts `is_default true` for all roles. Maybe role table has unique default? not. support uses true all. fine.

10. `insertPermission` for `'*'` might conflict if permission code has max length? no.

11. Role_permission grant with `'*'` selecting permission id. fine.

12. `insertUser` with `org_unit_id` null for many; `app_user` FKs maybe no issue.

13. `insertProject` P3 deleted_at string. Use `'2025-01-01T00:00:00.000Z'`. good.

14. `task` insert `status` values in single quotes; pass parameter. fine.

15. `period` table maybe `month` type `varchar(7)`; MONTH `YYYY-MM`. fine.

16. `created_at` sorting: Projects inserted in order before tasks. P1 then P2... If created_at equal, order by id desc. For keyword only one. For manager list we don't assert order. fine.

17. `app_user.display_name` unique not required. fine.

18. `insertProject` descriptions in Chinese; fine.

19. E2E lint no `.only`. fine.

20. Do not import `@rdw/shared` in projects code except maybe none. fine.

21. Error code `NOT_FOUND` message: Our `AppError` second arg '项目不存在'. Good. For list no errors. For detail not found.

22. `VALIDATION_FAILED` handled by existing filter. We don't throw manually. Good.

23. `PERM_FORBIDDEN` handled by guard. no service.

24. `status`/`keyword` Zod: `keyword` is string; query parsing from Fastify may be string or array if repeated. Zod rejects array. fine.

25. `ProjectIdParamSchema` `z.coerce.number()` with `'abc'` -> `NaN` then `.int().positive()` fails. Good.

26. The global guard likely wraps in request context `runInRequestContext`. Our service calls permissionService; cache may exist. good.

27. `ProjectsModule` imports DbModule but not Rbac; injection of PermissionService may error if global module not loaded before ProjectsModule? Global module providers are available regardless import order? In Nest, global modules registered in any module are available to all providers, including modules imported later. AppModule imports RbacModule before Projects? We can order. App module currently imports Rbac near middle. We'll add Projects after Points maybe after Rbac? In AppModule imports list, RbacModule appears before roles etc. If global module must be in imports array before? Usually order not matter for global but to be safe add Projects after Rbac. We'll place Projects after Points? Hmm RbacModule is before Points. Projects after Points is after Rbac. fine.

28. Clock provider: module includes `{ provide: Clock, useValue: clock }`. Service doesn't inject but that's fine. Could trigger unused dependency? No.

29. Do we need import `AuditModule`? no.

30. Tests refer to `res.json<{items:...}>()`. Helper `json<T>()` returns T. good.

31. Test `expect(body.items.map(i=>i.id)).toEqual([p1])`. For keyword case manager sees only P1. Good.

32. Test `status=active` manager sees P1 only if P4 status completed and P2 paused. Good.

33. Test eD list body may be `{items:[]}`. No page. fine.

34. Test details response uses `statusCode 200`. good.

35. Test sales 403 code. fine.

36. Test eA detail for soft deleted P3 404. good.

37. Test invalid id `abc` route maybe Fastify param? If path `/api/projects/abc`, Nest route matches and ZodValidationPipe transforms. good.

38. We must ensure no `page`/`pageSize` in response; spec only items. We return only items. okay.

39. Openapi path file list response no page. Good.

Potential problem: `project_member` table has `joined_at timestamptz not null default now()`. Insert only project_id,user_id,member_role; defaults. fine.

Potential problem: `project` table has `description text not null default ''`; insert with ''.

Potential problem: `project` `deliverables` check array. We pass JSON array. good.

Potential problem: `task.work_type_snapshot jsonb`, with `'{}'` maybe type object. good.

Potential problem: `task.dod_snapshot jsonb`, with `'[]'`. good.

Potential problem: `task.source_id bigint` near `source_type text`? DDL order: source_type text, source_id bigint. We insert nulls. fine.

Potential problem: `task.predecessor_task_id` / lag defaults. no need.

Potential problem: `task.period_id` FK to period; period exists. good.

Potential problem: `task.owner_id` FK. eA exists. good.

Potential problem: `task.created_by` FK. eA exists. good.

Potential problem: `task.project_id` FK now references project. good.

Potential problem: `app_user.org_unit_id` FK to org_unit; set groupUnit. good.

Potential problem: `org_unit.parent_id` nullable; set null. good.

Potential problem: `group_leader` and eA/eB same org_unit, but group query `direct_units` includes me.org_unit and child units with parent_id=me.org_unit. If me.org_unit is groupUnit, and child units parent_id=groupUnit none. Users with org_unit_id=groupUnit included. Good.

Potential problem: eC/eD org_unit null. fine.

Potential problem: `TEAM_USER_IDS_SQL` for manager not used due global. For any team scope (none in tests). fine.

Potential problem: `maxDataScope` returns related if scopes array includes related. For non-global user with project.view and related scope would not see projects. Matches spec? It says group or team, all; related no. fine.

Potential problem: `in_group_scope`/`in_team_scope` computed for detail even if current user no org, arrays empty. fine.

Potential problem: `can_manage` for PM true. Good.

Potential problem: `show_points` for PM true even if member_role maybe observer? PM branch first. good.

Potential problem: `resolveProjectAccess` global project.edit returns true even if deleted? We check deleted first. good.

Potential problem: "全局管理 = 拥有 project.edit 权限（BOSS、经理）。全局管理者能看到所有未删除项目。" Our hasPermission(project.edit) and wildcard. good.

Now let's maybe add `in_scope` single field to access input? To align correction, maybe define:
```
in_scope?: boolean;
```
But service passes two. Reviewer might wonder. Could define both `in_group_scope` and `in_team_scope` required. This is more correct. Should be accepted. We can mention in concerns? Maybe not. But if spec's D2 checks "按规格 6.2 与第 10 节", our implementation follows.

Need ensure `ProjectAccessInput` field `deleted` boolean, not `deleted_at`; in service `get` pass `row.deleted_at !== null`. Good.

Need maybe `scopes` input could be readonly? no.

Now let's build exact files.

First JSON meta with status DONE. concerns mention not complete item? self_review: "DoD D1-D6 自查通过." But before running tests we can't claim. Still self_review says "代码符合，测试未实际运行，预期通过". The instructions ask self_review. We can say "按 DoD 逐条自查：六文件+注册/装饰器/契约/18用例/进度算例/范围过滤在SQL中实现，未运行测试". status DONE_WITH_CONCERNS? We haven't run. Usually output status DONE if implemented. We can mention no actual run. But "没有对应测试或检查结果的结论，不要写成已完成". Our self_review should not say "已完成" without test. We can status DONE_WITH_CONCERNS, concerns "未在本地运行四项检查，基于签名实现". However if we return DONE_WITH_CONCERNS, still output files. Fine. But maybe runner expects DONE. The instruction says not pretend completed. We did not run. Use DONE_WITH_CONCERNS. But "status" maybe needs one of; DONE_WITH_CONCERNS valid. We'll output DONE_WITH_CONCERNS, concerns include "尚未运行四项检查；纯函数输入使用 in_group_scope/in_team_scope 两字段".

Need files list.

Let's produce JSON then file blocks.

Before final, write each file mentally.

Let's craft repository file fully.

`projects.repository.ts`:

```
import { Injectable } from '@nestjs/common';
import type { Queryable } from '../../db/types';
import type { ProjectMemberRole } from './project-access';
import type { ProjectStatus } from './projects.dto';

const DIRECT_GROUP_USER_IDS_SQL = `...`;
const TEAM_USER_IDS_SQL = `...`;

export const DIRECT_GROUP_USER_IDS_SQL_EXPORT = DIRECT_GROUP_USER_IDS_SQL;? No need.

export interface ProjectSummaryRow { ... }
export interface ProjectDetailRow extends ProjectSummaryRow { ... }
export interface ProjectAccessRow { ... }
export interface ProjectMemberRow { ... }
export interface ProjectListInput { userId: number; isGlobalManager: boolean; maxScope: string; }
export interface ProjectListFilter { status?: ProjectStatus; keyword?: string; }

@Injectable()
export class ProjectsRepository {
 async list(q, input, filter): Promise<ProjectSummaryRow[]> { 
   const groupIds = await this.listGroupMemberIds(q,input.userId);
   const teamIds = await this.listTeamMemberIds(q,input.userId);
   const params: unknown[] = [input.userId, groupIds, teamIds, input.isGlobalManager, input.maxScope];
   const predicates = [
     'pd.deleted_at IS NULL',
     `(
        $4::boolean
        OR pd.pm_id = $1
        OR pd.is_member
        OR $5::text = 'all'
        OR ($5::text = 'group' AND pd.in_group_scope)
        OR ($5::text = 'team' AND pd.in_team_scope)
      )`,
   ];
   if (filter.status) { params.push(filter.status); predicates.push(`pd.status = $${params.length}`); }
   if (filter.keyword !== undefined && filter.keyword.trim() !== '') {
     const keyword = this.escapeLike(filter.keyword.trim());
     params.push(`%${keyword}%`);
     predicates.push(`(pd.name LIKE $${params.length} OR pd.code LIKE $${params.length})`);
   }
   const sql = `${PROJECT_LIST_SQL} WHERE ${predicates.join(' AND ')} ORDER BY pd.created_at DESC, pd.id DESC`;
   const result = await q.query<ProjectSummaryRow>(sql, params);
   return result.rows;
 }
 async findDetail(q, projectId, userId): Promise<ProjectDetailRow | null> { ... }
 async findAccessRow(...)...
 async listMembers(...)...
 private async listGroupMemberIds...
 private async listTeamMemberIds...
 private escapeLike...
}
```

Need `filter.keyword.trim()` maybe keyword could be non-string? typed string. okay.

`PROJECT_LIST_SQL` final SELECT include `pd.is_member`.

Define `PROJECT_LIST_SQL` as constant above class after interfaces.

Need `ProjectSummaryRow` includes `is_member: boolean; deleted_at: Date | null; created_at: Date; member_role: ProjectMemberRole | null; in_group_scope:boolean; in_team_scope:boolean`.
Need `ProjectDetailRow` includes `deliverables: ProjectDeliverable[]; paused_at: Date|null;` and inherited created_at etc.
Define `export interface ProjectDeliverable { text: string; done: boolean; }`.

`ProjectAccessRow` includes `deleted: boolean` not `deleted_at`.

`ProjectMemberRow` fields.

Let's ensure SQL `COALESCE(ts.task_accepted,0)::int` when ts.task_accepted is count bigint? `COUNT(*) FILTER` returns bigint. Cast int. Good. `COALESCE(m.member_count,0)::int` already cast inside lateral to int. Could simplify. fine.

`COUNT(*) FILTER ...::int` syntax: `COUNT(*) FILTER (...)::int` applies cast to result. We wrote `COUNT(*) FILTER (...)::int AS task_total`? Need syntax: `COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int` likely parser sees `COUNT(*) FILTER (WHERE ...)::int`? `FILTER` clause follows aggregate before `::`? In PG, `count(*) FILTER (WHERE ...)` is aggregate expression, can cast with `::int`: `count(*) FILTER (WHERE ...)::int`. We wrote in list `COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total`. That should be valid. In detail same.
But let's verify: PostgreSQL grammar `count(*) FILTER (WHERE ...)` then type cast postfix. Yes.

For member_count `COUNT(DISTINCT t.user_id)::int` inside lateral, then `COALESCE(m.member_count,0)::int` redundant. Fine.

For progress `COALESCE(ROUND(...)::int,0)`, good. For `ROUND(...)::int` type numeric -> int.

`SUM((CASE...) * t.fixed_points)` might return numeric. Good.

Potential issue `SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')` uses `FILTER` after sum; valid.

Need `MIN(t.start_date) FILTER (...) AS plan_start`, `MAX` same. Date returns string via parser. Good.

Now detail SQL `p.deliverables` and `p.paused_at`, `p.created_at`. Need `p.created_at` selected. `ProjectSummaryRow` already.

`findAccessRow` SQL alias:
```
SELECT p.pm_id,
       p.deleted_at IS NOT NULL AS deleted,
       (... ) AS member_role,
       (...) AS in_group_scope,
       (...) AS in_team_scope
FROM project p WHERE p.id=$1
```
No join pmu. Good.

`listMembers` SQL as above.

Now controller and service.

Now tests. Let's write full test with helpers.

Potential issue in test `seedRole` for boss default `is_default true` multiple roles all default true. Is role table `is_default boolean not null` maybe no unique. support does same. Good.

Potential issue `grant` can grant code `'*'`. fine.

Need insert permissions before roles:
```
for (const code of ['project.view','project.create','project.edit','project.delete','*']) {
 await db.pool.query(`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,[code]);
}
```
Use `ON CONFLICT (code)` requires unique constraint on code; likely. support uses. good.

Potential issue `permission` table maybe has required `description`? support inserts only code, so okay.

Need `insertUser` `org_unit_id` param type: if pass null, SQL `$4::bigint`? We can use placeholder directly:
```
VALUES ($1,$1,'hash','active',$2,0,$3::bigint)
```
But if `$3` is null, `$3::bigint` works? cast null to bigint. yes. Use `$3::bigint`.
Need `token_version` pass 0; okay.

`insertOrgUnit`:
```
INSERT INTO org_unit (type,name,parent_id,leader_user_id) VALUES ($1,$2,NULL,NULL) RETURNING id
```
`type` param maybe text. Good.

`insertProject`:
Need no `$3::text` for description? literal? Use params:
```
VALUES ($1,$2,$3,'M','P2',$4::text,$5::bigint,$6::jsonb,NULL,$7::bigint,$8::timestamptz)
```
`description` $3.
`status` $4.
`pm_id` $5.
`deliverables` $6.
`created_by` $7.
`deleted_at` $8.
Good.
`deletedAt` value `string | null`; pass `null` or ISO. `::timestamptz` okay.

`insertMember`:
```
INSERT INTO project_member (project_id,user_id,member_role) VALUES ($1::bigint,$2::bigint,$3::text)
```

`insertTask`:
Use parameters with casts as above. Need `progress` integer cast. `task_no` string $1, title $2. `owner_id` $3::bigint, project_id $4::bigint, fixed_points $5::numeric, status $6::text, progress $7::int, created_by $8::bigint, period_id $9::bigint.
Need `start_date`/`due_date` literals. Good.

Potential issue `task_no` max length; use `T-${projectId}-${fixedPoints}-${status}` could exceed? e.g. T-1-20-accepted length around 13, fine. But duplicate if same project/points/status? We only insert distinct statuses; if two same fixed/status no. Could add index suffix. Use `T-${projectId}-${Math.random().toString(36).slice(2,8)}` but random in tests okay but not deterministic; better unique with sequence `T-${projectId}-${status}-${fixedPoints}` and each unique. For P4 accepted/active/rejected/cancelled unique statuses; P1 accepted/active/cancelled. no duplicates. Use `T-${projectId}-${status}-${fixedPoints}`; "T-4-active-10" length 14. fine.
Title `任务-${projectId}-${status}`.
Need projectId number. fine.

`insertTask` returns maybe not used.

Now test cases code.

Let's write `getIdList` perhaps no.

AfterAll `await app?.close(); await db?.drop();`.

Now openapi file. Need no anchors inside openapi yaml that cause duplicate key? We'll avoid anchor complexity by duplication. But list item can anchor for maybe not used. Could still use anchor for list items. We'll define anchor `&project_summary`. Detail duplicate. Fine.

Need in detail `properties` maybe copy. Could use YAML anchor to reduce? Not necessary. We'll output comprehensive.

Potential issue `required` in OpenAPI 3.1 includes `description` maybe non-null. all summary required. Include `plan_start` and `plan_end` even nullable.

Now concern about `created_at` and `paused_at` in detail schema: `paused_at` type `[string, 'null']` format date-time? We can set `format: date-time` alongside type union maybe Redocly accepts. Work-types did description type [string,'null'] no format. fine.
`created_at` type string format date-time.

Now, `projects.yaml` references `#/components/responses/NotFound`. Should exist. Work-types uses. good.

Now, path file list `GET /projects`: Does `check-openapi-routes.mjs` expect operationId maybe `listProjects` consistent with convention? No unique requirement.

Now app.module: Need full file same as provided plus import and array. We'll output.

Let's think about `AuthGuard` and `@RequirePerm('project.view')`: controller-level. Does class-level decorator apply to methods? yes.

Now possible issue `ZodValidationPipe` for query transforms and returns object. Good.

Potential issue `FastifyRequest` `@Req` user property type from augmentation. We define AuthedRequest intersection. It may not be exactly but TypeScript okay.

Now if `AuthGuard` attaches `request.user`: maybe shape SafeUser (id, username, displayName, mustChangePassword). Our type `{ user: { id: number }}` okay.

Now service and repository need no `Clock` injection in service; module still provides. Fine.

Potential issue no `@Public` or `@RequirePerm` on methods? Class-level applies. Good.

Now let's carefully prepare file content to avoid syntax errors.

Repository list SQL: In template literal, `${}` only for params appended later, no interpolation inside constant except none. Good.

Let's write constants with backticks and indentation. Postgres can parse leading whitespace.

Potential issue `EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = ANY($2::bigint[]))` within list SQL. The `$2::bigint[]` syntax in a nested subquery with same param number is fine. But PostgreSQL's parameter type inference: `ANY($2::bigint[])` cast. good.

Now dynamic predicates initially all strings. Using `params.length` after pushing status. If status is `undefined`, no push. If keyword push. Good.

Now `filter.status` type `ProjectStatus | undefined`; `params.push(filter.status)` where param is string. fine.

Potential issue `filter.keyword.trim()` if keyword is a string with only whitespace; we skip. Good.

Now `escapeLike` returns string, then `params.push(\`%${keyword}%\`)`. good.

Now `listMembers` SQL `FROM ( SELECT p.pm_id ... ) users` alias `users`, then `JOIN project p ON p.id = $1`. But `$1` also used inside subquery. Same param number used in subquery and outer, both bigint; PostgreSQL allows same parameter referenced in multiple subqueries? It should, because parameter is globally scoped. However there is a known issue "inconsistent types deduced" not if same type. Good.
But subquery `SELECT p.pm_id AS user_id FROM project p WHERE p.id=$1` and `SELECT pm.user_id FROM project_member pm WHERE pm.project_id=$1` both use $1 with bigint columns. Then outer `JOIN project p ON p.id = $1` also bigint. consistent.
Need `JOIN app_user u ON u.id = users.user_id` (both bigint). no params.
`LEFT JOIN task t ...` no params.
`GROUP BY u.id, u.display_name, role.member_role, p.pm_id`.
Could `role.member_role` be null in group by; fine.
`COALESCE(role.member_role, 'member') AS member_role`.
`(p.pm_id = u.id) AS is_pm`.
`COUNT(t.id) FILTER (WHERE t.status NOT IN ('cancelled','accepted','closed'))::int AS open_task_count`.

Now `ProjectMemberRow` type defines `member_role: string`. `open_task_count: number`.

Need `findDetail` query returns `member_role` column; type `ProjectMemberRole | null`.

Now app module import list: add `import { ProjectsModule } from './modules/projects/projects.module';` near other modules. Add `ProjectsModule,` in imports after `PointsModule` maybe.

Now test `insertUser` with `orgUnitId` param named maybe string? use number|null.
```
async function insertUser(username:string, roleId:number, orgUnitId:number|null): Promise<number> {
 const result = await db.pool.query<IdRow>(
  `INSERT INTO app_user ... VALUES ($1,$1,'hash','active',$2,0,$3::bigint) RETURNING id`,
  [username, roleId, orgUnitId],
 );
 ...
}
```
Need if `orgUnitId` null pass `null`. good.
No user_role insert duplicate? fine.

`insertProject` uses `createdBy` number, `deletedAt: string | null`.
`insertMember`.
`insertTask` maybe `taskNo` length. Let's set:
```
const taskNo = `T-${projectId}-${status}-${fixedPoints}`;
```
Status can `accepted` etc; uppercase? table lower, okay. Unique.
`title` Chinese maybe `任务 ${projectId}-${status}`. fine.
`progress` in task helper can accept 0 for accepted, 50 for active, 0 rejected/cancelled. pass.

Now test beforeAll:
```
const ENGINEER = 'prj_engineer'; roles code same maybe seedRole code 'prj_engineer'. insert users with prefix.
```
Need `seedRole` `scope` param type string; if `group` etc. good.

Grant loop:
```
for (const role of [
 {roleId: managerRole, codes:['project.view','project.create','project.edit','project.delete']},
 ...
]) ...
```
Could write explicit.

Need `groupLeaderRole` code maybe `prj_group_leader`. Grant project.view.
`engineerRole` grant project.view.
`salesRole` no grant.

Need maybe insert `project.view` role permission for boss and actual. fine.

Now test note: `manager` has `project.view` and edit. Good.

Now route inject helper:
```
async function inject(method: 'GET', url: string, userId: number, username: string) {
 return fastify.inject({method,url,headers:{cookie:cookie(userId,username)}});
}
```
No payload.

Now case 14/15:
```
const keywordRes = await inject('GET', `/api/projects?keyword=${encodeURIComponent('PRJ-001')}`, managerId,'prj_manager');
...
```
username string. Good.

Now if `res.json()` can only call once; fine.

Potential issue `res.json<...>()` on Error 403 body also object. We call code. fine.

Now test `project-status` invalid:
```
const res = await inject('GET', '/api/projects?status=invalid', eAId, 'prj_engineer_a');
expect(res.statusCode).toBe(400);
expect(res.json<{code:string}>().code).toBe('VALIDATION_FAILED');
```

Now test eD list:
```
const res = await inject('GET', '/api/projects', eDId, 'prj_engineer_d');
expect(res.statusCode).toBe(200);
const body = res.json<{items:Array<{id:number}>}>();
expect(body.items.some(item => item.id === p1)).toBe(false);
```

Now manager list:
```
const res = await inject('GET', '/api/projects', managerId, 'prj_manager');
const ids = res.json<{items:Array<{id:number}>}>().items.map(i=>i.id);
expect(ids).toContain(p1);
expect(ids).toContain(p2);
```

Case 8 group list:
```
const ids = ... ; expect(ids).toContain(p1);
```
Will group list include P1? yes. Need group_leader has project.view; maxScope group. Good.

Potential issue group_leader user org_unit same group. But `DIRECT_GROUP_USER_IDS_SQL` includes the group and child units, not parent. So includes all users in same group. eA/eB same group. Good.

Need maybe eA as PM and eB member; group contains both. no issue.

Now case 11 soft deleted P3 using eA:
```
const res = await inject('GET',`/api/projects/${p3}`, eAId,...)
expect 404 code NOT_FOUND.
```

Potential issue P3 code unique 'PRJ-003'.

Now progress tasks P4:
```
await insertTask(p4, eAId, 20,'accepted',0);
...
```
Need function `insertTask(projectId, ownerId, fixedPoints, status, progress)`.
Inside generate taskNo unique.

Let's write helper:
```
async function insertTask(projectId: number, ownerId: number, fixedPoints: number, status: string, progress: number): Promise<void> {
 await db.pool.query(
  `INSERT INTO task (...) VALUES (...)`,
  [`T-${projectId}-${status}-${fixedPoints}`, `任务 ${projectId}-${status}`, ownerId, projectId, fixedPoints, status, progress, ownerId, periodId],
 );
}
```
But `periodId` variable within beforeAll scope accessible. Helper defined outside can reference global `periodId` declared top. yes. Need declare `let periodId!: number;`. Good.
SQL:
```
VALUES ($1,$2,$3::bigint,$4::bigint,'A','DEV','{}'::jsonb,$5::numeric,'P2',$6::text,'2025-01-01','2025-01-31',0.5,$7::int,'[]'::jsonb,false,false,NULL,NULL,$8::bigint,$9::bigint)
```
Wait columns 21. Let's map:
1 task_no $1
2 title $2
3 owner_id $3
4 project_id $4
5 category literal A
6 work_type_code literal DEV
7 work_type_snapshot literal '{}'::jsonb
8 fixed_points $5
9 priority literal P2
10 status $6
11 start_date literal
12 due_date literal
13 plan_days literal 0.5
14 progress $7
15 dod_snapshot literal '[]'::jsonb
16 is_cross_month false
17 is_sampled false
18 source_type NULL
19 source_id NULL
20 created_by $8
21 period_id $9
Yes.

Need `progress` type number; `$7::int`.

Now P1 tasks: status accepted, active, cancelled. P4: accepted, active, cancelled, rejected. Use owner eA.

Now all tests inserted after P2/P3/P4? Project P4 created before tasks. fine.

Potential issue case 12 tasks in P1; P1 also has member eB/eC. Fine.

Now `beforeAll` timeout 120000. Good.

Potential issue `role` table has `is_default` maybe multiple true but no unique. support already uses true for all test roles. fine.

Now let's check `closing` after all. Good.

Now output full files.

Let's craft project-access.ts content carefully.

Potential type guard `ProjectScope` maybe exported, but service imports `maxDataScope` only. Repository uses `ProjectMemberRole`. Good.

`maxDataScope`:
```
export function maxDataScope(scopes: readonly string[]): ProjectScope {
 let max: ProjectScope = 'self';
 for (const scope of scopes) {
   if (isProjectScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[max]) max = scope;
 }
 return max;
}
```
Avoid reduce complexity. Good.
`hasPermission` accepts readonly string[]? Service context permissions is string[]; okay. Could use `readonly string[]` for compatibility. `ProjectAccessInput.permissions: string[]` maybe. fine.

`resolveProjectAccess` uses `input.permissions.includes('*')` via helper.

Now `projects.dto.ts`:
`ProjectStatus` type maybe exported. Repository imports. Good.

Now `projects.service.ts`:
Need import `ProjectSummaryRow` and `ProjectDetailRow` types. `ProjectDetailRow` maybe unused explicitly? We use in findDetail return inferred. Could import only `ProjectSummaryRow, ProjectDetailRow` if type annotation? In get we call `const row = await this.repository.findDetail`; type inferred, no need `ProjectDetailRow`. But importing type unused triggers noUnusedLocals? Type imports can be unused and lint? TS noUnusedLocals flags unused imports. Avoid unused. Import only `ProjectSummaryRow`? `toSummary` uses `ProjectSummaryRow`. `ProjectDetailRow` not needed. Good.
`ProjectAccessResult` used for getAccess return type. import.
`ProjectListQuery` type used in list param.
`maxDataScope, resolveProjectAccess, hasPermission, ProjectAccessResult`. `maxDataScope` used.
`ProjectMemberRole` not needed.

Service:
```
async list(actorId: number, query: ProjectListQuery) {
 const context = await this.permissionService.getCurrentUserContext(actorId);
 const isGlobalManager = hasPermission(context.permissions, 'project.edit');
 const maxScope = maxDataScope(context.scopes);
 const rows = await this.repository.list(this.db, { userId: actorId, isGlobalManager, maxScope }, { status: query.status, keyword: query.keyword });
 return { items: rows.map((row) => this.toSummary(row, this.accessForRow(actorId, context.permissions, context.scopes, row).can_manage)) };
}
```
`this.repository.list` argument order. We'll define. `query.status` type `ProjectStatus | undefined`, repository filter expects `status?: ProjectStatus`. good.
Potential issue `context.scopes` type string[]; maxDataScope accepts readonly string[]. fine.

```
async get(actorId, projectId) {
 const context=...
 const row=await this.repository.findDetail(this.db, projectId, actorId);
 if (!row) throw new AppError('NOT_FOUND','项目不存在');
 const access = this.accessForRow(actorId, context.permissions, context.scopes, row);
 if (!access.visible) throw ...
 const members = await this.repository.listMembers(this.db, projectId);
 return { ...this.toSummary(row, access.can_manage), deliverables: row.deliverables, paused_at: row.paused_at, created_at: row.created_at, show_points: access.show_points, members };
}
```
`row` is ProjectDetailRow extends ProjectSummaryRow; `accessForRow` accepts ProjectSummaryRow. Fine.
`getAccess`:
```
async getAccess(userId,projectId): Promise<ProjectAccessResult> {
 const context=...
 const row=await this.repository.findAccessRow(this.db,projectId,userId);
 if (!row) return {visible:false,can_manage:false,show_points:false};
 return resolveProjectAccess({ userId, permissions: context.permissions, scopes: context.scopes, pm_id: row.pm_id, deleted: row.deleted, member_role: row.member_role, in_group_scope: row.in_group_scope, in_team_scope: row.in_team_scope });
}
```
Need `ProjectAccessResult` visible. good.
`private accessForRow(...)` and `toSummary`. `toSummary` `canManage` boolean. Ensure no extra fields.
`toSummary`:
```
return {
 id: row.id,
 code: row.code,
 name: row.name,
 description: row.description,
 difficulty: row.difficulty,
 priority: row.priority,
 status: row.status,
 pm_id: row.pm_id,
 pm_name: row.pm_name,
 member_count: row.member_count,
 task_total: row.task_total,
 task_accepted: row.task_accepted,
 progress: row.progress,
 plan_start: row.plan_start,
 plan_end: row.plan_end,
 can_manage: canManage,
};
```
Maybe order fields as spec. Good.

Need `hasPermission` imported.

Now module. good.

Now openapi yaml. Let's draft. Need no `$ref` to `Page` etc.

Potential issue OpenAPI path file `type: [string, 'null']` Redocly supports but maybe `format` not in union. fine.

Now app.module full. Add `ProjectsModule` import after PointsModule import. In imports array after PointsModule. Need trailing comma.

Now final JSON.

Let's now compose actual content. Ensure no accidental non-LF? We'll output plain.

Need ensure files paths exactly `apps/api/src/modules/projects/projects.module.ts` etc. Use relative repo root.

Let's write.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/project-access.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.module.ts","apps/api/src/app.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-read.spec.ts"],"needs":[],"concerns":["未在本地运行 lint/typecheck/test/build，以下代码基于给定签名与规格实现，需交给流水线验证。","resolveProjectAccess 采用第 10 节允许的更精确写法 in_group_scope/in_team_scope，而非单个 in_scope。","测试中为 BOSS 同时授予 '*'、project.view、project.edit，以确保控制器守卫及业务通配符行为均覆盖。"],"self_review":"已按 DoD 逐条自查：6 个模块文件及 app.module 注册；控制器级 @RequirePerm('project.view')；可见性与 can_manage/show_points 按规格；列表过滤在 SQL 中完成；进度算例 SQL 可推导 83 与 71；契约 paths/projects.yaml 含两个路径；测试文件含第 7 节修正后的 18 个用例；未修改禁止文件。实际四查结果待流水线执行。"}
<<<FILE path="apps/api/src/modules/projects/project-access.ts">>>
export type ProjectScope = 'self' | 'group' | 'team' | 'related' | 'all';
export type ProjectMemberRole = 'member' | 'observer';

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pm_id: number;
  deleted: boolean;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

const SCOPE_RANK: Record<ProjectScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

function isProjectScope(value: string): value is ProjectScope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

export function hasPermission(
  permissions: readonly string[],
  code: string,
): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

export function maxDataScope(scopes: readonly string[]): ProjectScope {
  let max: ProjectScope = 'self';
  for (const scope of scopes) {
    if (isProjectScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[max]) {
      max = scope;
    }
  }
  return max;
}

const DENIED: ProjectAccessResult = {
  visible: false,
  can_manage: false,
  show_points: false,
};

export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  if (input.deleted) {
    return DENIED;
  }

  if (hasPermission(input.permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (input.pm_id === input.userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (input.member_role !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: input.member_role === 'member',
    };
  }

  const scope = maxDataScope(input.scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if (scope === 'group' && input.in_group_scope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  if (scope === 'team' && input.in_team_scope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return DENIED;
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
import { z } from 'zod';

export const PROJECT_STATUSES = [
  'active',
  'paused',
  'completed',
  'cancelled',
] as const;

export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ProjectListQuerySchema = z.object({
  status: ProjectStatusSchema.optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import type { ProjectMemberRole } from './project-access';
import type { ProjectStatus } from './projects.dto';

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

const PROJECT_LIST_SQL = `
WITH project_data AS (
  SELECT
    p.id,
    p.code,
    p.name,
    p.description,
    p.difficulty,
    p.priority,
    p.status,
    p.pm_id,
    pmu.display_name AS pm_name,
    p.created_at,
    p.deleted_at,
    EXISTS (
      SELECT 1
        FROM project_member pm
       WHERE pm.project_id = p.id
         AND pm.user_id = $1
    ) AS is_member,
    (
      SELECT pm2.member_role
        FROM project_member pm2
       WHERE pm2.project_id = p.id
         AND pm2.user_id = $1
    ) AS member_role,
    (
      p.pm_id = ANY($2::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmg
         WHERE pmg.project_id = p.id
           AND pmg.user_id = ANY($2::bigint[])
      )
    ) AS in_group_scope,
    (
      p.pm_id = ANY($3::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmt
         WHERE pmt.project_id = p.id
           AND pmt.user_id = ANY($3::bigint[])
      )
    ) AS in_team_scope,
    COALESCE(m.member_count, 0)::int AS member_count,
    COALESCE(ts.task_total, 0)::int AS task_total,
    COALESCE(ts.task_accepted, 0)::int AS task_accepted,
    COALESCE(ts.progress, 0)::int AS progress,
    ts.plan_start,
    ts.plan_end
  FROM project p
  JOIN app_user pmu ON pmu.id = p.pm_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT t.user_id)::int AS member_count
      FROM (
        SELECT p.pm_id AS user_id
        UNION
        SELECT pmc.user_id
          FROM project_member pmc
         WHERE pmc.project_id = p.id
      ) t
  ) m ON true
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
      COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
      COALESCE(ROUND(
        SUM(
          (CASE
             WHEN t.status IN ('accepted', 'closed') THEN 100
             WHEN t.status = 'rejected' THEN 0
             ELSE t.progress
           END) * t.fixed_points
        ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
      )::int, 0) AS progress,
      MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
      MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
    FROM task t
   WHERE t.project_id = p.id
  ) ts ON true
)
SELECT
  pd.id,
  pd.code,
  pd.name,
  pd.description,
  pd.difficulty,
  pd.priority,
  pd.status,
  pd.pm_id,
  pd.pm_name,
  pd.member_count,
  pd.task_total,
  pd.task_accepted,
  pd.progress,
  pd.plan_start,
  pd.plan_end,
  pd.created_at,
  pd.deleted_at,
  pd.member_role,
  pd.in_group_scope,
  pd.in_team_scope,
  pd.is_member
FROM project_data pd
`;

const PROJECT_DETAIL_SQL = `
SELECT
  p.id,
  p.code,
  p.name,
  p.description,
  p.difficulty,
  p.priority,
  p.status,
  p.pm_id,
  pmu.display_name AS pm_name,
  p.deliverables,
  p.paused_at,
  p.created_at,
  p.deleted_at,
  EXISTS (
    SELECT 1
      FROM project_member pm
     WHERE pm.project_id = p.id
       AND pm.user_id = $2
  ) AS is_member,
  (
    SELECT pm2.member_role
      FROM project_member pm2
     WHERE pm2.project_id = p.id
       AND pm2.user_id = $2
  ) AS member_role,
  (
    p.pm_id = ANY($3::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmg
       WHERE pmg.project_id = p.id
         AND pmg.user_id = ANY($3::bigint[])
    )
  ) AS in_group_scope,
  (
    p.pm_id = ANY($4::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmt
       WHERE pmt.project_id = p.id
         AND pmt.user_id = ANY($4::bigint[])
    )
  ) AS in_team_scope,
  COALESCE(m.member_count, 0)::int AS member_count,
  COALESCE(ts.task_total, 0)::int AS task_total,
  COALESCE(ts.task_accepted, 0)::int AS task_accepted,
  COALESCE(ts.progress, 0)::int AS progress,
  ts.plan_start,
  ts.plan_end
FROM project p
JOIN app_user pmu ON pmu.id = p.pm_id
LEFT JOIN LATERAL (
  SELECT COUNT(DISTINCT t.user_id)::int AS member_count
    FROM (
      SELECT p.pm_id AS user_id
      UNION
      SELECT pmc.user_id
        FROM project_member pmc
       WHERE pmc.project_id = p.id
    ) t
) m ON true
LEFT JOIN LATERAL (
  SELECT
    COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
    COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
    COALESCE(ROUND(
      SUM(
        (CASE
           WHEN t.status IN ('accepted', 'closed') THEN 100
           WHEN t.status = 'rejected' THEN 0
           ELSE t.progress
         END) * t.fixed_points
      ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
    )::int, 0) AS progress,
    MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
    MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
  FROM task t
 WHERE t.project_id = p.id
) ts ON true
WHERE p.id = $1
`;

const PROJECT_ACCESS_SQL = `
SELECT
  p.pm_id,
  p.deleted_at IS NOT NULL AS deleted,
  (
    SELECT pm2.member_role
      FROM project_member pm2
     WHERE pm2.project_id = p.id
       AND pm2.user_id = $2
  ) AS member_role,
  (
    p.pm_id = ANY($3::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmg
       WHERE pmg.project_id = p.id
         AND pmg.user_id = ANY($3::bigint[])
    )
  ) AS in_group_scope,
  (
    p.pm_id = ANY($4::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmt
       WHERE pmt.project_id = p.id
         AND pmt.user_id = ANY($4::bigint[])
    )
  ) AS in_team_scope
FROM project p
WHERE p.id = $1
`;

const PROJECT_MEMBERS_SQL = `
SELECT
  u.id AS user_id,
  u.display_name,
  COALESCE(role.member_role, 'member') AS member_role,
  (p.pm_id = u.id) AS is_pm,
  COUNT(t.id) FILTER (WHERE t.status NOT IN ('cancelled', 'accepted', 'closed'))::int AS open_task_count
FROM (
  SELECT p.pm_id AS user_id
    FROM project p
   WHERE p.id = $1
  UNION
  SELECT pm.user_id
    FROM project_member pm
   WHERE pm.project_id = $1
) users
JOIN app_user u ON u.id = users.user_id
JOIN project p ON p.id = $1
LEFT JOIN project_member role ON role.project_id = p.id AND role.user_id = u.id
LEFT JOIN task t ON t.project_id = p.id AND t.owner_id = u.id
GROUP BY u.id, u.display_name, role.member_role, p.pm_id
ORDER BY u.id
`;

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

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
  created_at: Date;
  deleted_at: Date | null;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
  is_member: boolean;
}

export interface ProjectDetailRow extends ProjectSummaryRow {
  deliverables: ProjectDeliverable[];
  paused_at: Date | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted: boolean;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: string;
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectListInput {
  userId: number;
  isGlobalManager: boolean;
  maxScope: string;
}

export interface ProjectListFilter {
  status?: ProjectStatus;
  keyword?: string;
}

@Injectable()
export class ProjectsRepository {
  async list(
    q: Queryable,
    input: ProjectListInput,
    filter: ProjectListFilter,
  ): Promise<ProjectSummaryRow[]> {
    const groupIds = await this.listGroupMemberIds(q, input.userId);
    const teamIds = await this.listTeamMemberIds(q, input.userId);

    const params: unknown[] = [
      input.userId,
      groupIds,
      teamIds,
      input.isGlobalManager,
      input.maxScope,
    ];

    const predicates = [
      'pd.deleted_at IS NULL',
      `(
        $4::boolean
        OR pd.pm_id = $1
        OR pd.is_member
        OR $5::text = 'all'
        OR ($5::text = 'group' AND pd.in_group_scope)
        OR ($5::text = 'team' AND pd.in_team_scope)
      )`,
    ];

    if (filter.status !== undefined) {
      params.push(filter.status);
      predicates.push(`pd.status = $${params.length}`);
    }

    if (filter.keyword !== undefined && filter.keyword.trim() !== '') {
      const escapedKeyword = this.escapeLike(filter.keyword.trim());
      params.push(`%${escapedKeyword}%`);
      predicates.push(
        `(pd.name LIKE $${params.length} OR pd.code LIKE $${params.length})`,
      );
    }

    const sql = `${PROJECT_LIST_SQL} WHERE ${predicates.join(' AND ')} ORDER BY pd.created_at DESC, pd.id DESC`;
    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetail(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailRow | null> {
    const groupIds = await this.listGroupMemberIds(q, userId);
    const teamIds = await this.listTeamMemberIds(q, userId);

    const result = await q.query<ProjectDetailRow>(PROJECT_DETAIL_SQL, [
      projectId,
      userId,
      groupIds,
      teamIds,
    ]);
    return result.rows[0] ?? null;
  }

  async findAccessRow(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const groupIds = await this.listGroupMemberIds(q, userId);
    const teamIds = await this.listTeamMemberIds(q, userId);

    const result = await q.query<ProjectAccessRow>(PROJECT_ACCESS_SQL, [
      projectId,
      userId,
      groupIds,
      teamIds,
    ]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const result = await q.query<ProjectMemberRow>(PROJECT_MEMBERS_SQL, [
      projectId,
    ]);
    return result.rows;
  }

  private async listGroupMemberIds(
    q: Queryable,
    userId: number,
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
      userId,
    ]);
    return result.rows.map((row) => row.id);
  }

  private async listTeamMemberIds(
    q: Queryable,
    userId: number,
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
    return result.rows.map((row) => row.id);
  }

  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (match) => `\\${match}`);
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
import {
  ProjectsRepository,
  type ProjectSummaryRow,
} from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
  ) {}

  async list(actorId: number, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    const isGlobalManager = hasPermission(context.permissions, 'project.edit');
    const scope = maxDataScope(context.scopes);

    const rows = await this.repository.list(
      this.db,
      { userId: actorId, isGlobalManager, maxScope: scope },
      { status: query.status, keyword: query.keyword },
    );

    return {
      items: rows.map((row) =>
        this.toSummary(
          row,
          this.accessForRow(actorId, context.permissions, context.scopes, row)
            .can_manage,
        ),
      ),
    };
  }

  async get(actorId: number, projectId: number) {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    const row = await this.repository.findDetail(this.db, projectId, actorId);

    if (row === null) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const access = this.accessForRow(
      actorId,
      context.permissions,
      context.scopes,
      row,
    );

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, projectId);

    return {
      ...this.toSummary(row, access.can_manage),
      deliverables: row.deliverables,
      paused_at: row.paused_at,
      created_at: row.created_at,
      show_points: access.show_points,
      members,
    };
  }

  async getAccess(userId: number, projectId: number): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessRow(this.db, projectId, userId);

    if (row === null) {
      return { visible: false, can_manage: false, show_points: false };
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pm_id: row.pm_id,
      deleted: row.deleted,
      member_role: row.member_role,
      in_group_scope: row.in_group_scope,
      in_team_scope: row.in_team_scope,
    });
  }

  private accessForRow(
    userId: number,
    permissions: string[],
    scopes: string[],
    row: ProjectSummaryRow,
  ): ProjectAccessResult {
    return resolveProjectAccess({
      userId,
      permissions,
      scopes,
      pm_id: row.pm_id,
      deleted: row.deleted_at !== null,
      member_role: row.member_role,
      in_group_scope: row.in_group_scope,
      in_team_scope: row.in_team_scope,
    });
  }

  private toSummary(row: ProjectSummaryRow, canManage: boolean) {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      difficulty: row.difficulty,
      priority: row.priority,
      status: row.status,
      pm_id: row.pm_id,
      pm_name: row.pm_name,
      member_count: row.member_count,
      task_total: row.task_total,
      task_accepted: row.task_accepted,
      progress: row.progress,
      plan_start: row.plan_start,
      plan_end: row.plan_end,
      can_manage: canManage,
    };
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
    return this.projectsService.list(request.user.id, query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user.id, id);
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
import { ProjectsModule } from './modules/projects/projects.module';
import { ProfileModule } from './modules/profile/profile.module';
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
    ProjectsModule,
    ProfileModule,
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
                    &project_summary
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
                        minimum: 0
                      task_total:
                        type: integer
                        minimum: 0
                      task_accepted:
                        type: integer
                        minimum: 0
                      progress:
                        type: integer
                        minimum: 0
                        maximum: 100
                      plan_start:
                        type: [string, 'null']
                      plan_end:
                        type: [string, 'null']
                      can_manage:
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
    summary: 项目详情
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
                  minimum: 0
                task_total:
                  type: integer
                  minimum: 0
                task_accepted:
                  type: integer
                  minimum: 0
                progress:
                  type: integer
                  minimum: 0
                  maximum: 100
                plan_start:
                  type: [string, 'null']
                plan_end:
                  type: [string, 'null']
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
                        minimum: 0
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

let p1!: number;
let p2!: number;
let p3!: number;
let p4!: number;
let periodId!: number;

const MONTH = new Date().toISOString().slice(0, 7);

const BOSS = 'prj_boss';
const MANAGER = 'prj_manager';
const GROUP_LEADER = 'prj_group_leader';
const EA = 'prj_engineer_a';
const EB = 'prj_engineer_b';
const EC = 'prj_engineer_c';
const ED = 'prj_engineer_d';
const SALES = 'prj_sales';
const OTHER_PM = 'prj_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET',
  url: string,
  userId: number,
  username: string,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
    },
  });
}

async function seedPermission(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
    [code],
  );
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

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version, org_unit_id)
     VALUES ($1, $1, 'hash', 'active', $2, 0, $3::bigint)
     RETURNING id`,
    [username, roleId, orgUnitId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertOrgUnit(name: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id, leader_user_id)
     VALUES ('group', $1, NULL, NULL)
     RETURNING id`,
    [name],
  );
  return result.rows[0]!.id;
}

async function ensurePeriod(): Promise<number> {
  const existing = await db.pool.query<IdRow>(
    `SELECT id FROM period WHERE month = $1`,
    [MONTH],
  );
  if (existing.rows[0] !== undefined) {
    return existing.rows[0].id;
  }

  const inserted = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ($1, 'active') RETURNING id`,
    [MONTH],
  );
  return inserted.rows[0]!.id;
}

async function insertProject(input: {
  code: string;
  name: string;
  description: string;
  status: string;
  pmId: number;
  createdBy: number;
  deletedAt?: string | null;
}): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, deliverables, paused_at, created_by, deleted_at)
     VALUES
       ($1, $2, $3, 'M', 'P2', $4::text, $5::bigint, $6::jsonb, NULL, $7::bigint, $8::timestamptz)
     RETURNING id`,
    [
      input.code,
      input.name,
      input.description,
      input.status,
      input.pmId,
      JSON.stringify([]),
      input.createdBy,
      input.deletedAt ?? null,
    ],
  );
  return result.rows[0]!.id;
}

async function insertMember(
  projectId: number,
  userId: number,
  memberRole: string,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role)
     VALUES ($1::bigint, $2::bigint, $3::text)`,
    [projectId, userId, memberRole],
  );
}

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
): Promise<void> {
  await db.pool.query(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot,
        is_cross_month, is_sampled, source_type, source_id, created_by, period_id)
     VALUES
       ($1, $2, $3::bigint, $4::bigint, 'A', 'DEV', '{}'::jsonb,
        $5::numeric, 'P2', $6::text, '2025-01-01', '2025-01-31', 0.5, $7::int, '[]'::jsonb,
        false, false, NULL, NULL, $8::bigint, $9::bigint)`,
    [
      `T-${projectId}-${status}-${fixedPoints}`,
      `任务 ${projectId}-${status}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      progress,
      ownerId,
      periodId,
    ],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
    '*',
  ]) {
    await seedPermission(code);
  }

  const bossRole = await seedRole('prj_boss', 'all');
  const managerRole = await seedRole('prj_manager', 'team');
  const groupLeaderRole = await seedRole('prj_group_leader', 'group');
  const engineerRole = await seedRole('prj_engineer', 'self');
  const salesRole = await seedRole('prj_sales', 'related');

  await grant(bossRole, '*');
  await grant(bossRole, 'project.view');
  await grant(bossRole, 'project.edit');

  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  await grant(groupLeaderRole, 'project.view');
  await grant(engineerRole, 'project.view');

  const groupUnitId = await insertOrgUnit('项目测试组');

  bossId = await insertUser(BOSS, bossRole, null);
  managerId = await insertUser(MANAGER, managerRole, null);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, groupUnitId);
  eAId = await insertUser(EA, engineerRole, groupUnitId);
  eBId = await insertUser(EB, engineerRole, groupUnitId);
  eCId = await insertUser(EC, engineerRole, null);
  eDId = await insertUser(ED, engineerRole, null);
  salesId = await insertUser(SALES, salesRole, null);
  otherPmId = await insertUser(OTHER_PM, engineerRole, null);

  periodId = await ensurePeriod();

  p1 = await insertProject({
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    status: 'active',
    pmId: eAId,
    createdBy: eAId,
  });

  p2 = await insertProject({
    code: 'PRJ-002',
    name: '网关项目',
    description: '网关项目',
    status: 'paused',
    pmId: otherPmId,
    createdBy: otherPmId,
  });

  p3 = await insertProject({
    code: 'PRJ-003',
    name: '已软删项目',
    description: '已软删项目',
    status: 'active',
    pmId: eAId,
    createdBy: eAId,
    deletedAt: '2025-01-01T00:00:00.000Z',
  });

  p4 = await insertProject({
    code: 'PRJ-004',
    name: '进度项目',
    description: '进度项目',
    status: 'completed',
    pmId: eAId,
    createdBy: eAId,
  });

  await insertMember(p1, eBId, 'member');
  await insertMember(p1, eCId, 'observer');

  await insertTask(p1, eAId, 20, 'accepted', 0);
  await insertTask(p1, eAId, 10, 'active', 50);
  await insertTask(p1, eAId, 5, 'cancelled', 0);

  await insertTask(p4, eAId, 20, 'accepted', 0);
  await insertTask(p4, eAId, 10, 'active', 50);
  await insertTask(p4, eAId, 5, 'cancelled', 0);
  await insertTask(p4, eAId, 5, 'rejected', 0);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects read', () => {
  it('sales 访问项目列表返回 403', async () => {
    const res = await inject('GET', '/api/projects', salesId, SALES);

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales 访问项目详情返回 403', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, salesId, SALES);

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员列表不含 P1', async () => {
    const res = await inject('GET', '/api/projects', eDId, ED);

    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.some((item) => item.id === p1)).toBe(false);
  });

  it('eD 非成员访问 P1 详情返回 404', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, eDId, ED);

    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 为 PM 时 can_manage=true、show_points=true', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, eAId, EA);

    expect(res.statusCode).toBe(200);
    expect(res.json<{ can_manage: boolean; show_points: boolean }>()).toMatchObject({
      can_manage: true,
      show_points: true,
    });
  });

  it('eB 普通成员 can_manage=false、show_points=true', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, eBId, EB);

    expect(res.statusCode).toBe(200);
    expect(res.json<{ can_manage: boolean; show_points: boolean }>()).toMatchObject({
      can_manage: false,
      show_points: true,
    });
  });

  it('eC observer show_points=false', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, eCId, EC);

    expect(res.statusCode).toBe(200);
    expect(res.json<{ show_points: boolean }>().show_points).toBe(false);
  });

  it('组长看得到 eA 的项目且 can_manage=false、show_points=false', async () => {
    const list = await inject('GET', '/api/projects', groupLeaderId, GROUP_LEADER);
    expect(list.statusCode).toBe(200);
    const listBody = list.json<{ items: Array<{ id: number }> }>();
    expect(listBody.items.some((item) => item.id === p1)).toBe(true);

    const detail = await inject(
      'GET',
      `/api/projects/${p1}`,
      groupLeaderId,
      GROUP_LEADER,
    );
    expect(detail.statusCode).toBe(200);
    expect(detail.json<{ can_manage: boolean; show_points: boolean }>()).toMatchObject({
      can_manage: false,
      show_points: false,
    });
  });

  it('manager 看全部项目', async () => {
    const res = await inject('GET', '/api/projects', managerId, MANAGER);

    expect(res.statusCode).toBe(200);
    const ids = res.json<{ items: Array<{ id: number }> }>().items.map(
      (item) => item.id,
    );
    expect(ids).toContain(p1);
    expect(ids).toContain(p2);
  });

  it('boss 看全部项目', async () => {
    const res = await inject('GET', '/api/projects', bossId, BOSS);

    expect(res.statusCode).toBe(200);
    const ids = res.json<{ items: Array<{ id: number }> }>().items.map(
      (item) => item.id,
    );
    expect(ids).toContain(p1);
    expect(ids).toContain(p2);
  });

  it('软删项目所有人 404', async () => {
    const res = await inject('GET', `/api/projects/${p3}`, eAId, EA);

    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled', async () => {
    const res = await inject('GET', `/api/projects/${p1}`, eAId, EA);

    expect(res.statusCode).toBe(200);
    expect(
      res.json<{ progress: number; task_total: number; task_accepted: number }>(),
    ).toMatchObject({
      progress: 83,
      task_total: 2,
      task_accepted: 1,
    });
  });

  it('进度算例 2：再加 5 分 rejected', async () => {
    const res = await inject('GET', `/api/projects/${p4}`, eAId, EA);

    expect(res.statusCode).toBe(200);
    expect(
      res.json<{ progress: number; task_total: number; task_accepted: number }>(),
    ).toMatchObject({
      progress: 71,
      task_total: 3,
      task_accepted: 1,
    });
  });

  it('keyword 按 code 筛选', async () => {
    const res = await inject(
      'GET',
      `/api/projects?keyword=${encodeURIComponent('PRJ-001')}`,
      managerId,
      MANAGER,
    );

    expect(res.statusCode).toBe(200);
    const ids = res.json<{ items: Array<{ id: number }> }>().items.map(
      (item) => item.id,
    );
    expect(ids).toEqual([p1]);
  });

  it('keyword 按 name 筛选', async () => {
    const res = await inject(
      'GET',
      `/api/projects?keyword=${encodeURIComponent('研发')}`,
      managerId,
      MANAGER,
    );

    expect(res.statusCode).toBe(200);
    const ids = res.json<{ items: Array<{ id: number }> }>().items.map(
      (item) => item.id,
    );
    expect(ids).toEqual([p1]);
  });

  it('status 筛选', async () => {
    const res = await inject(
      'GET',
      '/api/projects?status=active',
      managerId,
      MANAGER,
    );

    expect(res.statusCode).toBe(200);
    const ids = res.json<{ items: Array<{ id: number }> }>().items.map(
      (item) => item.id,
    );
    expect(ids).toEqual([p1]);
  });

  it('非法 status 返回 400', async () => {
    const res = await inject('GET', '/api/projects?status=invalid', eAId, EA);

    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('非法 id 返回 400', async () => {
    const res = await inject('GET', '/api/projects/abc', eAId, EA);

    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});
<<<END>>>