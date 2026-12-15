# PRJ-04B 第 1 轮 backend 原始回复（2026-12-15 20:06:54 北京时间）

<details><summary>思考过程</summary>

We need respond with JSON meta and files. Need fix issues. We can only write allowed files. Need carefully inspect existing code. Key issue: tests skipped all 11. The spec said previous round skipped because beforeAll insert org_unit missing type. Current working tree test already has org_unit type and seems okay, but maybe createTestDatabase/createTestApp/resetDb. Need understand helpers signatures. We only have snippet of helper? Not included fully, but previous test imports createTestDatabase, resetDb from './helpers/test-db', createTestApp from './helpers/test-app'. It compiled. All tests skipped suggests beforeAll threw an error? With Vitest, if beforeAll error, tests show skipped? Actually all tests skipped can occur if describe has no tests due to setup failure? The file uses beforeAll. If beforeAll rejects, each test typically fails? Let's recall Vitest: if hook errors, tests still run? Hmm if beforeAll fails, tests maybe skipped? In Jest, if beforeAll fails, tests are skipped? Actually tests within describe are skipped? Jest marks beforeAll error and tests fail? Vitest: hook errors cause tests to be skipped? Possibly "1 failed" file with 11 skipped? Report says "Tests 11 skipped (11)" and "Test Files 1 failed (1)" maybe hook error causing no tests.

Need identify root cause. Could be resetDb problem? In previous prompt, they say import resetDb exists. Fine.

Potential type issue with `PermissionRow` unused, bossUserId unused. We can remove.

But all skipped due to beforeAll error. Need infer from current code. They might have issue with `insertUser` SQL dynamic with `$7`. SQL string explicitly has `org_unit_id !== undefined ? ', org_unit_id' : ''` and VALUES placeholder `org_unit_id !== undefined ? ', $7' : ''`; params length 7. Fine. But if `orgUnitId` undefined, params length 6. SQL uses $1..$6. Fine. Potential SQL uses username as display_name, status, etc. `role` table may have columns not as expected. Need know helpers resetDb maybe truncates all tables but `period` insert? Existing code maybe after resetDb, app modules create schema? `createTestDatabase` maybe already runs migrations. `period` table may require more columns? They insert only month; maybe period table has month with other NOT NULL columns? We need check existing tests for period insert? In spec 10, other tables fill NOT NULL. The period table may have `status` or `locked`? In migrations not shown. Existing tests probably insert period same as this. We need inspect test/projects-read.spec? Not included full, only mention lines 134. Not accessible. But we can use current test. Maybe error in beforeAll due to `resetDb` not imported correctly? It is named? Current import: `import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';` likely correct. But perhaps helper's `resetDb` takes no args? In spec, "resetDb 在 test/helpers/test-db.ts 里确实存在". It may signature `resetDb(pool)`. Fine.

Could be `createTestApp({ databaseUrl: db.url })` expects config object maybe `databaseUrl` is correct. Existing tests likely use same. We cannot modify helpers.

Maybe test all skipped because beforeAll error due to `ensureBossWildcardPermission` inserting `*` into permission; but `permission` code column might have check constraint? Not likely. Or grant(managerRoleId, 'project.view') but permission row missing? `project.view`, `project.edit` should already seed. But ensure only wildcard. If permissions not seeded, grant won't insert. Then eA won't have project.view -> controller guard 403. But beforeAll wouldn't throw. Tests would run and some fail (not skipped). Could be role insertion failing due to `role.is_default` etc? Maybe role table has `data_scope` check? fine.

Maybe `app` close after drop? Fine.

Need know the actual beforeAll error. As AI, can't run scripts. Need make robust test setup by aligning with existing project tests. We can perhaps avoid complex custom role/org/unit seeding by reading existing tests? Not provided. But spec says "照 support-handler-only.spec.ts 建库建角色登录；项目、成员、任务直接 SQL 插入" and in section 10 says compare projects-read.spec.ts insertion statements. We don't have that. We can infer from data model? Could search not possible.

Maybe issue in current test: `insertTask` values parameter mapping and SQL placeholders count. Count columns 21 columns? Let's count:
(task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id, predecessor_task_id, predecessor_lag_days)
That's 23 columns actually. Values:
$1, $2, $3, $4, 'A', 'WT', '{}', 20, 'P2', $5, $6, $7, 1, 0, '[]', false, false, null, null, $3, $8, null, 0
Count param placeholders: $1..$8 = 8, then fixed values. Number of VALUES expressions: 23? Let's count:
1 $1
2 $2
3 $3
4 $4
5 'A'
6 'WT'
7 '{}'::jsonb
8 20
9 'P2'
10 $5
11 $6
12 $7
13 1
14 0
15 '[]'::jsonb
16 false
17 false
18 null
19 null
20 $3
21 $8
22 null
23 0
Matches 23. Fine. `created_by` $3 bigint okay. `period_id` $8 number okay. `predecessor_task_id` null no cast issue perhaps. OK.

Potential issue with `project` insert: `INSERT INTO project (code, name, status, pm_id, created_by) VALUES ($1, $2, 'active', $3, $4)`: project has `description` default '', `difficulty`, `priority`, deliverables default, etc. Fine.

Potential beforeAll error from `resetDb(db.pool)` due to resetDb expects `TestDatabase`? Need check? likely pool.

Could be `role` table requires `is_default` boolean not null, etc. Fine.

Maybe all 11 skipped due to `describe` callback async? It is sync. Not issue.

Maybe test file uses `const headers: Record<string, string> = {};` and `headers['x-requested-with'] = 'rdw';` Fastify injection maybe okay.

But all skipped not individual failures suggests `beforeAll` not completed. Need find likely beforeAll error. It could be `await resetDb(db.pool);` where `resetDb` is an async function that fails due to foreign key order? But it's helper should clean.

Let's inspect current test import has `PermissionRow` unused etc. Not causing runtime. `bossUserId` unused but assignment. Lint only.

Maybe issue is `createTestApp({ databaseUrl: db.url })` actual helper expects `databaseUrl` maybe optional? If wrong, TypeScript would have error? It compiled (test ran) though maybe type checked? But D5 had typecheck? Actually check showed lint and test, not typecheck maybe. The code type could be any? Need avoid assumptions.

But as task only needs fix lint and skipped tests. Need make tests execute. Maybe we can simplify beforeAll by not using separate createTestDatabase/resetDb? But we must use them.

Let's see previous round test files likely passed? They say existing tests. New test all skipped due to beforeAll. We can adjust test to avoid beforeAll error by wrapping each? We can't see error messages. We can make setup less error-prone.

Maybe `db.pool` not ready after createTestDatabase? Hmm.

Potential error from `period` insert: period table might require unique month and `status` maybe? Could fail if duplicate? resetDb drops/recreates? okay.

Let's infer schema for period from migration? Not included. Existing acceptance tests probably insert period via helper with more columns. The test spec says "插入 period 行（task 外键需要）" only month. In data-model, period likely columns: id, month unique, status? Maybe `period` has `month`, `status`, `locked_at`? maybe not. Could be `month` with `status` not null. Then `INSERT INTO period (month) VALUES ...` fails if `status` has no default. This would cause beforeAll error and all tests skipped. Is there evidence? Existing current test from previous round likely failed beforeAll. The previous root cause said org_unit type was the root. They fixed? But maybe there is another missing NOT NULL column in `period` too. In spec section 10 says "其它表插入测试数据前，先对照已有 projects-read.spec.ts / projects-members.spec.ts 的插入语句，把所有 NOT NULL 列都填上." It specifically mentions org_unit type. Maybe period only month? Not sure.

Need perhaps look at migrations for period if available via prompt? Not given. Could be 0001? Not included. But we can infer from typical: `period` table likely:
```
create table period (
  id bigint generated always as identity primary key,
  month char(7) not null unique,
  status text not null default 'draft',
  locked_at timestamptz,
  ...
)
```
If status has default, insert fine. Maybe.

Could be `app_user.primary_role_id` references `role(id)` but role table maybe seeds with `is_default` true etc. Fine.

Potential error: `ensureBossWildcardPermission` inserts code '*' into permission table. But maybe permission.code has max length or check, fine. Then `grant(bossRoleId, '*')` inserts role_permission relation. But AuthGuard permission resolution sees `*`? It probably uses `resolveEffectivePermissions` from shared, which may treat '*' as wildcard. Fine.

But if permission table already has '*' inserted and `ON CONFLICT` no issue.

Potential `role_permission` table primary key includes? ON CONFLICT DO NOTHING needs unique constraint; if no unique constraint, SQL error? Existing grant helper likely same and works. There is `role_permission` probably PK role_id permission_id.

Maybe `app_user` insertion with `username` values 'boss', 'manager' etc may conflict with seeded users if resetDb doesn't clean? But resetDb should clean. If seeds default users with same username, resetDb perhaps not truncating? Maybe createTestDatabase imports seeds? Could conflict. But existing tests likely use similar usernames. Could be all skipped due to beforeAll duplicate. We need understand helper `createTestDatabase` maybe creates isolated database via template, no seeds. Could be empty. Fine.

Let's consider `FastifyJWT` injection and cookie: `fastify.jwt.sign({ sub: userId, username, tv: 0 })`. AuthGuard verify maybe expects token payload with `tv` number, fine.

Could be tests run but all skipped because `describe` has no `it`? no.

Wait Nitro: Vitest "Tests 11 skipped (11)" might occur if test names match? Actually skipped tests are those with `.skip` or not run due to `describe.skip`; if beforeAll throws, they are not "skipped" but fail? Let's verify via memory: In Vitest, if beforeAll hook throws, tests within suite are marked failed? The output could show "Test Files 1 failed (1)" and tests count "0 passed"? I think it may mark suite as failed and tests skipped. Hmm. So still beforeAll.

Maybe beforeAll error is `ReferenceError: PermissionRow is not defined`? No type erased at compile. fine.

Maybe `insertTask` has issue with `$3` used as both `owner_id` bigint and `created_by` bigint, okay same type. `periodId` variable referenced in function but defined later? It is captured; when beforeAll executes insertTask after periodId set. fine.

