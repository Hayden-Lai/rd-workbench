# PRJ-02C 第 1 轮 backend 原始回复（2026-12-15 17:17:18 北京时间）

<details><summary>思考过程</summary>

We need implement task. Need output files. We need understand existing code, spec. We can only write allowed files. Need modify controller/service/repository/dto, docs/api/paths/projects.yaml, test projects-members.spec.ts. Need not modify module? Allowed includes projects.module.ts, but spec says 02A already module doesn't modify. We can leave module unchanged; but must output all files? "每个文件一个块，整文件内容" for written paths. We need output only files we change. But maybe output module unchanged? Usually only files changed. Allowed but not required. Need likely output controller, service, repository, dto, docs, test. Module no change. Need ensure typecheck/lint/test/build.

Let's inspect existing projects files. We need implement.

Important: route order: member-options and options before :id.

New endpoints.

Need repository methods:
- listActiveUsersWithProjectView? Spec says method names in DoD: `listActiveUsersWithProjectView`, but section 4 says repository methods `listActiveUsersWithProjectView`. Actually spec file list says `listActiveUsersWithProjectView`. We'll implement that. But service needs filter by permissions perhaps repository returns active users. Could method accept q and active users. Let's design.

Need openapi full projects.yaml with added paths. Ensure route paths under /projects/member-options, /projects/options, /projects/{id}/members, /projects/{id}/members/{userId}, /projects/{id}/tasks. We modify docs.

Need test robust. Need understand test helpers. We need write test similar to projects-read but with new fixture. Must ensure 19 cases and avoid conflicts. Use separate DB.

Need understand permission table, role table columns. Existing tests insert roles and users. We'll mimic.

Need inspect migrations? Some table columns: org_unit maybe type/name. Existing test uses `INSERT INTO org_unit (type, name)`. task insert requires work_type_code exists? Existing projects-read didn't insert work_type, but maybe no FK? task.work_type_code is text not FK maybe. okay. period insert.

Need understand generated IDs type parsers: numeric/bigint to number already registered. But repository query should return numbers. However our task list selects fixed_points numeric maybe type parser returns number globally. Existing pg type parsers transforms numeric -> number and bigint -> number, date -> string. But spec says for task list explicitly Number conversion. We can still not need, but safer return. Type parsers registered in createApp perhaps. Could use Number(value) in repository? But if value already number, Number(number) okay. date: type parser returns string 'YYYY-MM-DD' from pg; so format date might be already string. But spec says format `'YYYY-MM-DD'`. We can write helper in repository to format Date or string. Need avoid Date? business code no new Date. We can format string from date. Since pg parser returns string maybe okay. But robust: if row.start_date is Date (if parser not registered in some contexts), convert using Clock? We don't need format with new Date. Could use `toISOString`? That uses UTC and could be wrong. Better rely on type parser. If Date object, output `start_date.toISOString().slice(0,10)` but timezone issue. But type parser is configured globally in DB; tests register. So we can assert string. We'll implement in service/repository maybe.

Need consider show_points flag. task list needs access.getAccess returns show_points. If false fixed_points null. We'll pass showPoints to repository method.

Need service methods.

Let's examine project-access has hasPermission and maxDataScope. Good.

Potential issue: `listMemberOptions` calls `permissionService.getCurrentUserContext(userId)` for each active user. This will hit DB for each if not cached. User count <100, acceptable. Need return sorted by display_name asc. Repository can query all active users order display_name asc: id, display_name. Service filters in JS. But spec says repository method `listActiveUsersWithProjectView`. Could repository itself call permissionService? That would violate repository not depend on service? repository shouldn't. Better service calls repository.listActiveUsers and filters. But method name DoD says repository method. We can shape method `listActiveUsersWithProjectView(q: Queryable)` returning active users with roles/permissions? Let's think.

Could implement repository `listActiveUsers(): Promise<Array<{id:number; display_name:string}>>`, but DoD says `listActiveUsersWithProjectView`. Maybe repository method should return candidates by SQL joining permission? But project membership eligibility needs effective permissions incl overrides, not simple SQL permissions. It's complex. Spec explicitly: "逐个调用 PermissionService.getCurrentUserContext(userId)" in service. Could repository method just list status active users; service filter. But DoD expects `listActiveUsersWithProjectView` maybe exactly a service method? It says repository methods: `listActiveUsersWithProjectView`. Hmm. We can implement repository `listActiveUsersWithProjectView(q: Queryable)` to list active users (no permission filtering), service filters by context. Name may be slightly misnomer but satisfies method existence and separation. But perhaps reviewer checks name exists. Good.

Alternatively repository could list active users with `project.view` permissions via SQL? But effective overrides can revoke/grant; SQL would be inaccurate. So service filter required. We can name repository `listActiveUsers` or `listActiveUsersWithProjectView`? To satisfy DoD, use name `listActiveUsersWithProjectView`. It's called by service; service filters effective permissions from returned users. The method's return can be candidates (active users). We'll comment it only queries active users, permission filtering in service.

But the spec says repository method names. We'll use that.

`listProjectOptions(q, userId, hasProjectEdit: boolean)`: SQL current user's attachable projects. Since `hasProjectEdit` is boolean computed in service with `hasPermission(context.permissions,'project.edit')`. SQL conditions:
- p.deleted_at IS NULL
- p.status='active'
- ( $2 OR p.pm_id=$1 OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id=p.id AND pm.user_id=$1 AND pm.member_role='member') )
Need avoid same $1 in bigint contexts? fine. params [userId, hasProjectEdit]. Order code asc.

`insertMember(q, input {projectId,userId,role,now})`: perhaps use upsert? Since duplicate is checked before. Use insert. Return member row with display_name and joined_at. Could insert and then select. But we need display_name and joined_at. We can insert `INSERT INTO project_member ... RETURNING project_id,user_id,member_role,joined_at` and then service joins display_name by separate query? Better repository `insertMember` returns full row with display_name via subquery or CTE:
```
WITH ins AS (INSERT ... VALUES($1,$2,$3,$4) RETURNING project_id,user_id,member_role,joined_at)
SELECT ins.project_id, ins.user_id, u.display_name, ins.member_role, ins.joined_at
FROM ins JOIN app_user u ON u.id=ins.user_id
```
Need ensure id type? Insert values project_id,user_id bigint. Fine.

`deleteMember(q, projectId,userId)`: delete if exists, return rowCount maybe. Service checks existence / PM / tasks before. Could delete only if member exists and not PM? Service handles. We'll return boolean or count.

`listProjectTasks(q, projectId, showPoints)`: SQL join app_user, optionally predecessor fields from task (migration 0021 added predecessor). Need include cancelled. Sort start_date asc, id asc. Numeric parse maybe.

Need potential issue `task` table has `predecessor_task_id`, `predecessor_lag_days` added in migration 0021. Good. But maybe not all migrations? yes.

Need check task columns exact: category, work_type_code, work_type_snapshot, fixed_points numeric, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, created_by, period_id, project_id, predecessor. Good.

But test inserts tasks with only columns shown. We need include `work_type_snapshot` jsonb, `dod_snapshot` jsonb, `created_by`, `period_id`. Should be okay.

Need `member-options` and `options` route. Because controller class has `@RequirePerm('project.view')`. For sales, global guard will return 403 before controller. Good.

Need new DTOs:
- `AddProjectMemberBodySchema`: z.object({ user_id: z.coerce.number().int().positive(), member_role: z.enum(['member','observer']).optional().default('member') }) maybe with `.default`? For body, zod pipe, required user_id. We can use `.default('member')` for member_role. 
- `ProjectMemberPathParamsSchema`: z.object({ id: z.coerce.number().int().positive(), userId: z.coerce.number().int().positive() }) But path param named userId? In Nest route `@Param('userId')`; schema key must userId. The existing `ProjectIdParamSchema` used separately. For path params `id` and `userId`.
Maybe also need `ProjectTasksPathParamsSchema`? No spec says use ProjectIdParamSchema for tasks. AddMember uses id path + body. Delete uses both.

Need controller: import HttpCode, Post, Delete, etc already. Add methods. Must declare static GET routes before `:id`. Currently list `@Get()` then `@Get(':id')`. Add `@Get('member-options')` and `@Get('options')` before `:id`. But `@Get()` for list first. Then static then param? Order: list `@Get()`, static both, then `@Get(':id')`. Need also `GET /projects/:id/tasks` after param id maybe fine; `GET /projects/:id/members` no GET. Post /:id/members; Delete /:id/members/:userId. No conflict with static? Post with param. Fine.

Need `AddProjectMemberBody`: body pipe.

Controller add:
```
  @Get('member-options')
  async memberOptions(@Req() request: AuthedRequest) { return this.projectsService.listMemberOptions(request.user); }
  @Get('options')
  async options(@Req() request: AuthedRequest) { return ... }
  @Post(':id/members')
  @HttpCode(201)
  async addMember(@Param('id',...) id, @Body(...) body, @Req() request) { return this.projectsService.addMember(request.user, id, body); }
  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(@Param(... ZodValidationPipe(ProjectMemberPathParamsSchema)) params: ProjectMemberPathParams, @Req() request) : Promise<void> { await this.projectsService.removeMember(request.user, params.id, params.userId); }
  @Get(':id/tasks')
  async projectTasks(@Param('id',...) id: number, @Req() request) { return this.projectsService.listProjectTasks(request.user, id); }
```
Need type import ProjectMemberPathParams and AddProjectMemberBody.

Potential Nest route order: `@Get(':id')` declared after static strings means okay. But `@Get(':id/tasks')`? In Fastify, maybe route `/projects/:id/tasks` and `/projects/:id` both okay. `:id/members` and `:id/tasks` distinct. Good.

Service:
- `listMemberOptions(actor): Promise<{items: Array<{id:number;display_name:string}>}>`
  - repo.listActiveUsersWithProjectView(this.db) returns candidates.
  - loop: context = await permissionService.getCurrentUserContext(user.id); if hasPermission(context.permissions,'project.view') push.
  - Sort already by display_name; ensure sorting after filter.
- `listProjectOptions(actor): Promise<{items: Array<{id:number;code:string;name:string}>}>`
  - context = await permissionService.getCurrentUserContext(actor.id)
  - globalEdit = hasPermission(context.permissions,'project.edit')
  - repo.listProjectOptions(this.db, actor.id, globalEdit)
