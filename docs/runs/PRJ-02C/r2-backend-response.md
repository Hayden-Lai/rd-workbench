# PRJ-02C 第 2 轮 backend 原始回复（2026-12-15 17:19:56 北京时间）

<details><summary>思考过程</summary>

We need to produce final output. Need fix spec file bossId unused and TS2532 optional chain body.items[0]. Let's examine current files.

Need modify only allowed files. Current controller, service, repository, dto, yaml seemingly already implemented. Need inspect for possible issues? Task says previous round written files in worktree. We must output all allowed files, but only files modified? We can output full files for relevant modified. Need include modified test only likely. However task requires output each file full content. We can output all allowed files? Output format says each file one block; only write allowed. We can output modified files among allowed. But D scores may compare. We should output all allowed files? They said "上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". We need solve P0 in test. Maybe also ensure no other issues.

Let's analyze current test file and likely type/lint issues.

Current test file declares bossId assigned, never used. Need either remove declaration and usage. BOSS inserted in beforeAll (bossId = await insertUser...) but not used in tests. Could remove bossId variable and maybe not insert boss? But maybe required? The role seed and user insert not needed? Specs 7 list roles includes boss, but tests don't use boss. Existing projects-read includes boss tests. For this spec no cases for boss. We can remove bossId variable and possibly remove inserting boss user. But spec says role/users same as 02A, includes boss. Could keep boss role/user but no variable. Lint 'bossId' assigned but never used. Remove variable declaration and assignment? Then return from insertUser not assigned. We can just call `await insertUser(BOSS, bossRole);` without assigning. Also perhaps boss role/permission required? Maybe system has at least one boss? But not relevant. Keep insertion no variable.

TS2532 at lines 425 and 438: body.items[0]. Need fix with defining first and checking. We need output test file with fixes.

Potential other issues: Test order: case 13 removes eC as member, then cases 15/16 tasks use eB and group leader. OK. Case 15 asks tasks as eB, body.items[0] maybe first task by start_date ASC id ASC. Inserted tasks:
- eB active start 2025-01-01
- eC accepted start 2025-01-02
- eA cancelled start 2025-01-03
So first item is eB active fixed_points 20, type number. OK. For group_leader fixed null. Use `const first = body.items[0]; expect(first).toBeDefined(); if (!first) throw...` But test code can use assert? Simpler:
```
const first = body.items[0];
expect(first).toBeDefined();
expect(typeof first?.fixed_points).toBe('number');
```
But accessing first.fixed_points after expect won't narrow. TypeScript does not narrow from expect. Use `if (!first) throw new Error('任务列表为空');` then access. Or use `const first = body.items[0]!;` non-null assertion acceptable? Rules say no大范围断言, but non-null assertion on test data maybe allowed? They said can use non-null assertion (need ensure test data). Better use guard:
```
const first = body.items[0];
if (!first) {
  throw new Error('任务列表不应为空');
}
expect(typeof first.fixed_points).toBe('number');
```
For group leader similar.

Also test file has maybe `bossId`, no others unused? Let's check variables: p2Id, p3Id, p4Id used. periodId used. groupLeaderId, eA etc used. otherPmId used. eE, eD etc used. bossId remove. `BOSS` constant used in insert call. Fine.

Potential issue: test p4 completed with pm eA. Case 19 add member to completed p4 as eA: access eA PM -> can_manage true, current status completed -> 422. OK. But project p4 has no tasks? fine.

Potential issue repository listProjectTasks query: `CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points`, parameter `$2` boolean used in CASE. row type generic ProjectTaskRow with fixed_points number|null. `row.fixed_points === null ? null : toNumber`. Also start_date type maybe Date due to type parsers? db type parsers register date -> string. formatDate handles string or Date. Fine.

Potential issue controller addMember return get project detail (specs修正 says case 6 returns project详情). Service addMember returns this.get(actor, projectId). OK.

Potential issue member-options: controller method no `@Req`, service listMemberOptions no actor. Spec fine. But controller class-level `@RequirePerm('project.view')` means guard. Fine.

Potential issue options service: repository PROJECT_OPTIONS_SQL uses `$2` as boolean inside AND. `params` userId, hasProjectEdit. Good.

Potential issue repository `insertMember` returns ProjectMemberDetailRow; service ignores. OK.

Potential issue `removeMember` no project status? Spec doesn't require completed/cancelled check for remove? It doesn't. Fine.