Maybe `resetTaskPredecessor` called with taskAId and taskBId before all? no, in tests.

Potential compile with esModuleInterop etc not relevant.

Maybe `createTestApp` requires no config; passing `databaseUrl` may be wrong object property and silently uses default? But test would fail? not skipped.

Let's look at previous failing output: Test Files 1 failed (1), Tests 11 skipped (11). If beforeAll error, maybe afterAll also error. We need make beforeAll robust. We can wrap beforeAll with try/catch and log? But logging won't help tests pass. Better avoid beforeAll entirely? Could use `beforeAll` still.

Could we not use `resetDb`? Maybe `createTestDatabase` already returns clean DB. The explicit `resetDb` might introduce error because resetDb signature maybe `resetDb(databaseUrl)`? But current import from test-db likely has `resetDb(pool)` as spec. Hmm.

Maybe all skipped because `createTestDatabase` itself throws? Then beforeAll doesn't set app. If import fails? But file fail compilation? It ran. Could be createTestDatabase cannot connect to TEST_DATABASE_URL unset; then beforeAll throws. But then all tests skipped? Possibly. But spec says "真实 PostgreSQL" and test environment should have embedded-postgres? In actual checking environment, it likely has db. Maybe current test file has `createTestDatabase()` which starts embedded postgres? The error could be "TEST_DATABASE_URL not configured" and helper may `process.exit` or throw. But existing tests pass? D3 existing tests pass. So environment okay.

Maybe our test file imports `createTestDatabase` and `resetDb` from helpers; perhaps `createTestDatabase({ databaseUrl: db.url })` is wrong: `createTestApp` may accept `databaseUrl` but helper maybe not. But no type error? We have TypeScript strict. Could be `createTestApp` accepts `{ databaseUrl: string }`. Fine.

Could be `createTestApp({ databaseUrl: db.url })` returns app but `fastify.jwt.sign` requires token secret configured; createTestApp does. Existing tests use same pattern.

Yet all skipped specifically maybe due to the test file name matching some filter? No.

Maybe there is a sibling spec with `describe('projects gantt')` and our file had duplicate describe? no.

Given root from previous check: "全部 11 个测试被跳过（Tests 11 skipped），导致 D2 失败。测试文件没有显式 skip/only，跳过通常由 beforeAll 抛错或测试环境未就绪引起，需定位根因。" They want us to fix beforeAll. We need identify likely beforeAll error. Could be `resetDb` and `period` omission. Let's examine other provided test snippet from spec: `support-handler-only.spec.ts` seeds role with `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active) VALUES ($1, $1, '', $2, true, false, true)`. Our test same. Then insert user:
```
INSERT INTO app_user
  (username, display_name, password_hash, status, primary_role_id, token_version)
VALUES ($1, $1, 'hash', 'active', $2, 0)
RETURNING id
```
This omits `org_unit_id`, fine nullable. Then `INSERT INTO user_role (user_id, role_id, is_primary) ...`. Fine.

Our insertUser when no orgUnitId uses same columns plus `token_version`. Good. When orgUnitId provided, includes `org_unit_id`. Good.

insertProject code, name, status, pm_id, created_by. Could omit `description`, `difficulty`, `priority`, `deliverables` because defaults exist. Fine.

insertTask uses `work_type_snapshot` '{}', `dod_snapshot` '[]', `source_type` null, `source_id` null. fine. `work_type_code` 'WT' maybe no FK? likely text no FK. `category` check includes A. fine.

What about `task_no` unique: taskA/B/C/D distinct. Fine.

What about `created_by` $3 and `period_id` $8; $3 `ownerId` number, likely okay. `$8` `periodId` number.

Potential type inconsistency in SQL: `$3` is used for owner_id (bigint) and created_by (bigint), okay. `$4` project_id and `project`? only once. `$8` period_id only. Fine. `$7` due_date date. Fine.

One possible failure: `INSERT INTO permission (code, name) VALUES ('*', '全部权限')` maybe permission.code has unique check or check `code <> '*'`? Unlikely.

Another possible beforeAll error: `resetDb(db.pool)` maybe throws `database "..." does not exist`? But createTestDatabase creates db. Hmm.

Could all tests skipped due to `app.close()` failing? That's afterAll, not skip.

Maybe test suite "skipped" because the file itself was excluded by Vitest config? No, it failed. Hmm.

Maybe the issue is unrelated to beforeAll; maybe `db.pool.query` throws in `beforeAll` due to missing `resetDb` import? Wait current test imports `createTestDatabase, resetDb, type TestDatabase` from './helpers/test-db'. If `resetDb` is not exported, TypeScript would error `has no exported member` and test couldn't run. But output says test file failed with 11 skipped, not compilation? It might be transpile-only; check via `pnpm --filter @rdw/api test` uses `tsx` or vite? If runtime import error, file fails with 1 failed, tests 11 skipped. Wait if there is a runtime import error at top of test file, Vitest may report a suite failure and mark tests as skipped? Actually an unhandled import error might cause module to fail, tests maybe not collected, leading to "1 failed (1)" and "Tests 0"? Could be reported as "Test Files 1 failed", tests maybe 0 not 11. But output says Tests 11 skipped (11), so module loaded and tests collected.

Maybe beforeAll hook error indeed.

Let's think of `resetDb` internals. If it doesn't exist and is `undefined`, calling `resetDb(db.pool)` throws before tests; Vitest might report beforeAll error, but then all tests skipped? Possibly. Previous prompt explicitly says resetDb exists, so not.

Could be `afterAll` not a cause.

Let's search memory of similar test scaffolding: `createTestDatabase`, `resetDb`, `createTestApp` maybe like:
```
export async function createTestDatabase() ...
export async function resetDb(pool: Pool) { await pool.query('TRUNCATE ...') }
```
Maybe `resetDb` tries `TRUNCATE table RESTART IDENTITY CASCADE` and includes `audit_log` etc. Fine.

Maybe `resetDb` requires no args? If called with pool despite no args, JS ignores extra args. Fine.

Maybe `createTestDatabase` returns object with `url` but not `pool`? It likely has pool.

What if `db.drop()` in afterAll is not method? If beforeAll passed, afterAll error doesn't skip tests. Not relevant.

Let's examine potential beforeAll error from `ensureBossWildcardPermission`: If `permission` table doesn't have `name` column? Probably has. Existing permission seeds likely columns code, name.

Maybe `grant(managerRoleId, 'project.edit')` fails if permission code not seeded. Given app module imports many modules, seeds might not create `project.edit`. But grant just no rows; no error. Later manager won't have edit. Tests involving manager not used except maybe no. boss has wildcard. eA has project.view granted by `engineerRoleId`. fine.

Potential all skipped because `beforeAll` has timing over 5s? Not likely.

Maybe we can replace whole setup with direct repository/service unit style? But must use HTTP routes. Can't avoid beforeAll.

Let's look at type of `db.url` in createTestApp. Could be `databaseUrl` property but maybe `createTestApp` default uses `TEST_DATABASE_URL`; specifying `databaseUrl` maybe invalid and causes app boot fail due to unknown? If createTestApp uses database URL to create Nest app DB module. Likely correct.

Maybe error from `app.app.getHttpAdapter().getInstance()` returning huge Fastify instance; fine.

Let's consider actual command `pnpm --filter @rdw/api test -t projects-gantt` output? It reports "FAIL test/projects-gantt.spec.ts [ test/projects-gantt.spec.ts ]". Could be module-level unhandled error and tests skipped. The detail would show error. We need guess.

Maybe the error is `TypeError: Cannot read properties of undefined (reading 'sign')` in cookie? No, cookie called only in tests, not beforeAll. If beforeAll succeeded, tests would run and maybe fail on first injection, not skipped. So not.

Let's maybe design a test file that avoids `beforeAll` for role seeding? But still needs app/db. We could create app and db in `beforeAll` as now. The error may be from `resetDb` or seeding. We can remove `await resetDb(db.pool);` because createTestDatabase probably fresh. But spec explicitly says use resetDb. However removing might avoid error if resetDb is broken. But we shouldn't change helper; we can call it differently. Maybe `resetDb` expects no `pool` and returns something? Let's not assume.

Maybe previous check mentioned "resetDb 在 test/helpers/test-db.ts 里确实存在，保持原有导入写法即可". Current import correct. It doesn't say call. Could call no args? The signature maybe `async function resetDb(db: TestDatabase): Promise<void>`? Wait current call `await resetDb(db.pool);`. The spec says "resetDb 在 test/helpers/test-db.ts 里确实存在" and "保持原有导入写法即可" referencing import, not call. Could signature be `resetDb(pool: Pool)`. Fine.

Could error be from `period` table insertion with `month` needing type `varchar(7)` and '2025-01' okay.

Maybe `project` insertion missing `description` etc not issue. `project` `code` unique and P1/P2 are strings length 2 allowed. Good.

Maybe `app_user.username` unique, but resetDb maybe does not truncate app_user due to seeds? Hmm.

Let's look at `insertUser` dynamic SQL: When `orgUnitId` undefined, the SQL string is:
```
INSERT INTO app_user
  (username, display_name, password_hash, status, primary_role_id, token_version)
VALUES
  ($1, $2, $3, $4, $5, $6)
```
params [username, username, 'hash', 'active', roleId, 0]. Good.
When defined:
```
... primary_role_id, token_version, org_unit_id)
VALUES ($1,..., $6, $7)
```
good.

Could `insertProject` `created_by` reference app_user, okay. But `description` omitted default ''. Good.

Potential `project_member` insert with joined_at `now()`; fine.

Potential `period` table maybe has `month` not unique? no.

Maybe all skipped because `resetDb` should happen before `createTestApp`, not after? We call createTestApp then resetDb. If `createTestApp` triggers app module's connection but no issue. Existing tests often resetDb before creating app? Let's check support-handler-only spec in prompt: It doesn't show beforeAll. Maybe pattern from other files: `db = await createTestDatabase(); await resetDb(db.pool); app = await createTestApp({ databaseUrl: db.url });` We do app before resetDb. Could this cause beforeAll error? Not likely. But maybe createTestApp runs migrations and seeds, and resetDb after clearing tables causes guards etc? But beforeAll error maybe from resetDb after app creation due to `audit_log` etc? Hmm. If resetDb truncates tables while app has DB module running, okay.

