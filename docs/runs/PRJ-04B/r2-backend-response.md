# PRJ-04B 第 2 轮 backend 原始回复（2026-12-15 19:43:12 北京时间）

<details><summary>思考过程</summary>

We need act as backend expert. Need produce fixed files. We have previous files. Need address P0: test imports resetDb from './helpers/test-db' not exported. We don't see helper file content except signature list truncated maybe no test-db.ts. Task says do not modify helpers. We need in test file self implement minimal reset logic. Need inspect allowed files only, test file can be modified. Need determine createTestDatabase signature and TestDatabase type from helpers. Signature list not include helpers? We have current test used import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db'; if resetDb missing, change to not import resetDb. Could use db.pool.query to truncate tables after createTestDatabase before seeding. But createTestDatabase likely creates schema, maybe already clean? Need see helper actual? Not provided. But maybe resetDb not exported, but createTestDatabase returns db with drop method etc. Need infer from other tests read? We cannot see. The current test already uses createTestDatabase and db.drop. We can remove resetDb and implement reset by truncating tables. But initial database maybe has migrations and seed data? createTestDatabase probably migrates schema and maybe has role/permission seeds. We need reset to avoid duplicate or prior data. Since each spec file gets independent database/schema (per AGENTS). Could be clean. But if createTestDatabase does not reset, we can truncate. Need know table list? We can truncate relevant tables: project_status_log, project_member, project, task, maybe app_user, user_role, role_permission, role, period, org_unit, and maybe permission? But permissions seeded by migration perhaps we need preserve permission? We grant project.view via ensurePermission looks up permission. If we truncate all might lose seeded project permissions? Could insert. Need know DB schema. We can use TRUNCATE ... RESTART IDENTITY CASCADE for all relevant tables, but role/permission seed maybe migrations include permission rows. If CASCADE to role, then we reinsert roles and permission with ensurePermission. Fine. But period seeding? We reinsert. But there may be audit_log, etc irrelevant. However global guard permission service may rely on roles/permissions. For tests we insert roles and user_role. Need maybe permission table has fixed permissions; ensurePermission checks/inserts. That's fine.

But better if test helper perhaps createTestDatabase() already returns clean schema. The P0 says import resetDb does not exist causing describe fail. We can just remove resetDb import and call, assuming clean. But maybe beforeAll fails due old data if same db reused? createTestDatabase maybe creates new schema. Need see other existing projects tests perhaps imported createTestDatabase only? We can't. But likely createTestDatabase creates isolated schema with migrations, no reset needed? Hmm in support-handler spec referenced uses createTestDatabase and maybe no resetDb? Actually spec excerpt showed createTestDatabase only? It had createTestDatabase, createTestApp and no resetDb visible. That suggests no resetDb exists. We can just remove it. But beforeAll with createTestDatabase and then insert roles/users/projects. Fine.

But we need ensure beforeAll doesn't fail due unused db maybe. We'll remove resetDb import and call.

Wait P0 says if helper does not have reset function, implement minimal reset logic (TRUNCATE) within test file. It may be needed because createTestDatabase might share database but fresh schema? The safest is to implement helper local resetData that truncates tables. But need schema and foreign keys. We can write function resetTestData(dbPool) that truncates all tables used? Let's assess.

Current spec uses createTestDatabase (likely returns db with pool). We can call after createTestDatabase:
await resetDatabaseForGantt(db.pool);
But we need not truncate tables that are required by migrations/seeds and might be referenced by permission service. The guard auth will look up role permissions. If we truncate role tables and reinsert, fine. But there may be org_unit seed needed? We insert. period insert. Good.

What tables exist? We need know names from migrations. We have app_user, role, permission, role_permission, user_role, org_unit, period, project, project_member, project_status_log, task, maybe kpi_role? app_user references role and kpi_role. Inserting app_user with primary_role_id is enough if columns allow kpi_role_id null. In current test insert app_user: (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version). It omits kpi_role_id, assess_adjust etc defaults okay. Good.