- `addMember(actor, projectId, dto)`: access = getAccess. Expected: if !visible throw NOT_FOUND; if !can_manage PERM_FORBIDDEN. Then in tx:
  - current = repo.findProjectForWrite(q, projectId). It may return null but getAccess just queried; if null (deleted?) maybe getAccess would already reject deleted? wait getAccess gets findAccessBase; resolveProjectAccess for deleted returns visible false. For project missing row returns false. Then throw NOT_FOUND. So okay.
  - if status completed/cancelled -> RULE_TASK_STATE_INVALID 422. AppError with message.
  - assertEligibleMember(q, dto.user_id): existing private assertEligibleMembers loops; can call `[dto.user_id]`. Need messages.
  - duplicate: repo.projectMemberExists(q, projectId, dto.user_id) if true throw CONFLICT_DUPLICATE '已经是项目成员'. We need add repository method? Spec file list says 5 methods only, but maybe additional methods allowed in repository. We can add `projectMemberExists`. But DoD only lists 5, additional fine? Allowed file, no problem. However spec says repository methods 5... Hmm can add helper. Permissible. Or use `findMember`? Need check PM case for delete too. We can have `findProjectMember` / `findProjectForMemberWrite`. We can add. Need not conflict.
  - insert member in same tx; audit write.
  - return full member detail (controller response 201). Spec says response 201 object with project_id/user_id/display_name/member_role/joined_at. Repository insert returns that. Service returns.
  - But if should return project detail? Earlier spec 4.3 says response 201 member detail; 总管 correction #4 says case 6 response is project detail (members contains eE), not single member object. Wait important conflict. Correction says "用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。" So maybe endpoint should return project detail like create/update? The spec 4.3 originally says return member object. Correction overrides: case 6 expects project detail. Need decide. Since correction priority high: "用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。" That implies server should return `this.get(actor, projectId)` after adding. But then member detail response example contrad. DoD #6: "成功 201 返回详情" not explicit; correction says project detail. Need implement addMember returns `this.get(actor, projectId)` after tx. But response status 201. In service addMember:
```
await this.db.tx(...)
return this.get(actor, projectId);
```
Then controller returns. That matches create pattern. Test #6 should assert returned body.members contains eE. We'll make test accordingly. But OpenAPI should reflect either project detail? Correction says case 6 only? Maybe 4.3 response example might be stale. Correction priority. Let's read correction #4: "用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。" It's specifically test expectation. It implies actual endpoint returns project detail. We need update OpenAPI add member 201 response to project detail? The original specs says member object. Correction says case expect project detail, so yes endpoint should return project detail. Do we update docs to project detail? I think yes, but DoD says 5 paths complete contract; must match actual. We'll define POST /projects/{id}/members 201 response as same project detail schema? But maybe original spec's response object also okay? Reviewer likely expects tests and code. But check openapi_proj_check maybe compares routes, not schema deeply? Could. Better align with actual. But if we change to project detail, maybe tests not impacted. However spec might be from product; correction says test only? The wording specifically test. But if endpoint returns member object, case 6 expected project detail would fail. So must return project detail. Then OpenAPI should be project detail. We'll update path response 201 to project detail schema (same as POST /projects and GET detail). Maybe define reusable schema within file? OpenAPI file currently inlines huge object. We could define a component? But only paths file allowed; components maybe in base? Could inline. We can define response `$ref: '#/components/schemas/ProjectDetail'` if exists? Not sure. Existing file duplicates. We can duplicate for add member. To avoid massive duplication maybe use YAML anchors? But redocly? Could use `schema: { $ref: '#/components/schemas/ProjectDetail' }` if schema exists in base? We don't know. Better not assume. Use inline duplication. But maybe openapi merge/lint may require schema defined? We can add a schema under path? The OpenAPI spec allows inline. We'll do inline similar to GET detail. It's long but okay. Maybe define `ProjectDetail` component in this paths file? Paths file cannot define components? It may be merged into components? Usually paths file contains only paths. Components definitions in components files, not paths. So inline duplication is safe. We'll replicate.

But maybe simpler: response 201 in spec originally member object. We need decide exact. Let's search test expected from correction. It says "用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。" This is clear. So endpoint returns project detail. We'll implement. But then what about member detail response? Not needed.

Could we return both? If return get() project detail, test #6 passes. Do that.

Remove member:
- getAccess; visible/can_manage.
- tx:
  - current = repo.findProjectForWrite(q, projectId)? Need status? For remove doesn't check completed/cancelled? Spec doesn't say status check for remove, only PM/task. What if project completed? It allows remove? Spec deletion only PM check and tasks; no completed/cancelled. So don't need findProjectForWrite unless checking PM. Need get pmId. `findProjectForWrite` includes status/pm_id. But we don't need status. We can use `findProjectForWrite` or simpler `findProjectPmId`. We already have `findAccessBase` but outside tx. Need pmId in tx; use `findProjectForWrite` and check current !== null. Then if `current.pm_id === dto.userId` -> RULE_TASK_STATE_INVALID "请先转交 PM". Then projectMemberExists if false -> NOT_FOUND "成员不存在". Then `countNonCancelledTasksForOwner(q, projectId, userId)` >0 -> RULE_TASK_STATE_INVALID "该成员还有未完成的项目任务". Then `deleteMember`. Audit.
  - What is "未完成" exactly `status NOT IN ('cancelled','accepted','closed')`. Existing `countNonCancelledTasks` uses status <> 'cancelled' and includes accepted/closed, so cannot reuse for member removal (needs exclude accepted/closed). Add repo method `countActiveTasksForMember`.
  - Audit before.
- return void.

Potential PM check: current.pm_id. Good.

`listProjectTasks(actor, projectId)`:
- access = getAccess; if !visible throw NOT_FOUND.
- items = repo.listProjectTasks(this.db, projectId, access.show_points)
- return { items }.

Need getAccess currently uses `findAccessBase`, `resolveProjectAccess`. It returns visible false for missing/deleted. Good.

Need handle completed/cancelled add: getAccess should be visible, can_manage maybe true if PM. After access, tx finds project for write and status. If status completed/cancelled throw 422. Good.

Potential transaction and getAccess outside tx: addMember access then tx. Race? Fine.

Need repository methods and SQL. Let's design repository fully.

Add import? currently only type Queryable. We'll add methods. Need define row interfaces:
- ActiveUserRow { id:number; display_name:string }
- ProjectOptionRow { id:number; code:string; name:string }
- ProjectMemberInsertRow { project_id:number; user_id:number; display_name:string; member_role:'member'|'observer'; joined_at:Date }
- ProjectTaskRow { id:number; task_no:string; title:string; category:string; owner_id:number; owner_name:string; status:string; progress:number; start_date:string; due_date:string; plan_days:number; fixed_points:number|null; predecessor_task_id:number|null; predecessor_lag_days:number }
Maybe row fields from query include numeric as number/string. We'll parse.

SQL constants:
ACTIVE_USERS_SQL:
```
SELECT id, display_name FROM app_user WHERE status='active' ORDER BY display_name ASC, id ASC
```
PROJECT_OPTIONS_SQL:
```
SELECT p.id, p.code, p.name
FROM project p
WHERE p.deleted_at IS NULL
  AND p.status='active'
  AND ($2 OR p.pm_id=$1 OR EXISTS (
    SELECT 1 FROM project_member pm WHERE pm.project_id=p.id AND pm.user_id=$1 AND pm.member_role='member'
  ))
ORDER BY p.code ASC
```
params [userId, hasProjectEdit]. Note `$2` boolean used. okay.
MEMBER_EXISTS_SQL:
```
SELECT EXISTS (SELECT 1 FROM project_member WHERE project_id=$1 AND user_id=$2) AS exists
```
INSERT_PROJECT_MEMBER_DETAIL_SQL:
```
WITH ins AS (
  INSERT INTO project_member (project_id,user_id,member_role,joined_at)
  VALUES ($1,$2,$3,$4)
  RETURNING project_id,user_id,member_role,joined_at
)
SELECT ins.project_id, ins.user_id, u.display_name, ins.member_role, ins.joined_at
FROM ins JOIN app_user u ON u.id = ins.user_id
```
DELETE_PROJECT_MEMBER_SQL:
```
DELETE FROM project_member WHERE project_id=$1 AND user_id=$2
```
COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL:
```
SELECT count(*)::int AS count
FROM task
WHERE project_id=$1
  AND owner_id=$2
  AND status NOT IN ('cancelled','accepted','closed')
```
LIST_PROJECT_TASKS_SQL dynamic fixed_points? We can select `t.fixed_points` always and set null in JS if !showPoints. But do we need hide in SQL? Better select alias:
```
CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points
```
But `$2` boolean used only in CASE, okay. However spec says same $n not used in different types. Here $2 only boolean. Good. But note `$2` then no other $2. Fine. Params [projectId, showPoints].
SQL:
```
SELECT t.id,t.task_no,t.title,t.category,t.owner_id,u.display_name AS owner_name,t.status,t.progress,
       t.start_date,t.due_date,t.plan_days,
       CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
       t.predecessor_task_id,t.predecessor_lag_days
FROM task t JOIN app_user u ON u.id=t.owner_id
WHERE t.project_id=$1
ORDER BY t.start_date ASC, t.id ASC
```
Need numeric parsed? Well. Use `t.plan_days` returns number due parser. But maybe repository still parse:
```
plan_days: toNumber(row.plan_days)
```
For `fixed_points` maybe number/string/null. Return number|null.

Date format: DB type parser returns string as configured. But if Date object, helper:
```
private formatDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0,10);
  if (typeof value === 'string') return value.slice(0,10);
  return '';
}
```
But business code must not new Date; this only handles Date object. Fine. But in repo, `value instanceof Date` okay? It's not creating. Could use `typeof value === 'object' && value !== null && 'toISOString' in value`. But TypeScript strict with unknown. Simpler rely parser, no conversion. Yet if type parsers not registered? They are registered globally. But spec explicitly says date fields format. Since parser does. I'll include `formatDate` for safety but not necessary.

However if date parser returns string, `formatDate` returns slice. If Date object, use `row.start_date.toISOString().slice(0,10)` but timezone maybe incorrect for Asia/Shanghai. Existing type parser sets date to string, so okay. For tests, parser registered in createTestDatabase. For app runtime, main calls registerTypeParsers? likely. We'll rely on parser and still cast to string. But TypeScript type for row.start_date maybe string? We define interface with string. Actually DB date column with pg default and type parser: QueryResultRow type local no compile issue; result.rows `ProjectTaskRow[]` generic. We define start_date: unknown or string? Use interface:
```
interface ProjectTaskRow {
 start_date: string;
 ...
}
```
But pg query returns unknown, TypeScript trusts generic. We'll define start_date: string; due_date: string; fixed_points: number | null; plan_days: number | null? But TypeScript may think query rows fields are string. Actually no compile checking. We can shape.

But repository should convert numeric. Use helper:
```
private toNumber(value: number | string | null): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
```
This is pure. But plan_days maybe number. fixed_points maybe null. We'll map.

Need `ListProjectTasksQuery` method in dto? No query params.