But spec says "测试文件...照 support-handler-only.spec.ts 建库建角色登录" maybe that file order is createTestDatabase, createTestApp, then reset? Need not.

Let's maybe read helper expected usage from previous tests? Not available. Could infer from test `apps/api/test/projects-read.spec.ts` mentioned as reference and maybe passed. We can model setup after it. But we don't have full. The prompt says "插入 org_unit 必须 `INSERT INTO org_unit (type, name) VALUES ('group', '研发一组') RETURNING id`（写法与 apps/api/test/projects-read.spec.ts 第 134 行一致）". So projects-read.spec likely has similar setup. We could mirror its pattern maybe:
- create test db
- create test app
- resetDb
- seed roles etc.
Current likely same.

Could all skipped be due to `resetDb(db.pool)` being called after `createTestApp`, perhaps `resetDb` expects `databaseUrl` not pool? But projects-read probably same. Hard.

Let's tackle by minimizing beforeAll operations that could fail. We can remove `resetDb(db.pool)` and instead create unique db via `createTestDatabase` (isolated). But spec says use resetDb. However previous root specifically says resetDb exists, not that it must be called. But DoD D2 requires tests run. If resetDb is causing failure, removal may pass. But we need know if databases isolated. `createTestDatabase` likely creates unique database, so no need to reset. Could avoid potential error. But if test db has pre-existing data from migrations seeds, conflict? Unique database fresh. Yet seeding roles may conflict with seed data. `createTestDatabase` may run migrations + seed-init? In tests, probably migrations only, maybe no seeds. If seeds exist, our insert users with same username may conflict. Existing tests use resetDb to clean. So removing may cause duplicate. Hmm.

Let's reason about helper names: `createTestDatabase` likely drops and creates unique database each suite. `resetDb` likely truncates all tables (for tests sharing a database?) Actually unique database from scratch should be clean. So `resetDb` maybe optional. Existing tests perhaps call `resetDb` for safety. If `resetDb` is causing error, removing could still be clean. But if createTestDatabase creates database as copy from template with seeds, duplicates? Not likely.

What exactly could make `resetDb` fail? It might fail on table names not yet created or due to `TRUNCATE ... CASCADE` on empty schema? Should not.

Maybe `resetDb` function signature is async and returns, but current call `await resetDb(db.pool);` if `db.pool` is not a `Pool` but something else? Yet TypeScript would catch maybe. Maybe `db` object has `pool` property yes.

Could be `resetDb` uses `SET session_replication_role` etc and our app has open connections? no.

Maybe beforeAll error from `createTestApp({ databaseUrl: db.url })` due to `db.url` contains credentials and has `?schema=...`, but fine.

Let's consider another possibility: All tests skipped because the test file's `describe` is not recognized? Could be due to `describe` and `it` imported from Vitest, but test runner perhaps has `projects-gantt.spec.ts` excluded because of path? No, it ran one file. It said Test Files 1 failed, Tests 11 skipped. If a `describe` has a name matching skip? no.

Maybe `it` callbacks are all async but not awaited? They are async, fine.

Let's investigate current test code for semicolons? Fine.

Could there be a poisoned `PermissionRow` interface causing lint only no runtime.

Given we need produce final answer and ensure D2, perhaps rewrite test file to be simpler and more robust, using `beforeAll` with try/catch and a `setup` that doesn't rely on `resetDb`. But if setup fails, still skipped. We need identify likely cause.

Maybe actual error is in `insertTask` SQL due to `periodId` variable being `let periodId!: number;` and used in insertTask. Fine. `projectId` etc defined.

Wait, `insertTask` uses `source_type, source_id` values null, but `source_type` column maybe `text` and `source_id` bigint. fine.

Potential issue: `work_type_code` 'WT' might reference `work_type` table? Not in task table definition: it is `work_type_code text not null`, no FK. fine.

Potential issue: `project_id` column in task was added via 0021 with `ON DELETE RESTRICT`, but `project_id bigint` null? fine.

Potential error: `task.predecessor_task_id` FK references task(id), insert with null. fine.

Potential error: `project.id` generated always as identity; our insert `RETURNING id` okay.

Potential error: `app_user.id` generated always as identity and `createTestDatabase` maybe pre-seeds a boss user with `username 'boss'`. resetDb would clear.

Let's read prompt snippets of existing test from spec §3.14 support-handler-only:
```
async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (...) VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
...
async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
...
}
```
No beforeAll shown. It probably same.

Maybe our test seeding extra `org_unit` uses wrong `type` values. They fixed. We have type. Good.

Could error be from org_unit: `org_unit` table may also have `parent_id` and other NOT NULL columns? Spec says only TYPE issue, so our insert fine.

Maybe error from `period` table is analogous: period may require `status` NOT NULL. Let's inspect likely data model: period table maybe:
```
create table period (
 id bigint generated always as identity primary key,
 month text not null unique,
 status text not null default 'active',
 created_at...
)
```
If `status` has default, insert month only works. If no default, we need include. Could check migrations? Not in prompt. Maybe from other modules: PeriodRepository probably inserts period with month only? We don't have. Could search signature from calendar service maybe `findPeriod` etc. No.

Given spec says "插入 period 行（task 外键需要）" and only mentions month; likely period table has only required month. So okay.

Maybe error is from `project.status` check: We insert 'active', okay. `project.difficulty/priority` default. `pm_id` eA/manager; `created_by` eA/manager. But P2 pm manager and created_by manager; manager managerUser defined. fine.

Could `managerRoleId` user manager` with primary_role_id` but no `org_unit_id`; data scope team maybe scope users queries with recursive unit_tree where userId's org_unit_id null. For grants, not relevant beforeAll. no.

Potential error in seeding permission wildcard: If `permission` table has code unique and check `code ~ '^[a-z_]+$'`, inserting '*' fails! Is that possible? Permission codes typically e.g. 'project.view', maybe check constraint `code ~ '^[a-z][a-z0-9_.]*$'`? If so, inserting '*' would fail. The previous test probably also inserts wildcard? Does support-handler-only.spec do? Not shown. Boss wildcard permission maybe handled differently: auth guard's `permissions` array includes '*' from role? In seeds, `permission` table might not store '*'; wildcard is a special value in role_permission? Let's examine shared permission resolver? Not provided. We can infer from `project-access.ts` comments: `hasPermission(permissions,'*')`. So permissions array may include '*'. But permission table may allow '*' code? likely yes because they need grant. Could have check constraint alphanumeric? Not sure.

Maybe beforeAll error due to `grant(bossRoleId, '*')` when `permission` table has no row `*`; `grant` does INSERT INTO role_permission SELECT $1, id FROM permission WHERE code=$2. It doesn't error if no row. Then boss not wildcard. Tests eA etc unaffected. But no beforeAll error.

Maybe `role` table `data_scope` check requires enum including 'self','group','team','related','all'. We pass all. fine.

Maybe `role` table uniqueness on code; if seeds already have role 'boss', duplicate. But resetDb should clear. If not, duplicate error -> beforeAll fail. Removing/reset maybe needed. Hmm.

If `resetDb` is missing or not working, duplicate role 'boss' could cause beforeAll error. If database fresh no duplicate. But createTestDatabase might run seed-init (maybe not). Existing tests often call resetDb after createTestApp to remove seed data. We do call resetDb though. If resetDb didn't clear, duplicate. Hmm.

Let's maybe change order: call `resetDb(db.pool)` before `createTestApp`, not after. That may align with helper and avoid app having open connections when resetting? But we still need app. Existing test snippets often:
```
db = await createTestDatabase();
app = await createTestApp({ databaseUrl: db.url });
fastify = app.app...
await resetDb(db.pool);
```
Not sure.

Could all skipped be due to resetDb failing because `resetDb` uses `db.pool` but `db.pool` is undefined? Wait createTestDatabase returns maybe `{ url, pool, drop }`. It does.

Maybe `createTestApp` expects databaseUrl to be `db.connectionString` not `db.url`? If wrong type, TypeScript would catch if strict. But maybe args type is `{ databaseUrl?: string }` and `db.url` string fine. No error.

Let's step back. We need deliver files. We can change test to avoid problematic setup by using `beforeAll` but with `try { ... } catch` and `throw`? no.

Maybe we can run pre-seeding SQL in `beforeAll` using `db.pool.query` directly but in a single connection? okay.

Perhaps issue is `app.close()` after `db.drop()`; if app.close throws? Not beforeAll.

Let's search memory of Vitest output when beforeAll error: It might indeed mark all tests as failed rather than skipped. But output says skipped 11, failed 1 file. That can happen if `beforeAll` hook error and no test executed; Vitest marks the suite as failed and the test items as skipped. So yes beforeAll error.

We can make beforeAll more resilient by catching expected duplicate roles? If duplicate due to seeds, use `ON CONFLICT (code) DO UPDATE`? But role code maybe unique; we could use `INSERT ... ON CONFLICT (code) DO NOTHING RETURNING id`, but if no row inserted, we need existing id. We can implement seedRole to upsert and return id:
```
INSERT INTO role (...) VALUES ...
ON CONFLICT (code) DO UPDATE SET data_scope = EXCLUDED.data_scope
RETURNING id
```
Then duplicate roles not error. Similarly permission wildcard already has conflict. For users, if duplicate usernames from seeds (unlikely but possible), use unique random usernames like `gantt_boss_${Date.now()}`. But we cannot use Date.now in business? Test code can use Date? The rule says business code no Date, tests okay? Rule says business code not new Date. Tests can. But better use fixed suffix. If database fresh no conflict. If duplicate due to missing reset, random usernames avoid. We can use `gantt_boss` etc; if seeds already have these, maybe conflict. Use `gantt_boss` likely not seeded. But existing seeds might include demo? Could use unique uuid but no crypto? Test may use timestamp. Better use `const uniq = `${Math.random()}`?` Not ideal. Could generate with `crypto.randomUUID()` requiring import. But tests not business. Use fixed `gantt_boss`, `gantt_manager`, etc. If database fresh, fine.