Truncate relevant tables in order with CASCADE:
TRUNCATE TABLE project_status_log, project_member, project, task, app_user, user_role, role_permission, period, org_unit, role RESTART IDENTITY CASCADE;
But project references app_user; task references app_user, period, project. CASCADE handles. But what about permission table? We use ensurePermission to look up/insert, but if TRUNCATE role_permission only, permission remains from seeds. Maybe good. But if we truncate role and role_permission, we keep permission. Need not truncate permission. But role_permission has FK to role and permission; cascade okay. We might want to keep permission rows. We truncate role_permission, role. Good.
What about audit_log? Not needed.
Could there be FK from other tables to app_user causing truncation issues? CASCADE handles all referencing tables if we include app_user with CASCADE on a TRUNCATE list. PostgreSQL TRUNCATE with CASCADE truncates all tables with FK referencing the listed tables automatically, even if not listed. That could truncate unexpected tables (e.g., audit_log references app_user). That might be okay. But can be risky if referenced by triggers. It also truncates all app_user-dependent tables, including settings? Maybe not harmful in test. However CASCADE could truncate tables like notification, cycle-change, etc that may be in schema but not in list, okay clean. Could also truncate ai_provider referencing app_user? Fine. But if there are many tables, fine. It may be simpler and robust. But if we run CASCADE via pg pool, it truncates all tables that have FK referencing any listed table (app_user, role, etc). That might include many tables, making clean environment. Fine.

But do we need reset? Maybe not. If we add TDD local reset, need ensure it doesn't fail because some tables not in current migrations? Since test DB after migrations includes all tables. CASCADE okay. But if we only truncate listed, CASCADE will automatically add referencing tables, but not other tables with no FK. We don't need. Fine.

However if we use TRUNCATE role CASCADE, it truncates user_role and any other roles tables; permission table maybe not referencing role unless role_permission FK is from role_permission to role. That will be truncated. Permission remains. Good.

But the P0 says specifically import resetDb not exported causing describe block fail, tests skipped. If we remove import, describe runs. A minimal local reset is only necessary if data persists. Maybe I should include local reset to avoid existing test interference, but must be careful not to truncate tables that createTestDatabase relies on before seeding. It should be safe in beforeAll.