Need `ProjectIdParamSchema` is number. For path params, `ProjectMemberPathParamsSchema` object with id,userId.

Need maybe for route `:id` conflict: Staric routes before. Good.

Now openapi.

Need read current projects.yaml and append paths. The current file has `/projects`, `/projects/{id}`. Need insert `/projects/member-options` and `/projects/options` before `/projects/{id}` maybe in file. We'll produce full file with all paths. Ensure YAML valid, no anchors. We'll reconstruct by copying existing + add new paths. Must not accidentally remove. We can output full content, using existing definitions and new ones.

Need ensure route path `/projects/member-options` and `/projects/options` before `/projects/{id}` in file. Redocly maybe doesn't care order but okay.

AddMember request/response:
- requestBody schema with user_id integer positive, member_role enum ['member','observer'] default member.
- 201 response: according actual, project detail. We'll set same as GET detail. Maybe use duplicate. Could we instead define content schema as `type: object` with `members` required? Need not be exhaustive? OpenAPI no strict. But we should align. We can reproduce detail schema. For maintainability maybe use YAML anchor? YAML anchors are supported by yaml parser, but redocly? Possibly. Existing files do not use anchors. Avoid anchors. We'll duplicate full detail schema. That's huge but okay. However maybe openapi checker only route path. But could lint complain duplicates? no.

Alternative: define response 201 as member object per spec; but code returns project detail. Contract mismatch would fail maybe checklist? The spec correction says test only but openapi route check maybe not schema. Still better match code. We'll choose project detail.

But wait DoD #8 for addMember says "成功 201 返回详情" but openapi spec original response had member object. Correction says test expects project detail. The task explicitly "契约与实现一致" D4. So update contract to project detail. Let's do.

For member-options response:
```
responses 200:
  schema object required items
    items array id, display_name
```
No 404 etc? include 401/403. fine.

For options:
similar items id code name.

For DELETE member response 204, errors 400,401,403,404,422.

For tasks response 200: object with items; item fields. `fixed_points` can be number or null; `predecessor_task_id` number/null; `predecessor_lag_days` integer. plan_days number. start_date due_date date format.

Need include error responses with standard refs. The current file has `$ref '#/components/responses/BadRequest'` etc. We can use same. For 422 inline as existing.

Now test file. Need create full new test with 19 cases. Use `createTestApp`, `createTestDatabase`. We need carefully seed.

Let's devise fixture. Use separate DB from projects-read. We can copy much.

Need roles and users:
BOSS, MANAGER, GROUP_LEADER, EA, EB, EC, ED, EE, SALES, OTHER_PM? For P2 pm = other user. Need manager active all options includes P1,P2. We'll create `OTHER_PM` engineer. eC observer. eD/EE non-members. Group leader group includes eA/eB/eE? Spec says group leader group contains eA,eB maybe. Matters for options/read? group_leader read tasks test #16 sees fixed null because group leader visible via group, show_points false. So group_leader must see P1. Need eA/eB in group leader group. Fine. eE maybe not in group (spec says eE不属于任何项目、不在组长组). eD not in group and not any project. eC maybe group? In projects-read eC was group2. Spec doesn't matter. We'll put eC group2. eE group2? But correction says eE not in 组长 group. Put group2.

Projects:
- P1 pm eA, members eB member, eC observer, status active.
- P2 pm otherPm, status active (no members)
- P3 pm eA status paused
- P4 pm eA status completed
- P5? For delete scenarios, eC observer with only accepted task. Need eC member of P1 already observer. But remove eC (observer) with accepted task -> expect 204. Fine. But eC is member. Test 13: delete eC having only accepted task -> 204. But if eC has accepted task owner eC. Need insert accepted task for eC in P1. Test 12: eB has active task -> 422. We need eB active task in P1. So seed tasks:
  - taskT1: P1 owner eA active? maybe any.
  - taskTB: P1 owner eB active (for case 12). But earlier case 15 tasks list test maybe okay.
  - taskTC: P1 owner eC accepted (for case 13 and tasks list).
  - Need avoid case 12 and 13 same member? Different member: eB and eC separation. Good.
  - But case 13 deletes eC, after deletion eC no longer member. That's okay. However test later tasks list? We'll order tests? Vitest runs sequentially in file. Test cases order listed. Case 15 occurs after case 13, uses eB member. eB still member. Fine.
  - Case 12 attempts delete eB with active task -> 422; no change. Case 13 then delete eC accepted -> 204. Good.
  - Need eC observer? member_role observer but still a project_member; deletion allowed if no active tasks. eC accepted only, so delete success. Good.
  - Case 13 returns 204. eC removed.
- Test 6 add eE: eE non-member initially. After add, eE becomes member; later no delete eE. Good.
- Test 7 repeat add eE -> 409.
- Test 8 add sales -> 400 (sales not member). But eA PM add sales: target sales is active? Sales role no project.view. status active. Good.
- Test 9 eB (member not PM) add eE? But eE may already be member from test 6? Tests run order listed. Case 6 adds eE, so eE is member. Case 9 eB add eC maybe eC already member -> can_manage false first, so returns 403 before duplicate. Use `user_id: eEId` already member. That's okay; can_manage false dominates. Test expects 403. Good.
- Test 10 eD non-member add eC/eE -> getAccess for eD to P1 returns 404 before target eligibility. Use user_id eCId. Good.
- Test 11 delete PM eA -> 422.
- Test 14 delete eD (non-member) -> 404; eA PM can_manage. Good. Use `DELETE /projects/${p1Id}/members/${eDId}`. eD non-member.
- Test 17 tasks eD -> 404.
- Test 18 tasks sales -> 403 (global guard). Good.
- Test 19 completed project add member: eA PM P4 completed. Add eE (active) -> should 422 before duplicate/active. getAccess visible (PM) and can_manage. tx finds status completed -> 422. Good. But eE may already P1 member; doesn't matter.
- Test 5 manager options includes P1 and P2. P2 active. Good.
- Test 2 options eA includes P1 (pm). P2 active too, maybe eA not pm and not member. eA options likely P1 only. Test only expects P1 id present. Fine.
- Test 4 eA options excludes P3 paused. P3 pm eA, status paused. Good.
- Test 3 options eC observer excludes P1. eC may not have options containing P1; but eC could have no other projects. Fine.
- Test 1 member-options excludes sales, includes eA. But member options includes all active users with project.view, including manager, group_leader, eA, eB, eC, eD, eE, otherPm. Does not include sales. Good.
- Test 15 tasks eB sees fixed_points number. eB is member show_points true. `fixed_points` should number for task owned by maybe eB? Use first item. Sorting start_date, id. We'll insert TASK-P1-EA maybe start date earlier; fixed_points number. We can just assert `typeof body.items[0].fixed_points === 'number'` and `>0`. But if first item is cancelled with fixed etc? all number. fine. We need tasks list includes cancelled too. We'll create at least one task with fixed_points numeric. eB member show_points true; fixed_points number. Good.
- Test 16 group_leader tasks sees null. group_leader show_points false; all fixed null. Good.

Need ensure `task.title` maybe not null? We set. `owner_name`. fine.

Potential issue `createTestApp()` will run migrations and register type parsers? okay.

Need permission seeding. We need insert roles as existing. There is `permission` table unique code. Insert codes including `'*'` and project perms. Beware `'*'` in permission table code maybe primary? Existing uses. Fine.

Need ensure `app_user` foreign keys: primary_role_id references role(id); kpi_role_id optional; org_unit_id optional. We insert primary_role_id. okay.

Need ensure `role` table columns required: code, name, description, data_scope, is_default, is_immutable, is_active. Existing insert works.

Need `org_unit` table. Existing insert into `org_unit (type,name)`. Need maybe `parent_id`? okay.

Need `user_role` insert. Fine.

Need task insert. Need `work_type_code` maybe no FK? likely text. But `task.task_no unique`. Use unique task_no. `period_id` from period. `created_by` owner. `work_type_snapshot` jsonb '{}'; `dod_snapshot` '[]'. `fixed_points` numeric. `plan_days` numeric. `progress`. `status`. `start_date`, `due_date`. `category`. `priority`. `title`. `owner_id`. `project_id`.
Need `predecessor_task_id` and `predecessor_lag_days` default? columns have defaults? predecessor_lag_days default 0 but not null; predecessor_task_id nullable. We don't need insert. Good. For task list, these default null/0.

Need create tasks for P1:
- Task T1: ownerId eB, fixedPoints 20, status active, progress 50, start_date '2025-01-01', due_date '2025-01-10'.
- Task T2: ownerId eC, fixedPoints 15, status accepted, progress 0, start_date '2025-01-02', due_date '2025-01-12'.
- Task T3: ownerId eA, fixedPoints 5, status cancelled, progress 0, start_date '2025-01-03', due_date '2025-01-13'.
This supports:
  - case 12: eB has active task -> deleting eB returns 422.
  - case 13: eC only accepted task -> deleting eC 204. (eC also maybe observer.)
  - tasks list first item by start_date = eB task, fixed_points 20 number for member; for group_leader null.
But after case 13 eC removed, tasks list unaffected (task owner eC). okay.

Need case 6 add eE to P1, then P1 members include eE. Test response project detail members contains eE. Good. But after case 6, eE member; case 7 duplicate add succeeds.
Potential problem getAccess for addMember after adding in tx returns this.get(actor, projectId), which will call permissionService.getCurrentUserContext(actor.id) again and repository. Fine. But we are inside same transaction? AddMember service method is async. We run `await this.db.tx(...); return this.get(...)`. `db.tx` returns after transaction commits, then `this.get` outside transaction. Good.

Need addMember transaction: use `this.clock.now()` inside tx. Call `assertEligibleMembers(q, [dto.user_id])`. That method calls `permissionService.getCurrentUserContext(userId)`. Important: this may query DB with `DbService` which uses txStorage if inside transaction. We are inside db.tx and q is PoolClient; `permissionService` uses this.db.query, and DbService.query checks txStorage and uses client. Good. Fine.

But `assertEligibleMembers(q,...` also repository.isActiveUser(q, userId). Good. Also permission query with same user. Fine.

What about `listMemberOptions`: we call repo via this.db query not inside tx. okay.

Potential issue `assertEligibleMembers` is private and accepts q. We can reuse. But message says if active false or no permission. If user doesn't exist repo.isActiveUser returns false -> VALIDATION_FAILED. Good.

Need `addMember` check duplicate after eligibility. If target already member but not eligible? Order spec says target user invalid before duplicate. We do eligibility before duplicate. If duplicate and target eligible -> duplicate. Good.