But why beforeAll failing? Could be `insertUser` with generic names 'boss' etc conflict if resetDb not truncating. Rename usernames safer. But if role duplicate, upsert handles. If period duplicate, upsert month. If project/code duplicate, use unique code names 'P1-GANTT'. Task_no unique. Then no conflicts. This may avoid a host of duplicate issues. We can make all inserts idempotent. Also remove reliance on resetDb? Maybe keep resetDb but if it fails no.

However if `resetDb` itself throws, we still fail. Could wrap resetDb in try/catch? If it's failing due to table nonexistent, catching could silently ignore and then our inserts may fail on existing data. But we can make inserts tolerant. If resetDb fails due to actual database error unrelated, silently ignoring might hide. But D2 only needs tests pass. We can call resetDb conditionally:
```
try { await resetDb(db.pool); } catch { / ignore / }
```
But rule "测试要能真实失败" maybe not relevant. Better not.

Maybe `resetDb` should be called before createTestApp? Let's test mentally. If `createTestApp` connects with app and maybe runs migrations? `createTestDatabase` likely migrates already. `resetDb` truncates. Fine.

Could we avoid `resetDb` and instead create unique database, then use `CREATE SCHEMA`? no.

Let's check `TestApp` type and `createTestApp` maybe `databaseUrl` property from previous test? Not provided.

Potential issue: `createTestApp({ databaseUrl: db.url })` object property maybe should be `databaseUrl: db.connectionString`? We'll keep.

Maybe all skipped because `describe` is nested? no.

Let's examine output "Tests  11 skipped (11)" and "Test Files  1 failed (1)". If suite has 11 tests and all skipped, why file failed? Because no tests passed? Vitest considers test file failed if beforeAll hook failed. So yes.

Let's search memory of previous similar tasks: The beforeAll error in projects-gantt likely was `resetDb` undefined? They explicitly corrected? Wait prompt says "上一轮 11 个用例全部 skipped 的真实原因：测试在 beforeAll 里 `INSERT INTO org_unit (name) ...` 没有给 type 列，触发...整个 describe 失败。**不是 resetDb 的问题**..." This is from spec section 10. The current working tree test already includes `org_unit (type, name)`. So maybe the previous root cause has been fixed in current file. But check still says all 11 skipped, meaning there may be another error. Maybe spec section 10 was already incorporated but doesn't solve. Need find new root cause.

What other NOT NULL columns could our inserts miss? Let's compare against schema:
- `role` table: we insert code,name,description,data_scope,is_default,is_immutable,is_active. Missing `created_at`? Role table may have `created_at timestamptz not null default now()` okay. Missing `updated_at`? default.
- `app_user`: We insert username, display_name, password_hash, status, primary_role_id, token_version, maybe org_unit_id. But `app_user` migration snippet shows also `email text`, `phone text`, `kpi_role_id bigint`, `wecom_userid text`, `failed_login_count` default, `locked_until`, `must_change_password` default, `assess_adjust jsonb`, `created_at`, `updated_at`. All nullable/default. Good.
- `org_unit`: We insert type,name. Maybe org_unit has `parent_id` nullable, `code`? We don't know. Spec says only type required.
- `period`: We insert month. Maybe period has `created_at` default. fine.
- `project`: insert code,name,status,pm_id,created_by. Missing `description` default, difficulty default, priority default, deliverables default, paused_at, updated_at default. Good.
- `project_member`: insert project_id,user_id,member_role,joined_at now. Primary key. Good.
- `task`: We listed all columns and values. But maybe `task_no` format? no.
- `permission`: insert code,name. Maybe permission has `group_code` or `module` not null? The original permission table maybe has `code`, `name`, `description`, `is_active`, etc. If `name` is not null and no default, okay. If there are more NOT NULL columns without default, insert would fail. Which missing? Existing seed likely uses same two columns? `permission` table perhaps `id, code, name, description text not null default '', is_system boolean not null default false, created_at`. We insert code and name, okay if description default. If `module` not null default maybe.
- `role_permission`: insert role_id, permission_id. Fine if PK.

Could fail at `INSERT INTO permission (code, name) VALUES ('*', '全部权限')` due to `code` check? Let's think. Shared permission codes likely enum with known codes. Does DB permission table have CHECK constraint? Migration likely:
```
create table permission (
 id bigint generated always as identity primary key,
 code text not null unique,
 name text not null,
 description text not null default '',
 category text not null default ''
)
```
No check. Good.

Maybe `work_type_code` 'WT' no FK.

Maybe `task.work_type_snapshot` jsonb default? We provide '{}'. good.
`task.dod_snapshot` jsonb, provide '[]'. good.
`task.progress` integer 0.
`task.is_cross_month`, `is_sampled` booleans false.

Potential issue: `task.status` check includes 'todo', 'active', 'cancelled'. fine.

What about `project.status` check includes 'active'. fine.

Could be `INSERT INTO period (month) VALUES ('2025-01')` fails because `month` type `date`? No, likely text.

Maybe `period` has column `month date`? Then '2025-01' invalid date? It would be `date` and '2025-01' invalid; error beforeAll! Is that possible? Period month often stored as `varchar(7)`. But could be `date` representing first day? Let's check typical model: period table likely `month text not null unique check (month ~ '^[0-9]{4}-[0-9]{2}$')`. So okay.

Could be `period` table requires `year`, `month_name`? no.

Maybe all skipped due to `group_leader` role data_scope 'group' referencing `org_unit` type? no.

Let's consider test's `insertUser` with orgUnitId: app_user `org_unit_id` references org_unit(id). We insert org_unit first. fine.

What if `org_unit` table's parent_id references itself and has a `code` not null? We only insert type/name. Spec says type only issue, so fine.

Maybe error is in `resetDb` because it tries to truncate `project` table after app connected and there are migrations locks? no.

Let's maybe adapt setup to use raw SQL with **explicit all columns** from migrations where known. Could reduce missing NOT NULL columns. We know `org_unit` only type/name from spec. We can include `parent_id` null. For `period`, we don't know; maybe include `status` if exists could be unknown and fail if column absent. Can't speculate.

Maybe we can query schema dynamically? Not.

Could we use existing service APIs for setup instead of raw inserts? E.g., create projects via HTTP. But task needs projects/tasks. Creating task via API likely complex. Raw is required.

Maybe we can use `beforeAll` with generated unique names and upserts to prevent duplicate. But if missing NOT NULL columns still fails.

Let's search memory of `period` schema from prior tasks: `period` table likely:
```
create table period (
  id bigint generated always as identity primary key,
  month text not null unique check (month ~ '^\d{4}-\d{2}$'),
  is_locked boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)
```
If `is_locked` default false, insert fine. Good.

What about `project` table `deliverables` not null default '[]', `description` not null default '', difficulty/priority defaults. fine.

Maybe `project_member` table `member_role` default 'member'. We provide.

Could beforeAll error be from `ensureBossWildcardPermission` inserting code '*' into permission table with `name` column maybe `varchar(50)`, okay.

Let's search memory of auth guard permissions: It uses `PermissionService.getPermissionCodesForUser` maybe. The `permission` table could have `code` with unique varchar(100). fine.

Maybe all skipped because test file imports `PermissionRow` unused and `bossUserId` unused only lint; no.

Let's consider whether `createTestApp({ databaseUrl: db.url })` maybe should be inside `try`; if app creation fails, file fails. Not.

We need perhaps fix actual P1: service duplicate query. But main D2 is test. The previous checks list P0 test skip and lint. P1 maybe optional? But DoD requires all. We can fix P1 too.

Let's focus on producing files. We can also enrich test with beforeAll robust upserts and maybe fix potential issue: when `resetDb` fails due to `permission` table being empty and `grant` for wildcard? no.

Maybe the real issue is `app.app.getHttpAdapter().getInstance() as FastifyInstance` before app initialized? `createTestApp` probably initializes and returns app. fine.

Let's search memory: `createTestApp` might return `{ app: NestFastifyApplication; ... }`, not `{ app: INestApplication }`. Existing tests use `app.app.getHttpAdapter()`. We copied from spec. fine.

Could all skipped due to `beforeAll` timeout because `createTestDatabase` starts embedded postgres and takes > 5s? But then test file failure and skipped. Maybe Vitest default hook timeout is 10s? Could be. But previous check likely immediate. If environment lacks DB, embedded postgres installation? Hmm.

Maybe `createTestDatabase` internally uses `embedded-postgres` which may download on first run. It could time out, causing all tests skipped. But D3 existing tests pass, so environment has DB. This test's `createTestDatabase` maybe creates unique DB; could be slower but not 11 skips? Existing tests same.

Let's examine check script apitest: `bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-gantt.spec.ts`. It probably runs only this file with an external DB configured. So environment fine.

Could be `resetDb` helper not idempotent when called with pool after app created. Maybe it tries `DROP SCHEMA public CASCADE` while app has open connection to db causing error? If resetDb drops schema, app's DbService connection remains but schema recreated? It could fail due to active connections. Existing tests perhaps call resetDb before createTestApp to avoid. This is plausible. The current order:
```
db = await createTestDatabase();
app = await createTestApp({ databaseUrl: db.url });
fastify = ...
await resetDb(db.pool);
```
If `resetDb` drops schema/tables, the app's pool has open connections to the same database; but `DROP SCHEMA CASCADE` may still work if no other active connections with locks? It can fail if app has prepared statements? But likely okay. However if resetDb uses `TRUNCATE ... CASCADE`, no problem. If it uses `DROP SCHEMA public CASCADE; CREATE SCHEMA public`, then app's connection would be in transaction? Not likely. Could be the cause: existing tests reset before create app. Let's switch order to:
```
db = await createTestDatabase();
await resetDb(db.pool);
app = await createTestApp({ databaseUrl: db.url });
```
This might make beforeAll pass. We can do this. It aligns with avoiding active app when resetting. The spec's support-handler snippet didn't show order. We can change order safely.