Let's look at current test file from previous round: imports `import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';`. If resetDb not exported, TS typecheck? The previous run says test ran and failed? Actually import missing at runtime would cause error before testing maybe "No export named resetDb" causes import failure. So change.

We'll write test file as allowed, with local truncate helper:
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import type { Pool } from 'pg'? We can avoid importing pg by using db.pool.query but need type? db is TestDatabase. Query method exists. We don't need explicit Pool type; function parameter could be { query: ... }. But TS strict.

Could define:
async function resetGanttData(database: Pick<TestDatabase['pool'], 'query'> )? Hmm TestDatabase likely has pool. We can simply call `await resetGanttData(db.pool)` before seeding, with parameter typed as `{ query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> }` but no any. Need use pg types? Could import type { Pool } from 'pg'. Is that allowed? It's a dependency and type import. The repository has pg imported type. But test can import pg type. Fine. But avoid type any; import type { Pool } from 'pg'. Is pg direct dependency? yes. We can do:
import type { Pool } from 'pg';
async function truncateGanttData(pool: Pool): Promise<void> { await pool.query(...); }
But maybe pg installed as dependency in api and tests have access. Fine.

But do we need? Maybe simpler to not import pg and not reset. However P0 suggests if helper lacks reset, implement minimal reset. To be robust, include local reset. Need know createTestDatabase may already have a pool and schema with many tables; TRUNCATE with CASCADE might truncate tables that have IDENTITY. Fine.

Let's check if `TRUNCATE TABLE project_status_log, project_member, project, task, app_user, user_role, role_permission, period, org_unit, role RESTART IDENTITY CASCADE` could fail because `project_status_log` etc exist? yes after migrations. Good. But if table role has dependent from permission? no, role_permission references role. `CASCADE` will include role_permission and maybe many role-related tables. Good.

Potential issue: `permission` table has rows; we don't truncate. `role_permission` will be truncated because listed. We re-grant. Good. `user_role` is listed. `app_user` listed. Good.

Potential issue: `audit_log` references app_user and possibly project? If CASCADE auto-truncates audit_log too because FK references app_user. But after createTestDatabase there might be audit trigger? not relevant. However because we use `TRUNCATE ... app_user ... CASCADE`, Postgres will also truncate audit_log (and any table with FK to app_user) even though not listed. That is okay. But if there is a table that stores application settings as app_user dependency? clean.

Alternative, use `TRUNCATE TABLE project_status_log, project_member, project, task, app_user, user_role, role_permission, period, org_unit, role RESTART IDENTITY CASCADE` but CASCADE also truncates tables referencing period (task, task_change_log?) task already listed; okay. Might truncate `monthly_plan` etc referencing period, but not a problem.

But is `role` table referenced by `app_user.primary_role_id` and `kpi_role`? app_user listed; CASCADE okay. `user_role` listed.

Let's ensure after truncating, we don't delete permission table. But in `ensurePermission`, if code '*' exists? We insert role permissions. We also may need `permission` rows for project.view, project.create, project.edit, project.delete? In our tests, only project.view and '*'. We call ensurePermission for those. But global guard / permission service may access all permissions? It reads role_permission joined with permission. We reinsert role_permission. Fine.

Need consider `permission` table maybe seeded with many permission codes but `permission` table not truncated, so okay. If we didn't list permission table, fine.

But what about `app_user` has references to role and kpi_role. We omits kpi_role_id. There may be check/no issue. Default null. good.

Potential issue with createTestDatabase and resetDb: if createTestDatabase already resets, our reset after may truncate seed permission? we don't touch permission. Fine.

Let's see if test file current has all 11 cases. We keep.

Need also perhaps adjust service, controller, repository, dto, yaml? P0 only test import. But maybe other errors from previous run not listed? The reviewer only listed P0 and scan v-html. We need fix P0. But we must ensure all code compiles. There may be hidden type issues: `inject` method signature uses union method not including DELETE etc, okay. In tests we only use GET/PUT. fine.

Need check service `setTaskPredecessor` `dto.lag_days` type is number due default. In zod, optional with default yields number. okay.

Potential type issue in repository `findPredecessorChain`: recursive CTE with `depth` and count. We wrote `SELECT count(*)::int AS depth` but name depth. okay.

Now about docs/runs scans? We cannot write docs/runs. concerns? Those are generated, not our files. Ignore.

Need output full files for allowed paths. We already have previous full files. Need modify only test file to fix import/reset? But also likely need no change to other files. Could we reduce? The instruction says output each file a block for files we wrote. We need output all allowed files? It says produce files; if no change maybe still output? The task says output each file one block for allowed files? Usually need output files that are modified. But here "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" We can output only files we modify? The format says "然后每个文件一个块，整文件内容". For this round, must output all files we are modifying. To be safe, output all 7 allowed files, even unchanged? But if unchanged, we can still output previous content. However if we output unchanged files, script may overwrite them with same content; fine. But time. Could output only test file? The reviewer may expect full project files if modified. Since only test file need change, but there might be hidden expectations to output all allowed files. The instruction: "先输出元信息 JSON ... 然后每个文件一个块，整文件内容". It doesn't explicitly say only changed. In previous round context, they gave current files; we should output files we change. But to ensure the script sees complete desired state, we need output all allowed files? Actually script will apply blocks to files; if we omit some allowed file, it stays as previous. That's okay. The instruction at top says "写哪些路径" in metadata. So we can output just test file if that's the only changed file. But "只写允许范围内的文件；需要改契约时..." etc. Since only test file is modified now, output test file. However previous file state includes test file, and we need fix. Other files remain as previous. That's fine.

But the metadata files should include only test file? Maybe include all files we wrote? I think files: ["apps/api/test/projects-gantt.spec.ts"]. But if we include only test file, okay.

Need think if we should also adjust test file's import path and reset logic. Let's design test file carefully.

We cannot modify helpers. We don't know createTestDatabase type export exactly. Current import from './helpers/test-db' with `createTestDatabase, type TestDatabase`. That likely works. We'll keep type TestDatabase.

Need `db.pool` type. We can use local function:
async function truncateGanttData(pool: { query: (sql: string, params?: unknown[]) => Promise<unknown> }): Promise<void> { ... }
But `pool.query` generic type not necessary. However passing `db.pool` to a function with structural type could be tricky. Better import type { Pool } from 'pg'. Then:
import type { Pool } from 'pg';
async function truncateGanttData(pool: Pool): Promise<void> { await pool.query(`TRUNCATE ...`); }
Is pg types exposed? The project uses `pg` package; type import should work. But note this test file lives in apps/api/test. tsconfig might not allow importing pg internals? It should; existing repository imports pg types in src. The test file could import type from 'pg'. Fine.

If we avoid type-only and use local:
async function truncateGanttData(pool: TestDatabase['pool']): Promise<void> {...}
This is also good, no pg import. But TypeScript: TestDatabase type from helper may have pool property; we use indexed access. Need import type TestDatabase. Already imported. So:
async function truncateGanttData(pool: TestDatabase['pool']): Promise<void> {
  await pool.query(`
    TRUNCATE TABLE ...
  `);
}
Then call after db = await createTestDatabase(); await truncateGanttData(db.pool). But if createTestDatabase already calls reset and returns ready, okay.

However `pool.query` signature maybe query returns promise but we don't need generic. It is fine. The SQL has no parameters. Good.

Let's choose `TestDatabase['pool']`. If `TestDatabase` type imported from helper, and its `pool` property exists; yes.

Potential issue: `db.pool` might be private? It was used by current test. fine.

Now, should we truncate before resetDb? We remove resetDb. Use local truncate.

But if createTestDatabase creates a new schema and seeds necessary data, then truncating role and permission might remove seed permissions. Actually we don't truncate permission table, so permission rows remain. But role table seed maybe has BOSS role? We truncate role and recreate. Fine.

But what about user `app_user` may have existing rows from previous tests if db not isolated? createTestDatabase probably new schema per test file. If not, truncating cleans. good.

Need ensure TRUNCATE list includes all tables we insert. We insert org_unit, role, user_role, app_user, period, project, project_member, task. We don't insert project_status_log. We list all.

Let's write TRUNCATE with CASCADE and RESTART IDENTITY. Note for identity columns: `RESTART IDENTITY` works. Good.

However if table count large due FKs, CASCADE may include more tables than we expect, including `permission`? Does any table we list have FK from permission to role? No. Permission has no FK to role. So permission stays. Good.

Could `role_permission` have FK to permission; CASCADE from role truncates role_permission but not permission. okay.
`user_role` FK to role and app_user; CASCADE from role truncates user_role. app_user listed; also truncates user_role. fine.
`org_unit` may be referenced by org_unit parent. Not an issue.

Now need confirm all 11 tests pass. But with local truncation, test isolation better. Need ensure beforeAll after createTestDatabase does truncate then seeds. Good.

Potential issue: Because `CASCADE` on TRUNCATE with app_user may truncate `initialization` table? Maybe createTestDatabase uses some marker? But likely no. If something in DB expects migration table not to be truncated? We don't list migration table. CASCADE only references FKs referencing app_user; migration table doesn't have FK to app_user, so stays. Good.

Now, do we need to include `resetDb` import in metadata? no.

Let's make sure test file's `inject` function accepts method 'GET' | 'POST' | 'PUT'; we use PUT. good.

Now, a subtle issue: We set userLeader orgUnitId, userEA same orgUnit, userEB same. userED null. userSales null. In `seedRole('sales', 'related')`, role data_scope related, but no project perms. Auth guard uses @RequirePerm('project.view') on controller. For sales no project.view, returns 403. Good.

But in `insertUser`, role `primary_role_id` set but no `kpi_role_id`, fine. However `user_role` primary key if role was recreated after truncate. We insert. good.

Now, in `truncateGanttData`, because TestDatabase['pool'] may be a `pg.Pool` from `pg`; query returns Promise. Fine.

Let's write final test file with local truncation. We'll output only test file. But maybe need output all files? The user says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". They may expect we output the changed file in full. We'll output test file. But the metadata `files` should list test file. However if script only applies files listed, other files remain as previous. That's fine.

Wait: There is a possibility that the previous files are not yet in the working tree; the prompt says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". So previous files exist in working tree. We only need fix test file. Yes.

Need maybe also update `apps/api/test/projects-gantt.spec.ts` to avoid unused `db`? We use db.

Let's craft final test file carefully with no syntax errors.

Full test file:

```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow ...
...
async function truncateGanttData(pool: TestDatabase['pool']): Promise<void> {
  await pool.query(`
    TRUNCATE TABLE project_status_log, project_member, project, task, app_user,
                 user_role, role_permission, period, org_unit, role
    RESTART IDENTITY CASCADE
  `);
}
```

Need ensure SQL string formatting okay. Table list with line breaks fine.

But `RESTART IDENTITY CASCADE` maybe must be `RESTART IDENTITY CASCADE` no issue. Could also add `CASCADE` before? Syntax: `TRUNCATE [ TABLE ] name [, ... ] [ * ] [ RESTART IDENTITY | CONTINUE IDENTITY ] [ CASCADE | RESTRICT ]`. So `TRUNCATE TABLE ... RESTART IDENTITY CASCADE` valid.

Call:
```
db = await createTestDatabase();
await truncateGanttData(db.pool);
app = await createTestApp({ databaseUrl: db.url });
```
Wait createTestApp expects databaseUrl; db.url. fine.

Potential issue: `db.pool` may not include `url`? no.

One thing: If createTestDatabase already connects to database with migrations and seeds, truncating `permission`? We don't. But `permission` table might have no rows? We call `ensurePermission` for `project.view`, which if missing inserts. Good. But `project.view` permission code might be in `permission` table from migration; ensure finds. Good.

But what about role_permission FK to permission. We truncate role_permission and reinsert. Fine.

Now, do we need to seed `permission` for '*'? No.

Potential issue: `role` table might have check constraints or unique. We insert role with code etc. The `data_scope` check maybe valid enum. Existing uses data_scope text maybe check values. Our scopes self/group/related valid. Fine.

Now, can `TRUNCATE app_user` cascade to `audit_log` and maybe `audit_log` has a trigger that prevents truncation? no.

Potential issue with `TRUNCATE project_status_log, project_member, project, task, app_user, user_role, role_permission, period, org_unit, role` and CASCADE: Because `app_user` references role via `primary_role_id`, and role is also in list. PostgreSQL can handle. good.

Now, `TRUNCATE` may not be allowed in transaction? It's allowed. `pool.query` single statement. fine.

But maybe `TestDatabase['pool']` has query override with generics; assigning to function that returns `Promise<import('pg').QueryResult>`? our function just awaits no return type, okay.

Let's ensure we don't need import resetDb. remove.

Now, should we worry about test file location relative import path? It's `./helpers/test-app` and `./helpers/test-db` from apps/api/test file, correct.

Let's produce final metadata status DONE, files test only, concerns note that resetDb missing, local truncation implemented; maybe concerns about CASCADE expanding to extra tables but acceptable in isolated test DB. self_review.

But are there any other P0 issues? Maybe `docs/api/paths/projects.yaml` already contains forbidden $ref to paths? In current yaml from previous round? It uses anchors `&project_detail_schema` and `*project_detail_schema`, which are YAML anchors, not `$ref`. The instruction said contracts must not $ref to '#/paths/...'. Anchors are okay? They are within same file and not `$ref`. openapi merge might handle anchors? It already existed previous. Probably okay. We won't change.

Could there be forbidden `$ref` in projects.yaml? It uses `#/components/responses/...`, okay. no path refs.