Need delete checks:
- getAccess outside. Then db.tx.
- Need find current pm. `findProjectForWrite` returns current. If null -> NOT_FOUND. But getAccess already. In transaction, if project soft-deleted concurrently? We can use `findProjectForWrite` and throw.
- If current.pm_id === targetUserId -> 422. Note deleting PM: eA PM; eA can_manage, current.pm_id target -> 422. Good.
- `projectMemberExists` false -> 404 '成员不存在'. For eD non-member yes.
- `countActiveTasksForMember` > 0 -> 422 '该成员还有未完成的项目任务'.
- `deleteMember`. If rowCount 0? Should not happen but maybe race; could check. After checks, delete. Fine.
- Audit before. Use q.

Need projectMemberExists for PM? For PM, project_member may not contain PM? In create, memberIds includes pm, so PM is inserted as member. In tests, P1 inserted project PM eA but also we must insert project_member for eA? In existing projects-read fixture, they didn't insert project_member for eA; but listMembers uses CROSS JOIN to include PM. For deleting PM, our check `projectMemberExists` isn't reached because first check PM. Good. For existing projects, PM may not be in project_member. Our addMember duplicate check uses project_member only; adding PM to project would consider not duplicate and insert, but getAccess can_manage for actor; target PM eligible. Spec maybe should consider PM already member? Not important for tests but business: adding PM to project could insert duplicate project_member row even though PM is a member implicitly. Could cause duplicate because create initially inserts pm too; but in tests P1 doesn't have PM record. Do we need handle? Spec says target user already project_member exists record. PM maybe no record. Our insert could add record; no unique issue unless record exists. But if PM already has record from creation, duplicate check catches. Good.
- Delete PM: first check PM before member existence.

Need maybe count active tasks method.

Now service `listProjectOptions` uses `hasPermission(context.permissions, 'project.edit')`. If context.permissions includes '*' then true. Good.

Need service `listMemberOptions`: should we call getCurrentUserContext for actor? controller guard ensures project.view, but service could still just list. Not needed. But maybe sales guard. fine.

Need use `hasPermission` imported. Already service imports hasPermission. Good.

Now ensure module imports? Service constructor already injects PermissionService but module didn't import RbacModule? Wait existing service uses PermissionService but ProjectsModule imports only DbModule, AuditModule. Is RbacModule global? Not in snippet, but app.module imports RbacModule maybe global? Need inspect RbacModule perhaps @Global. Existing code already worked with PermissionService injection? In current service it has `PermissionService` injected and tests pass? Likely RbacModule is global. No need modify module.

Need repository new methods compile. Ensure no use of any.

Potential issue with `listActiveUsersWithProjectView` name and method signature? We'll define `async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]>`. Good.

Need import maybe no extra.

Now think about `ProjectsService.getAccess` currently uses `findAccessBase` for row and `resolveProjectAccess`. For delete eD non-member: `findAccessBase` returns row pm_id/deleted/member_role null. `maxDataScope(self)`, inScope false because not group/team; resolve returns false. Good.
For group_leader: maxScope group; service computes inScope by repository.isProjectInScope. `findAccessBase` row with member_role null. resolve group/team and inScope true -> visible true show_points false. Good.

For eC observer tasks: access show_points false. `listProjectTasks` with showPoints false returns fixed null. Fine.

Need perhaps `GET /projects/options` for manager with team scope returns all active projects. Service globalEdit true. Repository ignores data scope, returns all. Good.

Now openapi file. Let's build carefully.

We need replace entire docs/api/paths/projects.yaml. We can restructure to include new paths. Let's compose full YAML. Existing file has `/projects` and `/projects/{id}` with duplicated detail schemas. We'll preserve those and add new paths in appropriate order: `/projects`, then `/projects/member-options`, `/projects/options`, then `/projects/{id}` get/patch/delete, then `/projects/{id}/members`, `/projects/{id}/members/{userId}`, `/projects/{id}/tasks`. But OpenAPI doesn't care order. But route order in controller must static before :id; in YAML we can order similarly.

Need keep path `/projects/{id}` parameters. We can copy existing exactly. Could be quite large. Since output entire file, need include all.

Let's perhaps use YAML anchors to avoid massive duplication? Risk. Duplicating huge detail schema for addMember and maybe tasks? `get` and `patch` already duplicate. We'll copy for addMember. For tasks no need detail.

Could define a `ProjectDetail` schema at top-level within the path using `x-...`? Not allowed. So duplicate.

Maybe we can reduce by using `$ref` to `'#/components/schemas/Project'` if components predefine? We don't know. Check existing docs/api/components? Not provided. Could exist `ProjectDetail` in openapi base? Probably not since paths inlines. To avoid missing ref, use inline. We'll duplicate.

Need for POST /projects create 201 response existing detail. We'll keep. For POST /projects/{id}/members, response 201 should be detail. We'll duplicate detail schema. Could be same as GET detail. We'll copy exactly.

OpenAPI syntax: `type: [string, 'null']` existing maybe redocly accepts. We'll retain.

For member-options/options/tasks, use inline.

Let's write `docs/api/paths/projects.yaml` full.

Now test file. Need ensure tests are no skip/only/todo, no expect(true). Use expect. Use `res.json<T>()`. Need type safety? Test file TS strict. We can define interfaces maybe. We'll use inline type casts.

Need import FastifyInstance type; afterAll etc.

Let's carefully craft test file. We should avoid using `beforeAll` 120000 okay.

Let's define constants and variables.

Pseudo:

```ts
import { afterAll,beforeAll,describe,expect,it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id: number; }

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let bossId,... eEId, salesId, otherPmId;
let managerRole? no need.
let p1Id,p2Id,p3Id,p4Id,periodId;
let group1Id, group2Id maybe; for org_unit assignments.
let taskEAId? maybe not.
```

Helper:

```ts
function cookie(userId:number, username:string): string {
  const token = fastify.jwt.sign({ sub:userId, username, tv:0});
  return `rdw_session=${token}`;
}
async function request(method:'GET'|'POST'|'DELETE'|'PATCH', url:string, userId:number, username:string, payload?: unknown) {
  return fastify.inject({
    method,url,
    headers:{cookie:cookie(userId,username), ...(method !== 'GET' ? {'x-requested-with':'rdw'}:{}), ...(payload !== undefined ? {'content-type':'application/json'}:{})},
    ...(payload !== undefined ? {payload: JSON.stringify(payload)} : {}),
  });
}
```

We can define `get` and `post` and `del`. Use method.

`seedRole`, `grant`, `insertUser` similar. Need insert permission codes. For boss '*' insert and grant.

`insertTask` similar with unique taskNo. We need maybe `predecessor` default. Use `taskSeq`.

BeforeAll:
- create db/app.
- insert permission codes. Need `'*'` conflict? Existing does `ON CONFLICT (code) DO NOTHING`.
- create org units.
- roles...
- users.
- assign org units: groupLeader,eA,eB -> group1; eC,eD,eE,otherPm -> group2; manager,boss,sales no org? optional. Fine.
- period.
- projects P1 active pm eA; P2 active pm otherPm; P3 paused pm eA; P4 completed pm eA.
- project_member P1: eB member, eC observer.
- tasks:
  - TASK-P1-EB active for eB
  - TASK-P1-EC accepted for eC
  - TASK-P1-EA cancelled for eA
Need perhaps P2 tasks? Not needed for options. P3/P4 no tasks.
- unique task_no; use taskSeq. Use `periodId`.
After all close/drop.

Potential issue `project.status` check constraint: completed allowed. okay.

Test describe.

Let's translate each case.

1:
```
it('member-options 不含 sales、含 eA', async () => {
 const res = await request('GET','/api/projects/member-options', eAId, EA);
 expect(res.statusCode).toBe(200);
 const body = res.json<{items:Array<{id:number;display_name:string}>}>();
 const ids = body.items.map(i=>i.id);
 expect(ids).not.toContain(salesId);
 expect(ids).toContain(eAId);
});
```
2 options eA P1:
```
const res = await get options; body.items some id p1
```
3 eC observer:
```
res = get options eC; ids not contain p1
```
4 eA options P3 paused:
```
res eA; not contain p3
```
5 manager:
```
res manager; ids contain p1 and p2
```
6:
```
res = post `/api/projects/${p1Id}/members` {user_id:eEId, member_role:'member'}
expect 201
const body=res.json<{members:Array<{user_id:number}>}>()
expect(body.members.map(m=>m.user_id)).toContain(eEId)
```
7:
```
same post eE -> 409 code CONFLICT_DUPLICATE
```
8:
```
post {user_id:salesId} -> 400 code VALIDATION_FAILED
```
9:
```
post by eB to add eC? eC already member. But can_manage false -> 403. Use user_id:eEId or eCId; both already member but access first. If target already member doesn't matter. expect 403.
```
Actually after case 6 eE is member; eB is member can't manage. Use eE. Good.
10:
```
post by eD to add eC -> 404 NOT_FOUND
```
11:
```
delete /projects/${p1Id}/members/${eAId} -> 422 RULE_TASK_STATE_INVALID
```
12:
```
delete eB -> 422 (active task)
```
13:
```
delete eC -> 204
```
But note eC is observer with accepted task. Removal should succeed. Good.
14:
```
delete eD -> 404
```
15:
```
get tasks as eB; expect fixed_points number
```
Need after case 13 eC removed; eB remains. Good.
16:
```
get tasks as groupLeader; status 200; body.items[0].fixed_points === null
```
17:
```
get tasks eD -> 404
```
18:
```
get tasks sales -> 403
```
19:
```
post by eA to P4 completed add eE -> 422
```
But maybe P4 eA PM, can_manage true. `getAccess` for P4 visible (PM, not deleted). Status completed; tx then throws. Good.

Potential side effect: case 13 deletes eC from project_member, but case 3 earlier maybe before deletion? Tests order: case 3 before 13. Good.
Case 19 after 13, P4 unaffected. eE already member P1 but P4 add eE, eligible and status completed so 422 before duplicate. Good.

Need ensure all tests no `todo`. Good.

Potential issue in case 15 `fixed_points` maybe number via type parser. But if type parser not registered in test app? `createTestDatabase` registers type parsers; main maybe too. Good.

Potential issue test App initialization: createTestApp marks init.completed. It runs AuthGuard with JWT plugin. Existing projects-read uses same.

Potential issue `fastify.jwt.sign` types include `jwt` module augmentation. Existing test compiles. We'll copy.

Need use `x-requested-with` for POST/DELETE. Yes.

Now code details.

Let's write ProjectsRepository full file. It already has SQL constants and methods. We need add new constants and methods, interfaces. We need keep existing exactly? Yes, appending methods and constants. We can modify file but must preserve existing code behavior. We'll output full.

Let's craft repository carefully.

Define constants after existing ACTIVE_USER_SQL maybe.