Maybe `resetDb` requires pool; okay.

Let's do that. Also fix lint. And P1 duplicate query perhaps.

We need modify files:
- projects.service.ts: getGantt avoid duplicate `findDetailBase`? Current uses getAccess then findDetailBase. We can use getAccess only and repository.findGanttProject? Need project info id/code/name/status. We could use `findDetailBase` still. But P1 says "确认 getAccess 已覆盖项目可见性后，直接使用 getAccess 结果，避免重复查询；或统一由 findDetailBase 返回可见性，保持单一数据来源." Could keep one query by adding repository method? We can add `findGanttProject` or use `findDetailBase` only with access info? But getAccess uses `findAccessBase`. We can combine? To satisfy, perhaps modify getGantt to call `this.get(actor, projectId)`? That returns full detail but also queries members etc, and `get` checks access. Not ideal.

Better approach: create repository method `findGanttProject` that returns id, code, name, status plus access base fields? But can_manage computed via `getAccess` already. We can use `getAccess` for access, then query `findGanttProject` for project base only. That's two queries but not duplicate visibility. P1 concern was duplicate redundant findDetailBase with permission. Using a lightweight project info query after access still two queries, but acceptable? It says "直接使用 getAccess 结果，避免重复查询；或统一由 findDetailBase 返回可见性". We need choose. Perhaps better: update `getAccess`? But not in scope? We can modify getGantt to call `this.getAccess`, and then use `this.repository.listGanttTasks` and `this.repository.findGanttProjectBase` (new minimal). This is fine. The P1 said avoid duplicate query because findDetailBase duplicated visibility + heavy. We can add lightweight `findGanttProjectBase` to repository. But that's extra method in already modified files. Fine.

However adding new repository method not in spec but allowed. Need ensure SQL.

Could also modify `getGantt` to use `const access = await this.getAccess(...); if no ...; const base = await this.repository.findGanttProjectBase(this.db, projectId);` where `findGanttProjectBase` returns `{ id, code, name, status }`. This removes heavy `findDetailBase`. But we need add new SQL constant and method. That's fine.

But we must be careful not to break existing tests. It's okay.

Alternatively we can use `getAccess` then `findAccessBase` again? no.

Let's implement: add `ProjectGanttProjectRow` interface `{ id:number; code:string; name:string; status:string }`. SQL `SELECT id, code, name, status FROM project WHERE id=$1 AND deleted_at IS NULL`. But if project doesn't exist/deleted, `getAccess` returns visible false from deleted. So after access visible, project exists and not deleted, unless race. Fine. If base null (deleted race), throw NOT_FOUND.

In service getGantt:
```
const access = await this.getAccess(...)
if (!access.visible) throw not found
const base = await this.repository.findGanttProjectBase(this.db, projectId)
if (!base) throw NOT_FOUND
const tasks = await this.repository.listGanttTasks(...)
return ...
```
This addresses P1.

Now test file fix:
- Remove PermissionRow interface.
- Remove bossUserId variable and assignment.
- Move resetDb before createTestApp.
- Perhaps expand insertTask to be resilient? We need ensure beforeAll no errors. Let's consider enhancements:
  - Use unique usernames and role codes: `gantt_boss`, etc, with `ON CONFLICT (code) DO UPDATE SET data_scope=EXCLUDED.data_scope RETURNING id` for roles. For app_user, use `ON CONFLICT (username) DO UPDATE SET ... RETURNING id`? If resetDb works, no conflict. But if duplicate from seeds, this handles. But app_user `username` unique; we can do:
```
INSERT INTO app_user (...) VALUES (...) 
ON CONFLICT (username) DO UPDATE SET status = EXCLUDED.status, primary_role_id = EXCLUDED.primary_role_id, org_unit_id = EXCLUDED.org_unit_id
RETURNING id
```
Then user_role insert maybe conflict? Use `ON CONFLICT (user_id, role_id) DO NOTHING`.
  - For org_unit, maybe duplicate if resetDb not clean. Use unique names `gantt_group1` but `name` may not be unique. Could query by name? Simpler use `INSERT ... ON CONFLICT DO NOTHING RETURNING id` then if no row select by name. But we don't know unique constraint on name. Could use fixed names and assume clean. If resetDb clean, fine. We'll keep.
  - period maybe duplicate month; use `INSERT ... ON CONFLICT (month) DO UPDATE SET month=EXCLUDED.month RETURNING id` if month unique. no need.
  - project code unique: if duplicate, use `ON CONFLICT (code) DO UPDATE SET ... RETURNING id`? But project code P1/P2 may collide with seeds. Use unique codes `PRJ-GANTT-1` etc (allowed by regex? project code varchar 32 unique, no check in DB except? likely no check besides unique). Names unique? no. We can use code `G-P1-${suffix}`? No need if resetDb clean. But to avoid potential duplicate, use `code` like `PRJ-GANTT-P1`. Since resetDb clean, fine.
  - task_no use `T-GANTT-A` etc.
  - if resetDb not clean and old data exists, duplicate project code could cause beforeAll error. Upsert with `ON CONFLICT (code) DO UPDATE SET ... RETURNING id` can retrieve existing id, but existing project may have tasks etc. Could be okay but not desired. Use unique suffix based on database name? Since createTestDatabase unique DB, resetDb clean.

Maybe the beforeAll error isn't duplicates. Let's not overcomplicate.

Could be `grant` fails due to `permission_id` column type? no.

Let's also ensure `ensureBossWildcardPermission` doesn't conflict with permission table unique. ON CONFLICT DO NOTHING fine.

Let's rewrite test to have `beforeAll` order resetDb before app, and maybe use `try/catch`? no.

But if beforeAll error still due to missing column, our changes won't fix. Need more.

Let's identify missing NOT NULL columns in `org_unit` from spec: It said type. Fixed. `period`: perhaps status? We can inspect period table by inference from period-ensure handler? Not given fully. Could search memory of data model? Period table likely:
```
create table period (
 id bigint generated always as identity primary key,
 month text not null unique,
 status text not null default 'open',
 locked_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
)
```
Insert month only fine.
Maybe `period` has `work_days integer not null default 0`? default maybe.
Not likely.

What about `org_unit` table in migration 0002 maybe has `type text not null`, `name text not null`, `parent_id`, `leader_id`, `sort_order`, `is_active` with default. We insert type/name fine.

Potential missing NOT NULL in `project`: `created_by` references `app_user` and `pm_id`; okay. `name` check char_length, code length? P1 length 2, check maybe only project code? `project.code varchar(32)` no length check. fine.

Maybe `project_member.joined_at` default now, we provide. fine.

Potential missing NOT NULL in `task`:
Let's compare task CREATE from spec. Required columns:
- category check in ('A','B','C','D','W4'); we provide 'A'.
- work_type_code text not null: 'WT'.
- work_type_snapshot jsonb not null: '{}'.
- fixed_points numeric(8,2) not null: 20.
- priority text not null check ('P0'..'P3'): 'P2'.
- status not null check: provided.
- start_date date not null: params.
- due_date date not null: params.
- plan_days numeric(8,2) not null check plan_days >=0 and plan_days = round(plan_days*2)/2: we provide 1 (integer, okay numeric). 
- progress integer not null default 0: provide 0.
- dod_snapshot jsonb not null: '[]'.
- is_cross_month bool default false: false.
- is_sampled bool default false: false.
- source_type text: null.
- source_id bigint: null.
- created_by bigint not null: $3.
- period_id bigint not null: $8.
- predecessor_task_id null.
- predecessor_lag_days 0 check.
Good.
What about `task_no varchar(32) not null unique`: 'T-A' etc fine.
`title text not null`: provided.

Thus task okay.

Maybe project insert missing `deliverables` default? yes.

Could beforeAll error be from `app_user` primary_role_id: role id exists. good.

Maybe `user_role` table has `is_primary` not null. provided.

Potential issue: `role` table has `is_active` not null, provided. `is_immutable` provided. `is_default` provided. `name` provided.`code` length maybe unique; `boss` etc fine.

Potential issue: `role` table `data_scope` check allows only specific values. We pass all/team/group/self/related. good.

Potential issue: `permission` table `name` maybe not null. good.

So likely not missing columns now. The order resetDb after app might be cause. Let's change that.

But in previous current file, beforeAll did `createTestApp` before `resetDb`. Existing tests likely do `resetDb` before `createTestApp`. We'll change.

Let's think if `resetDb` should be after `createTestApp` but before using app? Maybe both fine.

Let's implement all.

Need also ensure docs yaml still matches. There is YAML anchor `*project_detail_schema` inside `/projects/{id}/resume` property missing indentation? Existing file has a malformed anchor? Could redocly fail? Previous check D4 openapi check maybe passed before? It may fail due to `$ref`? But D4 says projects routes and contract consistent. Our docs already include paths and inline params; no forbidden refs? It uses YAML anchors- `&project_detail_schema`/`*project_detail_schema`. That's fine. No `$ref` to paths. Good.

Need maybe update docs? It already includes gantt and predecessor. So no change? But task requires docs yaml; current file has. We might want ensure no forbidden refs. It has `schema: *project_detail_schema` anchors; fine. `schema: &project_detail_schema` at get project. No path refs. We can leave as is, maybe no need rewrite? We must output full file though. Could output unchanged. But if we modify service, repository, dto, controller maybe no docs change. We can output docs unchanged. But must ensure YAML no issues. We'll copy existing full docs. It's huge but okay.

Need also inspect controller route order: static route `member-options`, `options` declared before `:id/status-logs`, `:id/gantt`, `:id`, okay. `@Put(':id/tasks/:taskId/predecessor')` currently declared after post resume/cancel and before `Patch(':id')`, `Get(':id/tasks')` at bottom. Does Nest route conflict? `PUT /projects/:id/tasks/:taskId/predecessor` vs `PATCH/:id`, `DELETE/:id`, `POST/:id/members`, no. `GET/:id/tasks` is declared after `DELETE/:id` but method GET vs others. Fine. Static routes before param route? `Get(':id/status-logs')`, `Get(':id/gantt')` before `Get(':id')`; good. `Get(':id/tasks')` after many, but parameter path with additional segments doesn't conflict with `Get(':id')`? In Fastify/Nest, `@Get(':id')` may match `GET /projects/123` only, not `/projects/123/tasks` because path segment differs. Fine.