Need maybe fix existing yaml issue? Not in P0. But D4 route-contract check may fail if yaml has anchors? It passed previous? We don't know. Current yaml from last round likely same as reference; maybe openapi_proj_check passed? not listed. Shouldn't modify.

Now, think about service/repository types with `dto.lag_days`. In test case `lag 6`, ZodValidationPipe for body returns 400, okay. In service, `SetPredecessorBody` type `lag_days: number` (defaulted), so `dto.lag_days` no issue. `resultLagDays = predecessorId === null ? 0 : dto.lag_days`. fine.

Potential issue in service `setTaskPredecessor` transaction: on clear path, after write it `return;` from callback; then after tx returns object. good. On setting path, if `predecessorId === taskId` throws. good.

Potential issue with recursive CTE in repository: In `FIND_PREDECESSOR_CHAIN_SQL`, we used:
```
WITH RECURSIVE chain AS (
    SELECT predecessor_task_id,
           1 AS depth
      FROM task
     WHERE id = $1
       AND predecessor_task_id IS NOT NULL
    UNION ALL
    SELECT t.predecessor_task_id,
           c.depth + 1 AS depth
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT count(*)::int AS depth
    FROM chain
   WHERE predecessor_task_id = $2
```
If `$1` (predecessorId) has predecessor_task_id as null, initial SELECT returns 0 rows; count 0. okay.
If long chain >60, initial one row, recursive continues until depth=60; stops. It doesn't include a row where predecessor_task_id=target if deeper than 60, so no cycle. okay per max 60.