Potential issue `ProjectMemberPathParamsSchema` uses z.coerce.number() on path params. In controller @Param with this schema returns object? `new ZodValidationPipe(ProjectMemberPathParamsSchema)` expected maybe transform object. But in Nest, @Param full object? Does @Param with pipe apply per param? For `@Param(new ZodValidationPipe(ProjectMemberPathParamsSchema)) params: ProjectMemberPathParams` no key, so gets all params. OK.

Potential issue static routes ordering: member-options/options before :id yes. But `@Get(':id/tasks')` after `@Get(':id')`? Nest routes order maybe conflict: `@Get(':id')` cannot match with extra segment tasks; no conflict. Fine.

Potential issue yaml: `fixed_points` type [number,'null'], plan_days type number, predecessor etc. OK.

Potential issue D4 routes consistency: There may be AI missing but ignore. Need maybe check controller routes all in yaml: yes. Add member: service returns project detail, yaml reflects that. Good.

Potential issue D2 test names/19 cases. Need output test file with 19 cases and no skip only todo. OK.

Need maybe inspect other allowed files for any hidden type/lint issues due current code? The previous failed only test. But maybe typecheck also had errors lines 425/438 only. Lint only bossId error. Other files already pass. So output only test file modified.

But instructions output each file full; if we only output test file and maybe others unchanged? They said "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". We can output only modified test file. But maybe script expects all allowed files present? It will write files we specify; other files remain from previous. Fine.

Need however maybe `projects.module.ts` included in allowed but current module not in previous "上一轮写入" list? It appears current module file exists at top. It was not in previous worktree list? Actually previous worktree files list includes controller, dto, repository, service, test, yaml but not module. But allowed includes module. It exists in reference. We don't need modify module. Fine.

Need verify no other P0 concerns. Let's think about `projects-members.spec.ts`: line 425 and 438 current body.items[0]. We need replace line numbers not matter.

Let's construct new test file with fixes.

We must output JSON meta first. status likely DONE. files list includes test file path. concerns maybe none, or mention boss user still inserted? We should include self_review. We should maybe not output unchanged files. But perhaps to be safe output only modified file. The format says "然后每个文件一个块，整文件内容". We can include just test file. If script expects all allowed files? It won't require. But if it deploys only specified files and then runs tests, existing files from previous commit already present. So okay.

Need ensure test file full content with changes.

Let's rewrite test file:

- remove `let bossId!: number;`
- In beforeAll, change `bossId = await insertUser(BOSS, bossRole);` to `await insertUser(BOSS, bossRole);`
- For cases 15/16:
```
const first = body.items[0];
if (!first) {
  throw new Error('任务列表不应为空');
}
expect(typeof first.fixed_points).toBe('number');
```
and group:
```
const first = body.items[0];
if (!first) {
  throw new Error('任务列表不应为空');
}
expect(first.fixed_points).toBeNull();
```
Maybe `res.json` type body.items array `ProjectTask` and first can be undefined. Guard works.

We should also ensure no unused `BOSS`? BOSS used. Good.

Potential concern: `insertUser(BOSS, bossRole);` return unused Promise? Await yes. No no-floating promise? In beforeAll async, okay.

Let's consider if we should keep bossId because spec says roles include boss. We keep user insertion, no variable. Good.

Now output. Need include JSON. Files list test only. Self review: D1-D5. But we only fix P0. We should say D1? Since previous implementation? Let's be accurate:
```
{"status":"DONE","files":["apps/api/test/projects-members.spec.ts"],"needs":[],"concerns":[],"self_review":"修复上一轮 P0：删除未使用 bossId 变量（保留 boss 用户插入），任务列表用例先判空再断言，消除 TS2532。其余规格实现未变。DoD D1-D5 依据现有实现与本次修复自查：5 路由在 controller，新增 DTO/service/repository 方法、审计与错误码均符合规格；19 个用例存在且无跳过；已有测试未改动。"}
```
Need include files maybe only modified. Good.

Let's ensure code no comments? Fine.

Output file block.

</details>

```json
{"status":"DONE","files":["apps/api/test/projects-members.spec.ts"],"needs":[],"concerns":[],"self_review":"修复上一轮 P0：删除未使用的 bossId 变量（保留 boss 用户插入以满足角色初始化），任务列表用例先判空再断言，消除 TS2532。其余规格实现未变。对照 DoD：5 个新路由、DTO、service/repository 方法与审计写入均存在；19 个用例存在且无跳过；未修改只读文件。"}
```
<<<FILE path="apps/api/test/projects-members.spec.ts">>>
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

  await insertUser(BOSS, bossRole);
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
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(typeof first.fixed_points).toBe('number');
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
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(first.fixed_points).toBeNull();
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
<<<END>>>