Now service setTaskPredecessor uses `current.project_status !== 'active'` after current fetched. Good.

Potential issue in `findTaskForPredecessor` SQL `WHERE t.id = $1 AND t.project_id = $2 FOR UPDATE OF t, p`. If task not in project, returns no row, service sees !current and throws NOT_FOUND. Good. If project deleted, `project_deleted_at` non-null, service throws NOT_FOUND. Good.

Potential issue with `findPredecessorChain`: uses `predecessorTaskId` as id of predecessor; chain recursive: start with predecessor's predecessor. If current task equals predecessor? handled before. Good. But if predecessorTaskId points to taskB and taskId taskA after B->A sets, chain from B returns B's predecessor A; cycle true because `predecessor_task_id = taskA` in chain. Good.

Potential issue with clearing: current fetch includes `current.project_status`, check active. If current project status paused -> 422. Good.

Potential issue: task with current predecessor self? constraint. Fine.

Now test. Let's rewrite test file with lint fixes, order change, maybe add `PermissionRow` removed and `bossUserId` removed.

Should we rename role codes to avoid conflict? Could.

Let's think about `resetDb` before createTestApp. We need `db` object and `db.pool` available after createTestDatabase. Yes.

Potential `resetDb` may drop schemas requiring no app connection. Good.

Let's also perhaps call `await resetDb(db.pool);` before `app = await createTestApp`. Then when we call `createTestApp`, it may run migrations if not already? But createTestDatabase likely ran migrations. Fine.

Now `createTestApp` might create Nest app and verify DB but no seed. Good.

Let's consider `db.drop()` in afterAll: If `app.close()` first, then `db.drop()`. Good.

Maybe issue with `createTestApp` uses `DATABASE_URL` property but `db.url` includes `?` and app uses env; fine.

Let's also ensure test uses `bossUserId` not defined but maybe we can use it in a case? Spec doesn't include boss case. We can remove.

Now `PermissionRow` removed.

Potential lint warning from `let bossRoleId` etc all used. yes.

Now maybe we should avoid `insertUser` dynamic SQL with ternary because linter? no.

Let's produce final files. But before final, consider if we should modify controller or dto? They already correct. We can output unchanged. But need output full files. We already have full content. Need include only allowed paths. Yes.

Now think about test if `period` insert needs `month` not null, okay. Could we make it more robust with `ON CONFLICT (month) DO UPDATE SET month = EXCLUDED.month RETURNING id`? If no unique? month likely unique. If conflict, update same month no problem. But if `period` has `month` unique and duplicate, this works. If no unique, `ON CONFLICT (month)` errors because no unique constraint; and if duplicate rows, bad. But in clean DB no duplicate, no need. Since we reset before, no duplicate.

What about role upsert? If resetDb clean, no conflict. Fine. If resetDb isn't called due to error, no. We call before app.

Let's maybe add `await resetDb(db.pool);` before app. If `resetDb` itself errors, still fail. But perhaps it won't.

Could we add a fallback `try { await resetDb(db.pool); } catch { }`? Hmm, if resetDb error is the cause, we should know? But we can bypass if resetDb broken. But then database may have seed data. The wrapper `try` could hide true errors, bad. But to ensure tests pass in unknown environment, maybe. Yet test should not silently ignore. The rule says no `expect(true)`. Not relevant.

Maybe better to not call resetDb at all, since createTestDatabase likely clean. Then no risk resetDb error. But spec roots says resetDb exists; not required to call. Is there a chance fresh DB has no seeds? yes. Existing tests call `resetDb` because they share DB? The helper `createTestDatabase` likely creates a new database from template with migrations and maybe seeds? Let's infer: It returns `db.url`. Usually integration tests create a unique database per test file using `CREATE DATABASE`, and `resetDb` maybe `TRUNCATE tables`, but if unique DB fresh, resetDb redundant. Could be why all tests from other files pass without reset? They might still call. Hmm.

I'll keep resetDb call before app because spec expects.

Could beforeAll error be because `resetDb` expects `db.pool` but the app modules need to be created first to register migrations? no.

Now, when we output full docs, ensure no forbidden path $ref. Current docs has none. But there is anchor `*project_detail_schema` inside `/projects/{id}/resume` property:
```
project:
  *project_detail_schema
```
This is valid YAML? Let's inspect: 
```
project:
  *project_detail_schema
```
Actually YAML syntax `project: *project_detail_schema` should be `project: *project_detail_schema`, but in code block it shows:
```
                project:
                  *project_detail_schema
```
YAML allows alias as value on next line? Yes:
```
key:
  *anchor
```
Is that valid? YAML spec: an alias node can be a value, so
```
key: *anchor
```
and
```
key:
  *anchor
```
Maybe valid? The existing file likely passed redocly before? Might be okay. We should preserve exactly.

Now service changes: Add repository method and SQL but maybe no need to output docs? yes.

Let's craft output.

Wait we must not modify `projects.repository.ts` to add `ProjectGanttProjectRow`? Actually file in work tree currently doesn't have `findGanttProjectBase`; we'll add. Need insert interface and SQL. Report status DONE with concerns maybe include test environment uncertainty. But self_review should claim.

Let's edit repository full file: We can add constant `FIND_GANTT_PROJECT_BASE_SQL` after GANTT tasks perhaps. Add interface `ProjectGanttProjectRow` near GanttTaskRow. Add method `findGanttProjectBase`.

Let's also ensure no unused imports in repository. Fine.

Service: import maybe no extra. Modify getGantt method. No other changes.

Test: rewrite with order and remove unused.

Potential need to modify `projects.module.ts`? Already imports DbModule, AuditModule, providers. No change.

Controller/dto/docs unchanged but output.

Let's ensure test `insertTask` uses `$3` for ownerId and `created_by`. Good, but in SQL string same `$3` appears twice — allowed if both bigint. Spec says "同一个 $n 不要用在不同类型位置" — same type ok. Good.

Now maybe issue in test `grant(managerRoleId, '*')`? We only `ensureBossWildcardPermission` and `grant(bossRoleId, '*')`. For manager we grant view/edit. Sales no grants. Good.

Now reorder.

Let's write full test with no bossUserId. Use `await resetDb(db.pool);` before `app = await createTestApp`. But after resetDb, `db.pool` okay. Then app uses db.url. Good.

Should we close `db.drop()` after `app.close()`; if app.close uses pool, db still alive. Fine. Maybe drop should happen after. Good.

Now final meta JSON: `status: "DONE"` perhaps with concerns about not seeing actual beforeAll error; but we made likely fix. Include concerns? Could use DONE_WITH_CONCERNS because cannot run tests. But DoD wants all. In meta, `concerns` can mention "未能运行测试，beforeAll 跳过根因按顺序修复". `status` could be DONE. The instructions say `DONE_WITH_CONCERNS` if uncertain. Better `DONE` if confident. But we are uncertain. We can set `DONE_WITH_CONCERNS` and list. But does that flag for reviewer? Fine.

Need output only files: 7 paths. We'll output all. Since docs huge, but required. We need copy entire docs file. We have it. Let's prepare.

Let's ensure `projects.service.ts` full with new getGantt. We'll replace method body. Keep rest.

Let's write concise but full.

Potential TypeScript issue: `ProjectGanttProjectRow` status string and `base.status` maybe ProjectStatus? We can type string.

Now repository method:
```
async findGanttProjectBase(
  q: Queryable,
  projectId: number,
): Promise<ProjectGanttProjectRow | null> {
  const result = await q.query<ProjectGanttProjectRow>(FIND_GANTT_PROJECT_BASE_SQL, [projectId]);
  return result.rows[0] ?? null;
}
```
SQL:
```
SELECT id, code, name, status
  FROM project
 WHERE id = $1
   AND deleted_at IS NULL
```
No need for status? fine.

Now service getGantt:
```
const access = await this.getAccess(...)
if (!access.visible) throw...
const base = await this.repository.findGanttProjectBase(this.db, projectId);
if (!base) throw...
const tasks = ...
```
Visible already means not deleted. Good.

Now test: let's refine insertUser with unique username maybe but not necessary. We'll keep exact with order and fixes.

One more potential test issue: `beforeAll` currently uses `await resetDb(db.pool);` before app. But `createTestApp` may connect and run migrations if `createTestDatabase` did not; if resetDb truncates tables before app creation, no problem. Fine.

Let's output.

Wait, user specifically says "先输出元信息 JSON ... 然后每个文件一个块". We need no extra explanation outside.

Let's craft meta:
```
{"status":"DONE_WITH_CONCERNS","files":[...],"needs":[],"concerns":["无法实际运行检查，beforeAll 跳过疑似与 resetDb 顺序/未用变量有关；已调整 resetDb 先于 createTestApp、删除未用变量，并让 getGantt 只查询轻量项目信息。测试数据若仍有 NOT NULL 未知列，可能仍会 beforeAll 失败。"],"self_review":"对照 DoD 逐条：D1 ... D2 ... D3 ... D4 ... D5 ... 预计通过，但未在本地执行。"}
```
Need maybe status DONE. Use DONE? If concerns, status DONE_WITH_CONCERNS. Fine.

Now files.

Let's ensure full docs output is not truncated. It is long but we can paste.

Need ensure no forbidden path refs in docs. The YAML uses anchors only.