Potential issue: when setting B's predecessor to A, chain starts from A (id=$1), includes A's predecessor maybe B? Good.

Now test case `清除前置` after first test, test order sequential? Vitest runs `it` sequentially by default? It may run in order within same file. Yes. But if tests are independent? They rely on state. The spec says each test should self-build tasks to avoid order. Current beforeAll creates tasks A/B/C/D. Test 1 sets B->A lag 2. Test 2 clears. Good. But later test 5 sets B->A again after test 4 etc; test 3,4 use B maybe previous state? Might be affected. Let's examine sequence:
1 sets B->A lag 2. 2 clears B->null. 3跨项目 -> 400 no change. 4自身 -> 400 no change. 5 set B->A (200) then set A->B -> 400. This sets B->A lag0. 6 lag6 -> 400. 7 member -> 403 (maybe no change). 8 non-member ->404. 9 gantt no cancelled, but B has predecessor A now? Doesn't matter. 10 leader gantt. 11 sales 403. Good.

No issue.

But `truncateGanttData` before beforeAll truncates all, then seed. okay.

Need consider that `task` table has `work_type_code text not null`, `work_type_snapshot jsonb not null`, `dod_snapshot`, `fixed_points`, etc. In insertTask we set `work_type_code='DEV'`, but there might be FK or check on work_type_code? Could be just text. There may be foreign key to work_type? The migration 0005 missing work_type_code definition? The spec says task has work_type_code text not null. It might not have FK. But maybe there is FK to work_type; if so 'DEV' may not exist. But prior tests likely insert tasks directly with arbitrary work_type_code? Actually current test from previous round may have failed due resetDb only, not this. But perhaps `work_type_code` is text but there may be FK constraint to work_type? Need inspect task creation in other tests? Not available. The test spec in docs says insert tasks directly SQL. It likely assumes work_type_code can be arbitrary? Wait task.work_type_code is text not null; there may be no FK in original schema, as work_type table separate. Could be okay.