```
const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `...`;
const PROJECT_MEMBER_EXISTS_SQL = `SELECT EXISTS(...`;
const INSERT_PROJECT_MEMBER_DETAIL_SQL = `...`;
const DELETE_PROJECT_MEMBER_SQL = `...`;
const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `...`;
const LIST_PROJECT_TASKS_SQL = `...`;
```

Need be careful with SQL newlines/indent.

`PROJECT_OPTIONS_SQL`:
```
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
```
Does PostgreSQL allow boolean param `$2` directly? yes.

`LIST_PROJECT_TASKS_SQL`:
```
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
```

`plan_days` numeric; type parser number. In `ProjectTaskRow` define `plan_days: number`. The query result may actually string if parsers not registered. We'll convert in `toFiniteNumber`. For non-null.

`fixed_points`: may be number | null. We can return.

Need `ActiveUserRow`, `ProjectOptionRow`, `ProjectMemberDetailRow`, `ProjectTaskRow`. Add near interfaces.

Methods:
```
async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
 const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
 return result.rows;
}
```
Should we filter? no.

```
async listProjectOptions(q, userId, hasProjectEdit): Promise<ProjectOptionRow[]> { ... [userId, hasProjectEdit] }
```
`ProjectOptionRow` id number etc.

`projectMemberExists`:
```
async projectMemberExists(q, projectId, userId): Promise<boolean> {
 const result = await q.query<{exists:boolean}>(PROJECT_MEMBER_EXISTS_SQL,[projectId,userId]);
 return result.rows[0]?.exists ?? false;
}
```
`insertMember`:
```
async insertMember(q, input:{projectId:number;userId:number;role:'member'|'observer';now:Date}): Promise<ProjectMemberDetailRow> {
 const result=await q.query<ProjectMemberDetailRow>(INSERT_PROJECT_MEMBER_DETAIL_SQL,[input.projectId,input.userId,input.role,input.now]);
 return result.rows[0]!;
}
```
`deleteMember`:
```
async deleteMember(q, projectId, userId): Promise<void> { await q.query(DELETE_PROJECT_MEMBER_SQL,[projectId,userId]);}
```
`countActiveTasksForMember`:
```
async countActiveTasksForMember(q, projectId, userId): Promise<number> {
 const result = await q.query<{count:number}>(COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,[projectId,userId]);
 return result.rows[0]?.count ?? 0;
}
```
`listProjectTasks`:
```
async listProjectTasks(q, projectId, showPoints): Promise<ProjectTaskRow[]> {
 const result = await q.query<ProjectTaskSqlRow>(LIST_PROJECT_TASKS_SQL,[projectId,showPoints]);
 return result.rows.map(row => ({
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
  predecessor_task_id: row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
  predecessor_lag_days: Number(row.predecessor_lag_days),
 }));
}
```
Need TypeScript types: define `ProjectTaskSqlRow` maybe with start_date unknown etc.

But if `start_date` typed string, `formatDate` accepts unknown:
```
private formatDate(value: string | Date | null): string {
  if (value === null) return '';
  if (typeof value === 'string') return value.slice(0,10);
  return value.toISOString().slice(0,10);
}
```
But `value.toISOString` if Date. Good. However if type parser returns string, okay.

`toNumber(value: number | string | null): number`:
```
private toNumber(value: number | string | null): number {
 if (value === null || value === undefined) return 0;
 const parsed = typeof value === 'number' ? value : Number(value);
 return Number.isFinite(parsed) ? parsed : 0;
}
```
For plan_days always number, fallback 0. For fixed_points nullable not call with null. Good.

Maybe `progress` integer, bigint? no.

But `id` already number due parser; Number(row.id) safe. For `predecessor_task_id` maybe number due parser; Number. Good.

Need avoid `Number.isFinite(parsed)` with parsed type number; okay.

Now service full file. We'll add methods and use repository. Need import maybe `type AddProjectMemberBody` from dto. Current service imports `ProjectCreate, ProjectListQuery, ProjectUpdate`. Add `AddProjectMemberBody`. We already import hasPermission.

Let's plan method implementations precisely.

Add interface maybe `Actor` exists.

Methods:

```
  async listMemberOptions(_actor: Actor) {
    const candidates = await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{id:number; display_name:string}> = [];
    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(candidate.id);
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({ id: candidate.id, display_name: candidate.display_name });
      }
    }
    return { items };
  }
```
`_actor` to avoid unused. But maybe don't include actor? Controller calls with request.user. Service method can take actor? Spec says methods `listMemberOptions` maybe no arg or actor? We'll accept `_actor` to match `Actor` usage. Fine. But TS noUnusedParameters? likely ESLint maybe no-unused-vars; underscore allowed? Example? Work-types `list(query)` no actor. Better define method without actor? Controller can call `this.projectsService.listMemberOptions()`; spec says method exists, no signature. Simpler no arg. But consistency? We'll define `async listMemberOptions(): Promise<...>`. Controller calls no request.user. Fine. The guard ensures project.view. The user doesn't matter. Same for options? options needs actor.id, so takes actor.
`listMemberOptions` no actor.

For `listProjectOptions(actor)`:
```
 const context=await this.permissionService.getCurrentUserContext(actor.id);
 const globalEdit = hasPermission(context.permissions,'project.edit');
 const items=await this.repository.listProjectOptions(this.db, actor.id, globalEdit);
 return {items};
```
Good.

`addMember(actor, projectId, dto)`:
```
 const access=await this.getAccess(actor.id,projectId);
 if(!access.visible) throw new AppError('NOT_FOUND','项目不存在');
 if(!access.can_manage) throw new AppError('PERM_FORBIDDEN','没有执行该操作的权限');
 await this.db.tx(async(q)=>{
   const current = await this.repository.findProjectForWrite(q,projectId);
   if(!current) throw new AppError('NOT_FOUND','项目不存在');
   if(current.status==='completed'||current.status==='cancelled') throw new AppError('RULE_TASK_STATE_INVALID','项目已结束，不能修改');
   const role = dto.member_role; // schema default ensures member
   await this.assertEligibleMembers(q,[dto.user_id]);
   if(await this.repository.projectMemberExists(q,projectId,dto.user_id)) throw new AppError('CONFLICT_DUPLICATE','已经是项目成员');
   const now=this.clock.now();
   await this.repository.insertMember(q,{projectId,userId:dto.user_id,role,now});
   await this.auditService.write({actorId:actor.id,action:'project.member_add',targetType:'project_member',targetId:String(projectId),after:{project_id:projectId,user_id:dto.user_id,member_role:role}},q);
 });
 return this.get(actor,projectId);
```
Need if insertMember returns member but we ignore; okay maybe TS noUnused? assign const? To avoid unused, `await this.repository.insertMember(...)`. fine.

Wait `dto.member_role` type from zod default. Type inference optional? With `.default('member')`, `z.infer` should be `string`? Actually if optional with default, output member_role: string. Good. But in service parameter, define `AddProjectMemberBody` type with member_role maybe `'member'|'observer'`. We'll define type.

`removeMember(actor, projectId, userId)`:
```
 const access=await this.getAccess(actor.id,projectId);
 if(!access.visible) throw ...
 if(!access.can_manage) throw ...
 await this.db.tx(async(q)=>{
  const current = await this.repository.findProjectForWrite(q,projectId);
  if(!current) throw NOT_FOUND;
  if(current.pm_id===userId) throw RULE...
  if(!(await this.repository.projectMemberExists(q,projectId,userId))) throw NOT_FOUND '成员不存在';
  if(await this.repository.countActiveTasksForMember(q,projectId,userId)>0) throw RULE '该成员还有未完成的项目任务';
  await this.repository.deleteMember(q,projectId,userId);
  await this.auditService.write({actorId, action:'project.member_remove',targetType:'project_member',targetId:String(projectId),before:{project_id:projectId,user_id:userId}},q);
 });
```
Need status check? Spec no. Good.

`listProjectTasks(actor, projectId)`:
```
 const access=await this.getAccess(actor.id,projectId);
 if(!access.visible) throw NOT_FOUND;
 const items=await this.repository.listProjectTasks(this.db,projectId,access.show_points);
 return {items};
```
Controller returns.

Potential issue addMember `return this.get(actor, projectId)` after transaction; but `get` calls permissionService.getCurrentUserContext and repository.findDetailBase/listMembers. Fine.

Potential issue `assertEligibleMembers` calls permissionService for target user inside transaction. It uses q and permissions. Fine.

Potential issue `member_role` default from ZodValidationPipe in controller: if body missing member_role default gets applied? Zod default works on body object if field absent? Zod object with optional().default works for body input object, but if body itself optional? yes, the object has default for missing key. The pipe receives parsed body. Good.

Need add DTO type imports. Let's craft dto file full.

```
import { z } from 'zod';
... existing
export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member','observer']).optional().default('member'),
});
export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});
export type ProjectMemberPathParams = z.infer<typeof ProjectMemberPathParamsSchema>;
```
Potential issue `z.number()` vs body from JSON is number; okay. Existing uses `z.number()`. Good. Should we `trim()`? no.

Could use `user_id: z.coerce.number().int().positive()`? Body JSON number; z.number ok. Spec says number. Use z.number.

Now controller full. Need import `Patch` maybe already, `Delete` etc. Add types.

Let's craft controller. Ensure method order: after list `@Get()`, add member-options, options, then `@Get(':id')`, then existing get/create/update/delete? Actually static GET should be before `@Get(':id')`, so we'll insert before existing `get`. The current file has list then get. We'll paste static after list and before get. Add members and tasks after get maybe. But `GET /projects/:id/tasks` could be after `@Get(':id')`; okay. POST members after create maybe; DELETE after remove maybe or before remove? No conflict. But `DELETE ':id/members/:userId'` could be declared after `@Delete(':id')`? Nest route matching literal segments ensures okay, but `Delete(':id')` static path has one segment; member route has three. The order doesn't matter for different path depth. But to be safe, declare member/task routes before `@Delete(':id')`? Could. We can structure:
- @Get()
- @Get('member-options')
- @Get('options')
- @Get(':id')
- @Post()
- @Patch(':id')
- @Delete(':id')
- @Post(':id/members')??? If `@Post()` and `@Post(':id/members')` no conflict. But if `@Patch(':id')`, no.
- @Delete(':id/members/:userId') and @Delete(':id') no conflict (different segments count).
- @Get(':id/tasks') maybe after get. Fine.

But static route order only GET. We'll insert both before `:id`. For members tasks, after get. okay.

Potential issue controller class @RequirePerm('project.view') and new methods no additional permission; good.

Need import `ProjectIdParamSchema` already. Add `AddProjectMemberBodySchema`, `ProjectMemberPathParamsSchema`, types.

Let's craft controller:

```
  @Get('member-options')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id')
  async get(...) ...
...
  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema)) body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema)) params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(request.user, params.id, params.userId);
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
```
Need `@Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))` without name? Nest supports param decorator with pipe only? In existing code, `@Param('id', pipe)` used. For entire params object, `@Param(new ZodValidationPipe(...))` should work in Nest? Generally `@Param()` without key returns object, can use pipe. But `@Param(new ZodValidationPipe(...))` maybe valid. Existing examples? Not given. NestJS ParamDecorator can be used with pipe as second arg or with pipe only? `@Param('id', MyPipe)` and `@Param(MyPipe)` maybe supported by TypeScript overload? I think `@Param(...pipes: PipeTransform[])` returns. Yes. We'll use `@Param(new ZodValidationPipe(ProjectMemberPathParamsSchema)) params: ProjectMemberPathParams`.
Alternative safer: `@Param('id', new ZodValidationPipe(...)) id` and `@Param('userId', new ZodValidationPipe(...)) userId`. Then we don't need object schema? But DoD requires `ProjectMemberPathParamsSchema` exists. Even if not used? It says DTO file add schema; DoD #5 maybe just exists. But better use it. Could use separate: 
```
  @Delete(':id/members/:userId')
  async removeMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Param('userId', new ZodValidationPipe(ProjectIdParamSchema)) userId: number,
    ...
  )
```
But `ProjectIdParamSchema` for both, no object schema used. To satisfy DoD #5 maybe create schema but not use? Hmm. Use schema with object maybe compile okay. I need know Nest param pipe-only syntax. Let's recall: `@Param(PipeA, PipeB) param: any` is valid; no key means entire object. Example `@Body(ValidationPipe) createCatDto`. For `@Param`, yes `@Param(ParseIntPipe) id`? Actually ParseIntPipe needs key. The decorator signature allows `@Param(property?: string, ...pipes: PipeTransform[])`. If property omitted, pipe-only works? I think yes: `@Param(new ValidationPipe()) params`. TypeScript decorators: `Param` function has overload `Param(...pipes: PipeTransform[])`. Should compile. We'll use that.

But maybe eslint? okay.

For `@Param('id', new ZodValidationPipe(ProjectIdParamSchema))` for addMember. Good.

Need parse query? none.

Now service method signatures: `listMemberOptions(): Promise<{items:...}>`. `addMember(actor: Actor, projectId: number, dto: AddProjectMemberBody): Promise<ReturnType<ProjectsService['get']>>`? We can just let infer return. To avoid complex type, define methods without explicit return; TS infer. But noImplicitAny okay. We can use explicit for clarity:
```
async listMemberOptions(): Promise<{ items: Array<{ id: number; display_name: string }> }> { ... }
```
`addMember` return type inferred. Fine.

Need avoid `@typescript-eslint/require-await`? methods have await. okay.

Potential issue `AbortController` no.

Now test file: Need `res.json<{code:string}>()`. okay.

Potential issue `FastifyInstance` and `fastify.jwt.sign` type augmentation missing if not imported `@fastify/jwt`? Existing projects-read doesn't import @fastify/jwt, just uses fastify.jwt.sign; types perhaps loaded globally from package. We'll copy exactly.

Potential issue `fastify.inject` method returns LightMyRequest response but `res.json<T>()` exists. Existing uses. fine.

Now produce full files.

But before output, consider if we should modify projects.module.ts. Spec allowed, but says 02A module not modify. It currently providers include `PermissionService` not? Wait ProjectsService injects PermissionService, but module does not provide/import PermissionService. How did current code pass? Maybe RbacModule is global. ProjectsModule imports DbModule, AuditModule. If RbacModule global, okay. We shouldn't modify.

Potential concern: projects.service.ts currently imports `type ProjectCreate, ProjectListQuery, ProjectUpdate` and `ProjectsRepository`. Need add `AddProjectMemberBody` import. Fine.

Potential concern: service `listMemberOptions` no actor, but controller no request user. We need ensure `permissionService` used. Fine.

Potential concern: `listMemberOptions` calls repository `listActiveUsersWithProjectView` and then `getCurrentUserContext` for each user in loop. For sales users, `getCurrentUserContext` may query roles and overrides. If user has no roles, still returns `permissions: []`, `scopes: [undefined?]`. Need inspect shared resolveEffectivePermissions maybe dataScope default `'self'`. We don't need scopes. `hasPermission` handles empty. fine.

Potential issue for `assertEligibleMembers` used by addMember: target user may be manager, boss etc with project.view. It queries `isActiveUser`. Good. But if target is BOSS with '*' and active, eligible. Fine.

Potential issue `assertEligibleMembers` already creates contexts and checks project.view. For addMember target eE active -> passes. For sales -> fails. Good.

Potential issue `listProjectOptions` repository SQL uses `$2` in boolean and `$1` in `p.pm_id = $1` and subquery `pm.user_id = $1`. Same type, okay.
Potential issue `p.pm_id = $1` comparison bigint vs param number. pg knows $1 is bigint from first? It sees p.pm_id bigint = $1? Parameter type inference might be ambiguous because also subquery pm.user_id bigint = $1; both bigint. Fine.

Potential issue `LIST_PROJECT_TASKS_SQL`: `CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END` has `$2` boolean only. Good. But `NULL::numeric` may not need cast? okay. `t.fixed_points` numeric field. Return type numeric; type parser to number. Good.

Potential issue `order by t.start_date ASC, t.id ASC` start_date type date. fine.

Potential issue `listMembers` in existing repo includes PM even if no project_member; addMember returns get() and members includes eE. Good.

Now OpenAPI contract for POST member response: We need ensure return of addMember `this.get(actor, projectId)` includes deliverable etc. We'll define full detail. Let's copy from current `getProject` response exactly and use in path `/projects/{id}/members` post 201. The current file duplicated detail for GET and POST create and PATCH. We'll create another duplicate. Long but okay.

Could we perhaps add a shared schema in `components` within `projects.yaml`? In OpenAPI, a path item can define `components`? No, components must be at root of document. Since this file is merged into root, `components` at top-level not inside paths will be merged? Let's check `openapi-merge.mjs` maybe merges paths from file only, discarding other top-level keys? It might only read paths. We don't know. Better inline.

Thus full YAML is huge. But okay.

Let's assemble docs file. We can reuse existing path blocks. I'll reconstruct.

Need ensure all path keys begin with `/projects`. Path file likely just paths. We'll keep.

For error responses, use `$ref`. Fine.

Let's now write JSON meta. Concerns: maybe ambiguous about addMember return; we follow correction. Also repository method name `listActiveUsersWithProjectView` returns active users and service filters permissions after; name slight mismatch but meets DoD. We'll mention.

Need ensure no needs context. We can proceed.

Now output. But before final, let's think deeply about potential typecheck/lint issues.

### TypeScript strict in service
Current service file has `private isUniqueViolation(error: unknown): boolean { ... }`. We'll preserve. We'll add methods.

In `addMember`, `dto.member_role` type maybe optional? Let's define DTO:

```
export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});
export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;
```

`z.infer` type:
- user_id: number
- member_role: "member" | "observer"
Since default applied output type makes it required. Good.

Service `const role = dto.member_role;`.

Controller body pipe returns `AddProjectMemberBody`. Good.

In `listProjectTasks`, repository method return type maybe `ProjectTaskRow[]`. We'll define.

### repository type interfaces
Let's define:
```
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
```
Maybe add internal:
```
interface ProjectTaskSqlRow {
  id: number | string;
  task_no: string;
  title: string;
  category: string;
  owner_id: number | string;
  owner_name: string;
  status: string;
  progress: number | string;
  start_date: string | Date | null;
  due_date: string | Date | null;
  plan_days: number | string | null;
  fixed_points: number | string | null;
  predecessor_task_id: number | string | null;
  predecessor_lag_days: number | string | null;
}
```
But we can use `ProjectTaskRow` directly for query and map. TypeScript won't know row start_date maybe string|Date? We cast to interface; no compile issue. But postgres driver returns unknown but generic. It's okay but inaccurate. We can define `ProjectTaskSqlRow` with `start_date: string | Date | null` etc. Then map. More code but safer strict.

Let's not overcomplicate: When we call `q.query<ProjectTaskRow>(sql, params)`, TypeScript treats rows as ProjectTaskRow, even if actual values may be strings. Then `this.toNumber(row.plan_days)` expects number|string|null; if row.plan_days typed number, fine. But if `row.start_date` string, `formatDate` accepts string. Good. `row.fixed_points` typed number|null; toNumber accepts number|string|null. fine. `row.predecessor_task_id` typed number|null; `Number(row.predecessor_task_id)` okay. No compile issue.
`row.id` etc typed number; `Number` okay.
We can keep.

`formatDate`:
```
private formatDate(value: string | Date | null): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}
```
But row.start_date typed string due interface, so `value.toISOString` branch unreachable? TypeScript sees value type `string | Date | null`, we pass row.start_date typed string, but function parameter union includes Date. The branch compiles. Fine. If actual Date, `.toISOString()` works. Business rule no new Date. okay.

`toNumber`:
```
private toNumber(value: number | string | null): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
```
For fixed_points null handled before.
`predecessor_lag_days: Number(row.predecessor_lag_days)`. If `null`? Should not null due default not null. interface number. fine.

Potential `joined_at` Date in returned row from insert `RETURNING`. type parser timestamptz default Date object. Good.

Potential `LIST_PROJECT_TASKS_SQL` returning `progress` integer number. Good.

Now service `listMemberOptions` returns items sorted? Repository candidates sorted by display_name, but filtering doesn't change order. Good. Could sort explicitly in JS to be sure:
```
items.sort((a,b)=>a.display_name.localeCompare(b.display_name,'zh-CN') || a.id-b.id)
```
But if repository already sorted, no need. Yet spec says display_name asc. SQL order suffices. We'll keep maybe no extra sort. But `localeCompare` maybe. Not needed.

Potential issue `listProjectOptions` returns all active for manager regardless data scope. Spec says manager project.edit. Good.

Potential issue `getAccess` for eB add member: eB P1 member can_manage false. Good.

Potential issue `getAccess` for eD non-member with self; false. Good.

Potential issue `getAccess` in addMember for completed project with eA PM: visible true can_manage true. Then tx status completed -> 422. Good.

Potential issue `removeMember` deleting eC observer with accepted task. `getAccess` for eA PM can_manage true. tx current.pm_id eA != eC; member exists; countActive tasks for eC = 0 because accepted status, delete success. Good.

Potential issue deleting eC after case 13 may affect case 16? Group leader tasks show fixed points null; tasks list only depends project; not member membership. group_leader visibility via group where eA in group. okay.
Potential issue after deleting eC, project member_count in get response for addMember maybe changed, not relevant.

Potential issue tests order: Vitest runs tests in definition order, likely. If random order? By default sequential definition. Good.

Now could `createTestApp` run migrations for each test file independently separate DB. yes.

Potential issue in test beforeAll when inserting `permission` codes, `*` maybe code length? permission table code maybe varchar. Existing does. fine.

Potential issue `org_unit` table columns: might require `parent_id` nullable, `type` enum text/check. Existing projects-read uses. fine.

Potential issue app_user `username` etc unique. Names across test not conflict? New test uses different prefix maybe `pm_` to avoid? DB is separate, but no matter. We should use `proj2_` prefix to avoid confusion. Fine.

Potential issue `period` table may require status only maybe `month` unique. Insert one. okay.

Potential issue task insert `category` check allowed 'A'. good.
Potential issue `work_type_snapshot` jsonb might require object with certain fields? Existing uses `'{}'` and works. good.
Potential issue `dod_snapshot` jsonb, existing uses `'[]'`. good.
Potential issue `task_no` unique; use `TSK-...`. fine.

Potential issue `work_type_code` in task maybe foreign key to work_type table? In migration 0005 says `work_type_code text not null`, no FK. Existing tests likely no work_type rows inserted? They insert tasks with `'WT'` but maybe no work type row. Existing projects-read did and passes, so okay.

Potential issue test 15 first item fixed_points number. Type parser registers numeric -> number. But our repository `listProjectTasks` maps `toNumber(row.fixed_points)`, so if parser returns string, works. Good.

Potential issue test 15 `typeof body.items[0].fixed_points === 'number'` - if `fixed_points` null? For eB member show_points true, SELECT CASE WHEN $2 THEN fixed_points ELSE null -> fixed_points number. good.

Potential issue test 16 group_leader show_points false -> fixed null. Good.

Potential issue in OpenAPI `fixed_points` type: `type: [number, 'null']` perhaps Redocly syntax okay. Existing uses `type: [string, 'null']`. Follow.

Now let's write files.

Need ensure no modifications outside. We'll output only allowed files. We won't output module (unchanged). But DoD? "projects.module.ts" allowed but not required. Good.

Let's produce meta JSON with files list:
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- docs/api/paths/projects.yaml
- apps/api/test/projects-members.spec.ts

Concerns:
- `listActiveUsersWithProjectView` repository method only queries active users; permission filtering done in service using PermissionService per spec.
- addMember returns project detail per 总管修正 #4, so OpenAPI POST member 201 uses project detail rather than original member object.
- We did not modify projects.module.ts.

Need self_review mention DoD.

Now output final with code blocks.

Let's craft controller full content. Ensure no trailing syntax.

Let's draft controller:

```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectUpdateSchema,
  type AddProjectMemberBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectUpdate,
} from './projects.dto';
import { ProjectsService } from './projects.service';
...
```

Then methods exactly.

Service full content: We need preserve existing. We'll append new methods after `getAccess` maybe? Could insert before `create`. We'll need modify imports add `AddProjectMemberBody`. Current import:
```
import type {
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
```
Add `AddProjectMemberBody`.

We need ensure we use imported `AddProjectMemberBody`. Good.

Methods location: after `getAccess` and before `create` maybe. We'll insert `listMemberOptions`, `listProjectOptions`, `addMember`, `removeMember`, `listProjectTasks` after `getAccess`. But `addMember` calls `this.get`, which is defined later. In JS class methods can reference methods declared later. okay. Could define after `get`? The method order doesn't matter. We can place after `getAccess`. Fine.

But `create` uses `assertEligibleMembers` private defined later. Fine.

Let's write service carefully.

Need potential no-unused `q` in `removeMember`? We use q.

Potential `projectMemberExists` method not in spec list but okay.

Now repository full content: We'll include all existing methods unchanged and new. We need be careful not to accidentally alter existing SQL. We'll paste existing plus additions.

Let's write repository in full from existing, adding constants and methods.

Because the provided existing is long. We'll reproduce.

Potential issue `ACTIVE_USER_SQL` constant name? We mention `ACTIVE_USERS_SQL`. Good.

Now DTO full.

Now docs YAML is longest. Need craft without mistakes.

Let's draft docs YAML maybe by appending after `/projects/{id}`? We need output full file. I'll write from scratch.

I must ensure YAML indentation and quotes.

Let's start:

```
/projects:
  get:
    operationId: listProjects
...
```

We'll preserve existing `/projects` block exactly as provided, but since I can't copy from prompt? I can read. Need include all existing definitions. I'll copy carefully. The provided file uses 2-space indent. We'll maintain.

Due to length, maybe not necessary to duplicate every property exactly? D4 openapi check may only check paths/operations, not schema. But redocly lint might validate schema, `required` etc. Existing passed. If I alter response schemas, redocly may not care. We can simplify schemas? But "不改动任务卡以外的接口路径、请求参数和返回字段" and "只追加". We shouldn't change existing. So copy existing blocks exactly. We'll not alter existing for `/projects` and `/projects/{id}`. Add new paths.

I can maybe use an anchor to reuse detail schema, but existing doesn't. Could be acceptable as long as redocly supports YAML anchors. But safer not to alter. Use duplication.

I can reduce new member add response to just `{}`? But contract should be complete. We need match actual. We'll duplicate detail schema. This is long, but okay.

Maybe we can define new path `POST /projects/{id}/members` response as:
```
'201':
  description: 成功
  content:
    application/json:
      schema:
        $ref: '#/components/schemas/ProjectDetail'
```
Do we know if component exists? Not in provided file. Could cause `redocly lint` unresolved ref. Avoid.

Thus duplicate.

Let's maybe use a YAML anchor for project detail within this file to avoid huge duplication and no unresolved ref. Eg:
```
x-project-detail: &project-detail
  type: object
  ...
```
But OpenAPI parser ignores `x-` at root? We can't define under paths. YAML anchors can be defined inside one path and referenced later within same file? Example:
```
/projects/{id}:
  get:
    responses:
      '200':
        content:
          application/json:
            schema: &projectDetail
              type: object
              ...
...
/projects/{id}/members:
  post:
    responses:
      '201':
        content:
          application/json:
            schema: *projectDetail
```
This is valid YAML and avoids duplication. Does Redocly/our merge support anchors? It likely parses YAML with anchors. But the merge script may convert to JSON and anchors resolved. It might preserve. This is a risk but probably fine. However existing codebase doesn't use anchors, so to avoid unforeseen, use duplication.

We'll use duplication. It's long but okay.

Maybe we can shorten detail response for addMember to only fields used by test (`id`, `members`) plus maybe full? contract should be consistent. But "项目详情" means full detail. However openapi_proj_check might only compare operationIds/routes, not schema. Redocly won't fail if missing properties. But D1 DoD may inspect spec. Better full.

Let's copy full detail schema from GET /projects/{id} and use for new POST. It's about 150 lines. Fine.

Now test file. Need ensure `request` helper method type `payload` with JSON. We'll use.

Potential issue `fastify.jwt.sign` may complain `sub` property number? existing.

Let's write test with perhaps local interfaces.

Full test file draft:

```ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id: number; }

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let bossId!: number;
...
const BOSS='pm2_boss'; etc
...
function cookie...
async function call(method: 'GET'|'POST'|'DELETE', url, userId, username, payload?)...
```

Need if payload is undefined for GET, no content-type. For DELETE with no payload no content-type. Fine.

BeforeAll seed.

Let's write `insertTask` with `taskSeq`.

In seed permission codes:
```
for (const code of ['*','project.view','project.create','project.edit','project.delete']) {
 await db.pool.query(`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`, [code]);
}
```
The `permission` table may not have unique `code`? Existing uses ON CONFLICT (code). good. But maybe `permission.code` primary key, unique. fine.

Role creation:
```
const bossRole = await seedRole('boss','all'); await grant(bossRole,'*');
const managerRole = await seedRole('manager','team'); ...
const groupLeaderRole = await seedRole('group_leader','group'); ...
const engineerRole = await seedRole('engineer','self'); ...
const salesRole = await seedRole('sales_ops','related');
```
Need seed role function:
```
async function seedRole(code:string,scope:string):Promise<number> {
 const result = await db.pool.query<IdRow>(
  `INSERT INTO role (code,name,description,data_scope,is_default,is_immutable,is_active)
   VALUES ($1,$1,'', $2,true,false,true)
   RETURNING id`, [code,scope]);
 return result.rows[0]!.id;
}
```
Works as existing.

`insertUser`:
```
async function insertUser(username:string, roleId:number, orgUnitId?:number): Promise<number> {
 const result= await db.pool.query<IdRow>(`INSERT INTO app_user (username,display_name,password_hash,status,primary_role_id,token_version) VALUES ($1,$1,'hash','active',$2,0) RETURNING id`,[username,roleId]);
 const id=result.rows[0]!.id;
 await db.pool.query(`INSERT INTO user_role (user_id,role_id,is_primary) VALUES ($1,$2,true)`,[id,roleId]);
 if(orgUnitId !== undefined) await db.pool.query(`UPDATE app_user SET org_unit_id=$1 WHERE id=$2`,[orgUnitId,id]);
 return id;
}
```
Could set org directly in insert? app_user has org_unit_id column. We can include. Simpler helper accepts orgUnitId and includes in insert:
```
INSERT INTO app_user (username,display_name,password_hash,status,primary_role_id,token_version,org_unit_id) VALUES ($1,$1,'hash','active',$2,0,$3) RETURNING id
```
If org null? Use separate updates as existing. We'll do update.

Need group1/group2 create before users.

`insertTask`:
```
async function insertTask(projectId:number, ownerId:number, fixedPoints:number, status:string, progress:number, startDate:string): Promise<number> {
 taskSeq += 1;
 const taskNo = `TASK-M-${String(taskSeq).padStart(3,'0')}`;
 const result = await db.pool.query<IdRow>(
  `INSERT INTO task (task_no,title,owner_id,project_id,category,work_type_code,work_type_snapshot,fixed_points,priority,status,start_date,due_date,plan_days,progress,dod_snapshot,created_by,period_id)
   VALUES ($1,$2,$3,$4,'A','WT','{}'::jsonb,$5,'P2',$6,$7,'2025-01-10',1.0,$8,'[]'::jsonb,$3,$9)
   RETURNING id`,
  [taskNo, `任务${taskNo}`, ownerId, projectId, fixedPoints, status, startDate, progress, periodId]
 );
 return result.rows[0]!.id;
}
```
But `INSERT` placeholders count: columns 16? Let's count:
1 task_no
2 title
3 owner_id
4 project_id
5 category
6 work_type_code
7 work_type_snapshot
8 fixed_points
9 priority
10 status
11 start_date
12 due_date
13 plan_days
14 progress
15 dod_snapshot
16 created_by
17 period_id
Values:
$1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9
That's 17 placeholders but `$9` refers to periodId. Our params array has [taskNo,title,ownerId,projectId,fixedPoints,status,startDate,progress,periodId] so $1..$9. Good. `$3` appears twice? We use owner_id = $3 and created_by = $3; that's same parameter used in both places same type bigint, okay. The spec note says same `$n` not used in different types. Both bigint, fine.
`due_date` hardcoded '2025-01-10', plan_days 1.0. start_date $7. Good.
`category 'A'`, work_type_code 'WT'. Good.

But for P1 tasks, we need one eB active, one eC accepted, one eA cancelled. Use different start dates.

```
await insertTask(p1Id, eBId, 20, 'active', 50, '2025-01-01');
await insertTask(p1Id, eCId, 15, 'accepted', 0, '2025-01-02');
await insertTask(p1Id, eAId, 5, 'cancelled', 0, '2025-01-03');
```
No task for P4 needed.

Now tests.

Need helper `options` etc. Use `call`.

For POST payload type:
```
interface MemberPayload { user_id:number; member_role?: 'member'|'observer';}
```
Not necessary.

Let's craft all 19.

Potential issue test #13 deleting eC after test #12. eC has accepted task, okay. But eC is observer and show_points false. delete endpoint doesn't care member_role. good.
Potential issue after test #6 eE member. Then test #8 add sales: eligibility fails before duplicate. okay.
Potential issue test #9 eB add eE, eE already member, but access check first. `getAccess` for eB returns visible true can_manage false -> throws 403. good.

Potential issue test #10 eD add eC: eD non-member getAccess false -> 404. Good.
Potential issue test #14 eA delete eD: eA can_manage; current pm eA not eD; projectMemberExists false -> 404.
Potential issue test #11 eA delete eA: current.pm_id = eA; first PM check -> 422. good.
Potential issue test #12 eA delete eB: current.pm_id eA; member exists; countActiveTasksForMember for eB status active -> 1 -> 422. good.
Potential issue test #19 P4 completed; eA add eE. getAccess visible PM. tx findProjectForWrite returns status completed. throw 422. good.

Need ensure test #15 after test #13 eB member remains. yes.
Potential issue `listProjectTasks` for eB access show_points true, but `getAccess` uses `resolveProjectAccess`. eB member_role on project_member = 'member'. Good.
Potential issue group_leader `show_points` false because scope group inScope true. good.

Now output.

Let's ensure no `expect(true)`. All assertions meaningful.

Now maybe an issue: In test, helper `call` with method DELETE and payload undefined. We set `'x-requested-with'`. Fastify route expects write header. good.
For POST with payload, `payload` set to JSON string, content-type. good.

Potential issue `fastify.inject` with method type union. fine.

Now let's prepare actual code.

One more thought: `ProjectsRepository.listProjectTasks` returns `ProjectTaskRow[]` with `progress` number. Type parser int4 returns number. Good.

One more thought: `INSERT_PROJECT_MEMBER_DETAIL_SQL` CTE with `ins` returning user_id etc. `joined_at` timestamptz and type parser default Date. Good.

One more thought: `listActiveUsersWithProjectView` method name implies filtering but function only active. Reviewers may be fine, but maybe they expect SQL filtering? Spec explicitly says individual filter after. We'll mention in concerns.

One more thought: `PermissionService.getCurrentUserContext` may invoke cache from AsyncLocalStorage. In test requests, AuthGuard runs `runInRequestContext`. Service called inside request, so when `listMemberOptions` loops, cache only for current user, not candidate. For each candidate, `getCurrentUserContext` loads from DB; okay. But our `permissionService` calls make many DB queries. But user count small. Test DB with embedded pg could be slower but fine. 8 users * maybe 3 queries each = 24, okay.

Potential issue inside `addMember`, `assertEligibleMembers` calls `permissionService.getCurrentUserContext(dto.user_id)` while inside transaction. The DB service transaction storage is active. PermissionService queries same client and cache maybe not candidate. okay.

Potential issue after adding member, `return this.get(actor, projectId)` outside tx, no issue.

Now the docs file: long. Let's craft in final.

I'll ensure paths:
- `/projects`
- `/projects/member-options`
- `/projects/options`
- `/projects/{id}`
- `/projects/{id}/members`
- `/projects/{id}/members/{userId}`
- `/projects/{id}/tasks`

The existing `/projects/{id}` has top-level `parameters`. We'll keep after options? The order doesn't matter. But if we place `/projects/member-options` after `/projects/{id}` in YAML, no issue. Spec says routes static before `:id`. For file, maybe D4 checker might expect? It probably checks routes not file order. But to align, put member-options/options before `/projects/{id}`. Then `/projects/{id}`. Good.

Need path parameter object for `/projects/{id}/members/{userId}`:
```
  parameters:
    - name: id...
    - name: userId...
```
and responses.

For `/projects/{id}/tasks` GET, path params id.

For `/projects/{id}/members` POST, path params id and request.

Let's draft new blocks.

For addMember response 201 full detail. We'll copy from `GET /projects/{id}` response schema. To save some duplication in output, maybe write the same properties but maybe omit some? I'd rather full.

Okay.

Now one concern: Existing `/projects/{id}` PATCH response 200 also full detail. We'll preserve. It is already in provided file. Our file will be huge but okay.

Let's now generate the final answer. Ensure Output format: first json, then each file. No markdown code fences around FILE blocks outside? We use `<<<FILE path="...">>>` and `<<<END>>>`. The content can be large.

Let's begin writing.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","docs/api/paths/projects.yaml","apps/api/test/projects-members.spec.ts"],"needs":[],"concerns":["repository 的 listActiveUsersWithProjectView 仅查询 active 用户，真正的 project.view 有效权限过滤按规格在 service 中逐个调用 PermissionService.getCurrentUserContext 完成；方法名满足 DoD。","总管审核修正 4 要求用例 6 返回项目详情，因此 POST /projects/{id}/members 实际返回项目详情而非原规格中的单个成员对象，OpenAPI 已按项目详情描述。","未修改 projects.module.ts，因为既有 RbacModule 为全局模块，PermissionService 注入已可用，且规格明确 02A module 不修改。"]}
```
<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectUpdateSchema,
  type AddProjectMemberBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectUpdate,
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

  @Get('member-options')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
}
```
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
```ts
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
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
    private readonly auditService: AuditService,
    private readonly clock: Clock,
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

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}
```
<<<END>>>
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
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables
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

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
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
```
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
```ts
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});