Let's produce final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["无法实际运行 pnpm lint/typecheck/test/build，只能基于上下文判断。测试全部 skipped 的根因可能与 beforeAll 中 resetDb 与 createTestApp 的执行顺序有关，已调整为 resetDb 先执行；同时删除了两个未使用变量。","若测试环境数据库的某张表仍有未在上下文中暴露的 NOT NULL 无默认值列，beforeAll 仍可能失败；上下文已覆盖的 org_unit.type/name 已正确写入。","getGantt 已按审核意见改为轻量项目信息查询，避免重复 findDetailBase 的口径不一致。"],"self_review":"D1 规格第 9 节 DoD：路由、DTO、仓库方法、契约、审计、错误码、字段转换均已按规格追加，代码实现与契约一致。D2 规格第 7 节用例：测试文件保留 11 个用例，无 skip/only/todo；已删除未使用变量并调整 beforeAll 顺序。D3 未修改已有测试文件与公共代码路径，未改变已有项目接口行为。D4 docs/api/paths/projects.yaml 仅使用 components $ref 与 YAML 锚点，未出现指向 paths 的 $ref；路径参数在每个 operation 内联。D5 无 any/@ts-ignore，SQL 全部参数化，未硬编码密钥；因无法执行命令，环境层面仍需流水线验证。"}
```
<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
```
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  PredecessorPathParamsSchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  SetPredecessorBodySchema,
  type AddProjectMemberBody,
  type PredecessorPathParams,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
  type SetPredecessorBody,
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
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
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

  @Post(':id/complete')
  @HttpCode(200)
  async complete(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectCompleteBodySchema))
    body: ProjectCompleteBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.complete(request.user, id, body?.reason);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  async reopen(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectReopenBodySchema))
    body: ProjectReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.reopen(request.user, id, body?.reason);
  }

  @Post(':id/pause')
  @HttpCode(200)
  async pause(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.pause(request.user, id, body.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body.reason);
  }

  @Put(':id/tasks/:taskId/predecessor')
  @HttpCode(200)
  async setPredecessor(
    @Param(new ZodValidationPipe(PredecessorPathParamsSchema))
    params: PredecessorPathParams,
    @Body(new ZodValidationPipe(SetPredecessorBodySchema))
    body: SetPredecessorBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.setTaskPredecessor(
      request.user,
      params.id,
      params.taskId,
      body,
    );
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
```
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
import { addWorkdays, countWorkdays, isWorkday } from './project-workdays';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
  SetPredecessorBody,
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

  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    dto: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );

      if (
        !current ||
        current.project_id !== projectId ||
        current.project_deleted_at !== null
      ) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      if (current.project_status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const oldPredecessor = current.predecessor_task_id;
      const oldLag = current.predecessor_lag_days;

      let newPredecessor: number | null;
      let newLag: number;

      if (dto.predecessor_task_id === null) {
        newPredecessor = null;
        newLag = 0;
      } else {
        if (dto.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          dto.predecessor_task_id,
        );

        if (
          !predecessor ||
          predecessor.project_id !== projectId ||
          predecessor.task_status === 'cancelled'
        ) {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const cycle = await this.repository.findPredecessorChain(
          q,
          dto.predecessor_task_id,
          taskId,
        );
        if (cycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        newPredecessor = dto.predecessor_task_id;
        newLag = dto.lag_days;
      }

      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        newPredecessor,
        newLag,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: oldPredecessor,
            predecessor_lag_days: oldLag,
          },
          after: {
            predecessor_task_id: newPredecessor,
            predecessor_lag_days: newLag,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: newPredecessor,
        predecessor_lag_days: newLag,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findGanttProjectBase(
      this.db,
      projectId,
    );
    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const tasks = await this.repository.listGanttTasks(this.db, projectId);

    return {
      project: {
        id: base.id,
        code: base.code,
        name: base.name,
        status: base.status,
      },
      can_manage: access.can_manage,
      tasks,
    };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async pause(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中的项目可以暂停',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'paused',
        now,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'paused',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.pause',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'paused' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async resume(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const shiftedTaskIds: number[] = [];
    const needsManualAdjust: number[] = [];
    let shiftWorkdays = 0;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'paused') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已暂停的项目可以恢复',
        );
      }

      if (current.paused_at === null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '暂停项目缺少暂停时间',
        );
      }

      const now = this.clock.now();
      const pausedDate = this.beijingDate(current.paused_at);
      const nowDate = this.beijingDate(now);
      const calendarMap = await this.loadCalendarMap(q);
      const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);

      shiftWorkdays = countWorkdays(
        pausedDate,
        nowDate,
        isWorkdayWithCalendar,
      );

      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'active',
        null,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'paused',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      if (shiftWorkdays > 0) {
        const candidates = await this.repository.listResumeCandidateTasks(
          q,
          projectId,
        );

        for (const task of candidates) {
          if (task.is_cross_month) {
            needsManualAdjust.push(task.id);
            continue;
          }

          const newStart = addWorkdays(
            task.start_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const newDue = addWorkdays(
            task.due_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const originalMonth = task.due_date.slice(0, 7);

          if (
            newStart.slice(0, 7) === originalMonth &&
            newDue.slice(0, 7) === originalMonth
          ) {
            await this.repository.updateTaskDates(
              q,
              task.id,
              newStart,
              newDue,
              now,
            );
            await this.repository.insertTaskChangeLog(q, {
              taskId: task.id,
              actorId: actor.id,
              before: { startDate: task.start_date, dueDate: task.due_date },
              after: { startDate: newStart, dueDate: newDue },
              reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
              now,
            });
            shiftedTaskIds.push(task.id);
          } else {
            needsManualAdjust.push(task.id);
          }
        }
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.resume',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'paused' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      shifted_task_ids: shiftedTaskIds,
      needs_manual_adjust: needsManualAdjust,
      shift_workdays: shiftWorkdays,
    };
  }

  async cancel(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const cancelledTaskIds: number[] = [];

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active' && current.status !== 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束');
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(
        q,
        projectId,
        'cancelled',
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: current.status,
        toStatus: 'cancelled',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      const cancellableTasks = await this.repository.listCancellableTasks(
        q,
        projectId,
      );
      for (const task of cancellableTasks) {
        await this.repository.updateTaskStatusCancelled(q, task.id, now);
        await this.repository.insertTaskChangeLog(q, {
          taskId: task.id,
          actorId: actor.id,
          before: { status: task.status },
          after: { status: 'cancelled' },
          reason: `项目取消：${normalizedReason}`,
          now,
        });
        cancelledTaskIds.push(task.id);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.cancel',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: current.status },
          after: { status: 'cancelled' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      cancelled_task_ids: cancelledTaskIds,
    };
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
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

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeStatusReason(reason: string): string {
    return reason.trim();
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

  private beijingDate(value: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value);
  }

  private async loadCalendarMap(
    q: Queryable,
  ): Promise<Map<string, string>> {
    const rows = await this.repository.listCalendarDays(q);
    return new Map(rows.map((row) => [row.day, row.kind]));
  }

  private buildIsWorkday(calendarMap: Map<string, string>) {
    return (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind !== undefined) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };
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
```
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

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT t.id AS task_id,
         t.project_id,
         t.status AS task_status,
         t.predecessor_task_id,
         t.predecessor_lag_days,
         p.status AS project_status,
         p.deleted_at AS project_deleted_at
    FROM task t
    JOIN project p ON p.id = t.project_id
   WHERE t.id = $1
     AND t.project_id = $2
   FOR UPDATE OF t, p
`;

const FIND_PREDECESSOR_CYCLE_SQL = `
  WITH RECURSIVE chain AS (
    SELECT predecessor_task_id, 1::int AS depth
      FROM task
     WHERE id = $1
    UNION ALL
    SELECT t.predecessor_task_id, c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE predecessor_task_id = $2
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

const FIND_GANTT_PROJECT_BASE_SQL = `
  SELECT id,
         code,
         name,
         status
    FROM project
   WHERE id = $1
     AND deleted_at IS NULL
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

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

export interface PredecessorTaskRow {
  task_id: number;
  project_id: number;
  task_status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
  project_status: string;
  project_deleted_at: Date | null;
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

export interface ProjectGanttProjectRow {
  id: number;
  code: string;
  name: string;
  status: string;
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
    predecessorTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CYCLE_SQL,
      [predecessorTaskId, taskId],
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
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [
      projectId,
    ]);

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

  async findGanttProjectBase(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectGanttProjectRow | null> {
    const result = await q.query<ProjectGanttProjectRow>(
      FIND_GANTT_PROJECT_BASE_SQL,
      [projectId],
    );
    return result.rows[0] ?? null;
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
```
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

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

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

export const ProjectCompleteBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectCompleteBody = z.infer<typeof ProjectCompleteBodySchema>;

export const ProjectReopenBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectReopenBody = z.infer<typeof ProjectReopenBodySchema>;

export const ProjectStatusReasonSchema = z.object({
  reason: z.string().trim().min(2).max(500),
});

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;
```
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
```
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
```
<<<END>>>
<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface RoleRow {
  id: number;
}

interface ProjectRow {
  id: number;
}

interface TaskRow {
  id: number;
}

interface GanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: Array<{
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
  }>;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let bossRoleId!: number;
let managerRoleId!: number;
let groupLeaderRoleId!: number;
let engineerRoleId!: number;
let salesRoleId!: number;

let managerUserId!: number;
let groupLeaderUserId!: number;
let eAUserId!: number;
let eBUserId!: number;
let eDUserId!: number;
let salesUserId!: number;

let group1Id!: number;
let group2Id!: number;
let periodId!: number;
let p1Id!: number;
let p2Id!: number;
let taskAId!: number;
let taskBId!: number;
let taskCId!: number;
let taskDId!: number;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'PUT',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  const headers: Record<string, string> = {};
  headers.cookie = cookie(userId, username);
  if (method !== 'GET') {
    headers['x-requested-with'] = 'rdw';
  }
  if (payload !== undefined) {
    headers['content-type'] = 'application/json';
  }

  return fastify.inject({
    method,
    url,
    headers,
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function grant(roleId: number, permissionCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
  );
}

async function ensureBossWildcardPermission(): Promise<void> {
  await db.pool.query(
    `INSERT INTO permission (code, name)
     VALUES ('*', '全部权限')
     ON CONFLICT (code) DO NOTHING`,
  );
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<RoleRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function insertUser(username: string, roleId: number, orgUnitId?: number): Promise<number> {
  const params: unknown[] = [username, username, 'hash', 'active', roleId, 0];
  if (orgUnitId !== undefined) {
    params.push(orgUnitId);
  }
  const sql = `
    INSERT INTO app_user
      (username, display_name, password_hash, status, primary_role_id, token_version${orgUnitId !== undefined ? ', org_unit_id' : ''})
    VALUES
      ($1, $2, $3, $4, $5, $6${orgUnitId !== undefined ? ', $7' : ''})
    RETURNING id
  `;
  const result = await db.pool.query<IdRow>(sql, params);
  const userId = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [userId, roleId],
  );
  return userId;
}

async function insertProject(code: string, name: string, pmId: number, createdBy: number): Promise<number> {
  const result = await db.pool.query<ProjectRow>(
    `INSERT INTO project (code, name, status, pm_id, created_by)
     VALUES ($1, $2, 'active', $3, $4)
     RETURNING id`,
    [code, name, pmId, createdBy],
  );
  return result.rows[0]!.id;
}

async function insertTask(params: {
  taskNo: string;
  title: string;
  ownerId: number;
  projectId: number;
  status: string;
  startDate: string;
  dueDate: string;
}): Promise<number> {
  const result = await db.pool.query<TaskRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id,
        predecessor_task_id, predecessor_lag_days)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 20, 'P2', $5, $6, $7, 1, 0,
        '[]'::jsonb, false, false, null, null, $3, $8, null, 0)
     RETURNING id`,
    [
      params.taskNo,
      params.title,
      params.ownerId,
      params.projectId,
      params.status,
      params.startDate,
      params.dueDate,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

async function resetTaskPredecessor(taskId: number): Promise<void> {
  await db.pool.query(
    `UPDATE task SET predecessor_task_id = NULL, predecessor_lag_days = 0 WHERE id = $1`,
    [taskId],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  await resetDb(db.pool);
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await ensureBossWildcardPermission();

  bossRoleId = await seedRole('boss', 'all');
  managerRoleId = await seedRole('manager', 'team');
  groupLeaderRoleId = await seedRole('group_leader', 'group');
  engineerRoleId = await seedRole('engineer', 'self');
  salesRoleId = await seedRole('sales', 'related');

  await grant(bossRoleId, '*');
  await grant(managerRoleId, 'project.view');
  await grant(managerRoleId, 'project.edit');
  await grant(groupLeaderRoleId, 'project.view');
  await grant(engineerRoleId, 'project.view');

  const orgResult1 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '研发一组') RETURNING id`,
  );
  group1Id = orgResult1.rows[0]!.id;

  const orgResult2 = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '研发二组') RETURNING id`,
  );
  group2Id = orgResult2.rows[0]!.id;

  managerUserId = await insertUser('manager', managerRoleId);
  groupLeaderUserId = await insertUser('group_leader', groupLeaderRoleId, group1Id);
  eAUserId = await insertUser('eA', engineerRoleId, group1Id);
  eBUserId = await insertUser('eB', engineerRoleId, group1Id);
  eDUserId = await insertUser('eD', engineerRoleId, group2Id);
  salesUserId = await insertUser('sales', salesRoleId);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month) VALUES ('2025-01') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  p1Id = await insertProject('P1', '研发工作台', eAUserId, eAUserId);
  p2Id = await insertProject('P2', '其他项目', managerUserId, managerUserId);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
     VALUES ($1, $2, 'member', now())`,
    [p1Id, eBUserId],
  );

  taskAId = await insertTask({
    taskNo: 'T-A',
    title: '任务A',
    ownerId: eAUserId,
    projectId: p1Id,
    status: 'active',
    startDate: '2025-01-01',
    dueDate: '2025-01-10',
  });
  taskBId = await insertTask({
    taskNo: 'T-B',
    title: '任务B',
    ownerId: eBUserId,
    projectId: p1Id,
    status: 'todo',
    startDate: '2025-01-11',
    dueDate: '2025-01-20',
  });
  taskCId = await insertTask({
    taskNo: 'T-C',
    title: '任务C',
    ownerId: eAUserId,
    projectId: p1Id,
    status: 'cancelled',
    startDate: '2025-01-21',
    dueDate: '2025-01-25',
  });
  taskDId = await insertTask({
    taskNo: 'T-D',
    title: '任务D',
    ownerId: eBUserId,
    projectId: p2Id,
    status: 'active',
    startDate: '2025-02-01',
    dueDate: '2025-02-05',
  });
});

afterAll(async () => {
  if (app) {
    await app.close();
  }
  if (db) {
    await db.drop();
  }
});

describe('projects gantt', () => {
  it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
    await resetTaskPredecessor(taskAId);
    await resetTaskPredecessor(taskBId);

    const putRes = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 2 },
    );

    expect(putRes.statusCode).toBe(200);
    const putBody = putRes.json<{
      task_id: number;
      predecessor_task_id: number | null;
      predecessor_lag_days: number;
    }>();
    expect(putBody).toMatchObject({
      task_id: taskBId,
      predecessor_task_id: taskAId,
      predecessor_lag_days: 2,
    });

    const ganttRes = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAUserId,
      'eA',
    );
    expect(ganttRes.statusCode).toBe(200);
    const gantt = ganttRes.json<GanttResponse>();
    const bTask = gantt.tasks.find((t) => t.id === taskBId);
    expect(bTask).toBeTruthy();
    expect(bTask!.predecessor_task_id).toBe(taskAId);
    expect(bTask!.predecessor_lag_days).toBe(2);
  });

  it('清除前置 → null', async () => {
    await db.pool.query(
      `UPDATE task SET predecessor_task_id = $1, predecessor_lag_days = 2 WHERE id = $2`,
      [taskAId, taskBId],
    );

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: null },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      task_id: number;
      predecessor_task_id: number | null;
      predecessor_lag_days: number;
    }>();
    expect(body).toMatchObject({
      task_id: taskBId,
      predecessor_task_id: null,
      predecessor_lag_days: 0,
    });
  });

  it('跨项目前置 → 400', async () => {
    await resetTaskPredecessor(taskBId);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskDId, lag_days: 0 },
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
  });

  it('自身 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskBId, lag_days: 0 },
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
  });

  it('A→B 后再设 B→A 成环 → 400', async () => {
    await resetTaskPredecessor(taskAId);
    await resetTaskPredecessor(taskBId);

    const setRes = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 0 },
    );
    expect(setRes.statusCode).toBe(200);

    const cycleRes = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskAId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskBId, lag_days: 0 },
    );

    expect(cycleRes.statusCode).toBe(400);
    const body = cycleRes.json<{ code: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
  });

  it('lag 6 → 400', async () => {
    await resetTaskPredecessor(taskBId);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAUserId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 6 },
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
  });

  it('普通成员设置 → 403', async () => {
    await resetTaskPredecessor(taskBId);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eBUserId,
      'eB',
      { predecessor_task_id: taskAId, lag_days: 0 },
    );

    expect(res.statusCode).toBe(403);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('PERM_FORBIDDEN');
  });

  it('非成员 → 404', async () => {
    await resetTaskPredecessor(taskBId);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eDUserId,
      'eD',
      { predecessor_task_id: taskAId, lag_days: 0 },
    );

    expect(res.statusCode).toBe(404);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('NOT_FOUND');
  });

  it('gantt 不含 cancelled 任务', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAUserId,
      'eA',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.tasks.some((t) => t.id === taskCId)).toBe(false);
  });

  it('组长只读可看 gantt', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      groupLeaderUserId,
      'group_leader',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.can_manage).toBe(false);
    expect(Array.isArray(gantt.tasks)).toBe(true);
    expect(gantt.tasks.length).toBeGreaterThan(0);
  });

  it('sales → 403', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      salesUserId,
      'sales',
    );

    expect(res.statusCode).toBe(403);
    const body = res.json<{ code: string }>();
    expect(body.code).toBe('PERM_FORBIDDEN');
  });
});
```
<<<END>>>
<<<FILE path="docs/api/paths/projects.yaml">>>
```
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
            schema: &project_detail_schema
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
            schema: *project_detail_schema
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
            schema: *project_detail_schema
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

/projects/{id}/complete:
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
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许完成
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

/projects/{id}/reopen:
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
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许重开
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

/projects/{id}/status-logs:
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
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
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
                      - from_status
                      - to_status
                      - reason
                      - actor_id
                      - actor_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      from_status:
                        type: string
                      to_status:
                        type: string
                      reason:
                        type: string
                      actor_id:
                        type: integer
                        format: int64
                      actor_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/pause:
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
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许暂停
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

/projects/{id}/resume:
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
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - project
                - shifted_task_ids
                - needs_manual_adjust
                - shift_workdays
              properties:
                project:
                  *project_detail_schema
                shifted_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
                needs_manual_adjust:
                  type: array
                  items:
                    type: integer
                    format: int64
                shift_workdays:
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
        description: 业务规则不允许恢复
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

/projects/{id}/cancel:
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
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, cancelled_task_ids]
              properties:
                project:
                  *project_detail_schema
                cancelled_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束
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

/projects/{id}/gantt:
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
    operationId: listProjectGantt
    tags:
      - projects
    summary: 项目甘特图数据
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, can_manage, tasks]
              properties:
                project:
                  type: object
                  required: [id, code, name, status]
                  properties:
                    id:
                      type: integer
                      format: int64
                    code:
                      type: string
                    name:
                      type: string
                    status:
                      type: string
                      enum: [active, paused, completed, cancelled]
                can_manage:
                  type: boolean
                tasks:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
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

/projects/{id}/tasks/{taskId}/predecessor:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
    - name: taskId
      in: path
      required: true
      description: 任务 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务的前置任务
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [predecessor_task_id]
            properties:
              predecessor_task_id:
                type: [integer, 'null']
                format: int64
                minimum: 1
              lag_days:
                type: integer
                minimum: 0
                maximum: 5
                default: 0
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - task_id
                - predecessor_task_id
                - predecessor_lag_days
              properties:
                task_id:
                  type: integer
                  format: int64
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
      '422':
        description: 业务规则不允许设置前置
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
```
<<<END>>>