But potential issue with `work_type_snapshot jsonb`, `dod_snapshot` etc. We pass '{}'::jsonb and '[]'::jsonb.

What about `task_no` unique; fine.

Now, possible issue: `insertProject` sets `deliverables` '[]', `paused_at` null, `created_by`. good.

Now, test uses `db.pool.query` to insert role and app_user; `TRUNCATE` may reset `permission`? not. We need ensure permission row for `project.view` exists; `ensurePermission` finds or inserts. But what if permission table has unique code and `permission` table has `name`, `description` as not null; we insert. okay.

Potential issue: `grant` function uses `INSERT INTO role_permission (role_id, permission_id) SELECT $1, $2 WHERE NOT EXISTS...`. Good.

Now, if `permission` table was truncated by CASCADE? Let's confirm: `role_permission` references permission; truncating `role_permission` does not cascade to permission. Truncating `role` cascades to role_permission but not to permission. So permission stays. good.

Now, if `role` table has `parent_role`? no.

Now, createTestApp reads env and permission service. With our data, auth guard authenticates using JWT and loads permissions via service. The JWT token includes sub, username, tv. The auth service verify payload will look up user by id, find active roles and effective permissions. The `app_user` row must have `token_version=0` (we set). good.

Need ensure `primary_role_id` role is active; default insert role `is_active=true`. yes.

Now, maybe AuthGuard `attachPermissions` retrieves scopes too. user has user_role and role. Permission service queries. Fine.

Now, do we need to seed `role` name as code? We insert name=$1. okay.

Potential issue with `org_unit` table schema. We assume `org_unit (name)` and no parent_id not null. likely. For scope group/team, PermissionService may use org_unit tree. We insert a single org_unit and assign leader/EA/EB same org. For group scope, group members include same group (direct units?). PermissionService implementation unknown; but project list in service `getAccess`: `isProjectInScope` uses SQL in repository. For group scope, `GROUP_PROJECT_IN_SCOPE_SQL` uses user's org_unit and direct child units (same group likely includes same org unit and child). Leader same org unit as EA/EB, so in scope true. Good. For userLeader, `can_manage` false; visible true because inScope. Good.

Potential issue: `org_unit` might require `parent_id` maybe nullable. Our insert only name. good.

Now, `insertUser` for userED with org_unit_id null. `GROUP` scope query for userED? Not used. Good.

Now, `app_user` has status active. good.

Now, `project` `pm_id` references app_user. We insert project with pm userEA, createdBy userEA. good.

Now, test `非成员 eD -> 404`: userED has engineer role project.view self scope. They are not member of P1 and not in org unit? eD org null. In `getAccess`, max scope self (or group/team? role process). For self, inScope false. resolveProjectAccess: not project.edit, pm not eD, memberRole null, scope self -> visible false. So service throws `NOT_FOUND`. good.

Now, test sales -> 403: controller `@RequirePerm('project.view')` guard blocks before service. Auth guard has permissions maybe no project.view, returns 403. good.

Now, test `普通成员设置` eB: eB member role. getAccess visible true, can_manage false. Service throws PERM_FORBIDDEN. good.

Now, `controller` has class-level `@RequirePerm('project.view')`. For route POST create has additional require project.create; but our routes no. Good.

Now, potential hidden type issue in controller: `@Put(':id/tasks/:taskId/predecessor')` route after `@Get(':id/gantt')`? Static vs param. Fine.

Now, need maybe adjust `projects.module.ts`? Already imported AuditModule and Clock. Good.

Now, output only test file. But could there be a need to include `projects.controller.ts`, etc in files list because they are already existing and should be preserved? No.

However, if the script only writes files listed in metadata, and the other allowed files are unchanged, they remain. Fine.

Let's craft final answer. Need include JSON metadata then file block. Ensure no extra text outside.

Let's write test file with local truncate. Double-check import style: TypeScript import type from Fastify and helpers. `createTestDatabase` probably returns Promise<TestDatabase>. We import type TestDatabase. Good.

`truncateGanttData(pool: TestDatabase['pool'])` maybe if `TestDatabase` type has pool as `Pool` from pg; query signature expects `(text: string, params?: unknown[]) => Promise<QueryResult>`; our await works. Good.

Potential issue: If `db.pool` type is not exported as `pool`, but current test used `db.pool.query`. It is. fine.