export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type ProjectMemberPathParams = z.infer<
  typeof ProjectMemberPathParamsSchema
>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).optional().default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z
    .array(z.number().int().positive())
    .max(100)
    .optional()
    .default([]),
  deliverables: z.array(z.string().trim()).optional().default([]),
});

export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;

const ProjectDeliverableSchema = z.object({
  text: z.string().trim(),
  done: z.boolean(),
});

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z.array(ProjectDeliverableSchema).optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });

export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;
```
<<<END>>>
<<<FILE path="docs/api/paths/projects.yaml">>>
```yaml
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
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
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
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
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
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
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
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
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
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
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
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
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
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
    - name: userId
      in: path
      required: true
      description: 成员用户 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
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
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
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
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
```
<<<END>>>
<<<FILE path="apps/api/test/projects-members.spec.ts">>>
```ts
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
let eEId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'pm2_boss';
const MANAGER = 'pm2_manager';
const GROUP_LEADER = 'pm2_group_leader';
const EA = 'pm2_ea';
const EB = 'pm2_eb';
const EC = 'pm2_ec';
const ED = 'pm2_ed';
const EE = 'pm2_ee';
const SALES = 'pm2_sales';
const OTHER_PM = 'pm2_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
  method: 'GET' | 'POST' | 'DELETE',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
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

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId?: number,
): Promise<number> {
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
  if (orgUnitId !== undefined) {
    await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
      orgUnitId,
      id,
    ]);
  }
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
  startDate: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-M-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      startDate,
      progress,
      periodId,
    ],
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
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, group1Id);
  eAId = await insertUser(EA, engineerRole, group1Id);
  eBId = await insertUser(EB, engineerRole, group1Id);
  eCId = await insertUser(EC, engineerRole, group2Id);
  eDId = await insertUser(ED, engineerRole, group2Id);
  eEId = await insertUser(EE, engineerRole, group2Id);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole, group2Id);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-101', '项目成员管理测试P1', 'P1', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-102', '项目成员管理测试P2', 'P2', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-103', '项目成员管理测试P3', 'P3', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-104', '项目成员管理测试P4', 'P4', 'M', 'P2', 'completed', $1, $1, '[]'::jsonb)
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

  await insertTask(p1Id, eBId, 20, 'active', 50, '2025-01-01');
  await insertTask(p1Id, eCId, 15, 'accepted', 0, '2025-01-02');
  await insertTask(p1Id, eAId, 5, 'cancelled', 0, '2025-01-03');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects members', () => {
  it('member-options 不含 sales、含 eA', async () => {
    const res = await call(
      'GET',
      '/api/projects/member-options',
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number; display_name: string }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).not.toContain(salesId);
    expect(ids).toContain(eAId);
  });

  it('options：eA 是 P1 的 PM 时含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toContain(p1Id);
  });

  it('options：eC 为 observer 时不含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eCId, EC);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p1Id);
  });

  it('options：paused 项目不含', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p3Id);
  });

  it('options：manager 含全部 active', async () => {
    const res = await call('GET', '/api/projects/options', managerId, MANAGER);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).toContain(p1Id);
    expect(ids).toContain(p2Id);
  });

  it('PM eA 加 eE → 201', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(201);
    const body = res.json<{ members: Array<{ user_id: number }> }>();
    expect(body.members.map((member) => member.user_id)).toContain(eEId);
  });

  it('重复加 → 409', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('加 sales → 400', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: salesId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('eB（普通成员）加人 → 403', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eBId,
      EB,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD（非成员）加人 → 404', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eDId,
      ED,
      { user_id: eCId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('删除 PM → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eAId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除有 active 任务的成员 → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eBId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除只有 accepted 任务的成员 → 204', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eCId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(204);
  });

  it('删除非成员 → 404', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eDId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：成员看到 fixed_points 数字', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eBId, EB);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    expect(body.items.length).toBeGreaterThan(0);
    expect(typeof body.items[0].fixed_points).toBe('number');
  });

  it('tasks：组长（只读）看到 null', async () => {
    const res = await call(
      'GET',
      `/api/projects/${p1Id}/tasks`,
      groupLeaderId,
      GROUP_LEADER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items[0].fixed_points).toBeNull();
  });

  it('tasks：eD → 404', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eDId, ED);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：sales → 403', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, salesId, SALES);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('completed 项目加成员 → 422', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p4Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});
```
<<<END>>>