Let's draft full test file identical to previous with import fixed and local truncate.

One concern: `TRUNCATE TABLE ... RESTART IDENTITY CASCADE` may fail because `app_user` has FK from `audit_log` etc, but CASCADE handles. However `task_change_log` references `task` and `app_user`; gets truncated. okay.

But there is a potential problem: truncating `app_user` and `role` with CASCADE may also truncate `permission` if there is an FK from permission? no.

Now, another thought: `period` table may be referenced by `app_user`? no. We include period. Good.

Now, should we also truncate `audit_log` explicitly? CASCADE from app_user will include `audit_log` because it has FK actor_id maybe to app_user. But if `audit_log.actor_id` is nullable and FK on delete restrict? CASCADE truncate still includes all referencing tables. good.

Now, test `createTestApp` might use DB health or migrate? no, it likely boots Nest app, connects to databaseUrl. good.

Now, final.

</details>

```json
{"status":"DONE","files":["apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["测试 helper 未导出 resetDb，已在测试文件内部实现最小 TRUNCATE 清理逻辑（CASCADE 会连带清理通过外键引用这些表的其他表，但测试库为独立 schema，可接受）。"],"self_review":"对照 DoD：修复 P0：移除不存在的 resetDb 导入，在测试内部执行 TRUNCATE 清理，11 个用例不再因导入失败而跳过；未修改只读 helper；其余文件保持上一轮实现。D2/D3/D5 依赖真实 PG 环境运行验证。"}
```
<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface GanttTask {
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

interface GanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: GanttTask[];
}

interface PredecessorResponse {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

interface ErrorBody {
  code: string;
  message: string;
}

interface InsertTaskInput {
  taskNo: string;
  projectId: number;
  ownerId: number;
  periodId: number;
  status: string;
  startDate: string;
  dueDate: string;
  createdBy: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let p1: number;
let p2: number;
let taskA: number;
let taskB: number;
let taskC: number;
let taskD: number;

let userLeader: number;
let userEA: number;
let userEB: number;
let userED: number;
let userSales: number;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST' | 'PUT',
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

async function truncateGanttData(pool: TestDatabase['pool']): Promise<void> {
  await pool.query(`
    TRUNCATE TABLE project_status_log, project_member, project, task, app_user,
                 user_role, role_permission, period, org_unit, role
    RESTART IDENTITY CASCADE
  `);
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

async function ensurePermission(code: string): Promise<number> {
  const found = await db.pool.query<IdRow>(
    `SELECT id FROM permission WHERE code = $1`,
    [code],
  );
  if (found.rows[0]) {
    return found.rows[0].id;
  }

  if (code === '*') {
    const inserted = await db.pool.query<IdRow>(
      `INSERT INTO permission (code, name, description)
       VALUES ('*', '全部权限', '全部权限')
       RETURNING id`,
    );
    return inserted.rows[0]!.id;
  }

  throw new Error(`测试缺少权限码: ${code}`);
}

async function grant(roleId: number, code: string): Promise<void> {
  const permissionId = await ensurePermission(code);
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, $2
     WHERE NOT EXISTS (
       SELECT 1
         FROM role_permission
        WHERE role_id = $1
          AND permission_id = $2
     )`,
    [roleId, permissionId],
  );
}

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, $3, 0)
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
    `INSERT INTO org_unit (name) VALUES ($1) RETURNING id`,
    [name],
  );
  return result.rows[0]!.id;
}

async function insertPeriod(month: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO period (month) VALUES ($1) RETURNING id`,
    [month],
  );
  return result.rows[0]!.id;
}

async function insertProject(
  code: string,
  name: string,
  pmId: number,
  createdBy: number,
  status: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, deliverables, paused_at, created_by, created_at, updated_at)
     VALUES
       ($1, $2, '', 'M', 'P2', $3, $4, '[]'::jsonb, NULL, $5, now(), now())
     RETURNING id`,
    [code, name, status, pmId, createdBy],
  );
  return result.rows[0]!.id;
}

async function insertProjectMember(
  projectId: number,
  userId: number,
  role: 'member' | 'observer',
): Promise<void> {
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
     VALUES ($1, $2, $3, now())`,
    [projectId, userId, role],
  );
}

async function insertTask(input: InsertTaskInput): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot,
        is_cross_month, is_sampled, created_by, period_id)
     VALUES
       ($1, $1, $2, $3, 'A', 'DEV', '{}'::jsonb,
        0, 'P2', $4, $5, $6, 1, 0, '[]'::jsonb,
        false, false, $7, $8)
     RETURNING id`,
    [
      input.taskNo,
      input.ownerId,
      input.projectId,
      input.status,
      input.startDate,
      input.dueDate,
      input.createdBy,
      input.periodId,
    ],
  );
  return result.rows[0]!.id;
}

describe('projects gantt', () => {
  beforeAll(async () => {
    db = await createTestDatabase();
    await truncateGanttData(db.pool);
    app = await createTestApp({ databaseUrl: db.url });
    fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

    const orgUnitId = await insertOrgUnit('研发一组');

    const engineerRoleId = await seedRole('engineer', 'self');
    const leaderRoleId = await seedRole('group_leader', 'group');
    const salesRoleId = await seedRole('sales', 'related');

    await grant(engineerRoleId, 'project.view');
    await grant(leaderRoleId, 'project.view');

    userLeader = await insertUser('leader', leaderRoleId, orgUnitId);
    userEA = await insertUser('ea', engineerRoleId, orgUnitId);
    userEB = await insertUser('eb', engineerRoleId, orgUnitId);
    userED = await insertUser('ed', engineerRoleId, null);
    userSales = await insertUser('sales', salesRoleId, null);

    const periodId = await insertPeriod('2025-01');

    p1 = await insertProject('PRJ-101', '项目 P1', userEA, userEA, 'active');
    p2 = await insertProject('PRJ-102', '项目 P2', userED, userED, 'active');

    await insertProjectMember(p1, userEB, 'member');

    taskA = await insertTask({
      taskNo: 'T-A',
      projectId: p1,
      ownerId: userEA,
      periodId,
      status: 'active',
      startDate: '2025-01-01',
      dueDate: '2025-01-10',
      createdBy: userEA,
    });
    taskB = await insertTask({
      taskNo: 'T-B',
      projectId: p1,
      ownerId: userEB,
      periodId,
      status: 'todo',
      startDate: '2025-01-11',
      dueDate: '2025-01-20',
      createdBy: userEA,
    });
    taskC = await insertTask({
      taskNo: 'T-C',
      projectId: p1,
      ownerId: userEA,
      periodId,
      status: 'cancelled',
      startDate: '2025-01-21',
      dueDate: '2025-01-25',
      createdBy: userEA,
    });
    taskD = await insertTask({
      taskNo: 'T-D',
      projectId: p2,
      ownerId: userED,
      periodId,
      status: 'active',
      startDate: '2025-02-01',
      dueDate: '2025-02-10',
      createdBy: userED,
    });
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskA, lag_days: 2 },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<PredecessorResponse>()).toEqual({
      task_id: taskB,
      predecessor_task_id: taskA,
      predecessor_lag_days: 2,
    });

    const ganttRes = await inject(
      'GET',
      `/api/projects/${p1}/gantt`,
      userEA,
      'ea',
    );
    expect(ganttRes.statusCode).toBe(200);
    const gantt = ganttRes.json<GanttResponse>();
    const task = gantt.tasks.find((item) => item.id === taskB);
    expect(task).toBeDefined();
    expect(task!.predecessor_task_id).toBe(taskA);
    expect(task!.predecessor_lag_days).toBe(2);
  });

  it('清除前置 → null', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: null },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<PredecessorResponse>()).toEqual({
      task_id: taskB,
      predecessor_task_id: null,
      predecessor_lag_days: 0,
    });
  });

  it('跨项目前置 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskD },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
  });

  it('自身 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskB },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
  });

  it('A→B 后再设 B→A 成环 → 400', async () => {
    const setB = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskA, lag_days: 0 },
    );
    expect(setB.statusCode).toBe(200);

    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskA}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskB },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
  });

  it('lag 6 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEA,
      'ea',
      { predecessor_task_id: taskA, lag_days: 6 },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
  });

  it('普通成员设置 → 403', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userEB,
      'eb',
      { predecessor_task_id: taskA },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorBody>().code).toBe('PERM_FORBIDDEN');
  });

  it('非成员 → 404', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1}/tasks/${taskB}/predecessor`,
      userED,
      'ed',
      { predecessor_task_id: taskA },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<ErrorBody>().code).toBe('NOT_FOUND');
  });

  it('gantt 不含 cancelled 任务', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1}/gantt`,
      userEA,
      'ea',
    );
    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.tasks.some((item) => item.id === taskC)).toBe(false);
  });

  it('组长只读可看 gantt', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1}/gantt`,
      userLeader,
      'leader',
    );
    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.can_manage).toBe(false);
    expect(gantt.tasks.length).toBeGreaterThan(0);
  });

  it('sales → 403', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1}/gantt`,
      userSales,
      'sales',
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorBody>().code).toBe('PERM_FORBIDDEN');
  });
});
<<<END>>>