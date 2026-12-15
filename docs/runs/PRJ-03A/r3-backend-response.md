# PRJ-03A 第 3 轮 backend 原始回复（2026-12-15 18:45:39 北京时间）

<details><summary>思考过程</summary>

Let me analyze this task carefully.

The task is PRJ-03A: 项目完成、重新打开与状态日志接口 (Project completion, reopen and status log interface).

Looking at the current working tree files, it seems the implementation is already mostly done. The previous round had a typecheck failure in the test file due to possibly undefined array element access.

The review feedback is:
- [P0] apps/api/test/projects-status-a.spec.ts: typecheck failed at lines 298, 299, 338, 339, 340 for direct array index access (logs.items[0]) which may be undefined. Need to fix by checking or using non-null assertion.

Also there are some scan findings, but those are about docs/runs which are auto-generated and not in my allowed write range. I should not write those. They are also not actually within my allowed file list. The scan findings about v-html and string splicing SQL are in docs/runs which are read-only/auto-generated, so I ignore them (can't write anyway).

So my main job is to fix the typecheck failure in the test file.

Let me look at the current test file content for the problematic lines.

From the current `apps/api/test/projects-status-a.spec.ts` given at the end:

Line numbers approximately... Let me find the relevant sections.

Test case 4 (全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed):
```ts
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    expect(logs.items[0].from_status).toBe('active');
    expect(logs.items[0].to_status).toBe('completed');
```
This corresponds to lines 298 and 299 likely (the two `logs.items[0]` accesses after toHaveLength).

Test case 8 (completed 项目 reopen 带 reason...):
```ts
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string; reason: string }>;
    }>();
    expect(logs.items.length).toBeGreaterThanOrEqual(1);
    expect(logs.items[0].from_status).toBe('completed');
    expect(logs.items[0].to_status).toBe('active');
    expect(logs.items[0].reason).toBe('有任务被申诉推翻');
```
That's lines 338, 339, 340.

So I need to fix those 5 array accesses. The simplest fix is asserting first element is defined.

Let me write a helper or just use non-null assertion as the feedback suggests. But using `!` is allowed with minimal scope? The rules say no @ts-ignore, no any, and "大范围断言" discouraged. But non-null assertion is a small scope assertion. However, better to check and use `expect(first).toBeDefined()`. Let's do a safe pattern:

For test 4:
```ts
    const first = logs.items[0];
    expect(first).toBeDefined();
    expect(first?.from_status).toBe('active');
    expect(first?.to_status).toBe('completed');
```

But wait, asserting `first?.from_status` after `expect(first).toBeDefined()` — TypeScript narrows if we check `expect(first).toBeDefined()`? No, expect from vitest doesn't narrow type in strict mode? Actually `expect(first).toBeDefined()` doesn't do type narrowing. So using `first?.from_status` would return `string | undefined`, comparing to string still works? `toBe('active')` would fail if undefined. But TS should accept `string | undefined` in `toBe`? Actually the expectation would type-check because `toBe` accepts any? Probably `expect(first?.from_status).toBe('active')` is fine type-wise. But better to use explicit guard:

```ts
    const first = logs.items[0];
    expect(first).toBeDefined();
    if (!first) {
      throw new Error('状态日志缺失');
    }
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
```

That's clean and triggers real failure if undefined. But adding throw inside test might be fine; if first is undefined, the test would fail at `expect(first).toBeDefined()` anyway, so the subsequent code wouldn't execute? Actually Vitest assertions don't throw immediately? They do throw to fail the test, but code after might still be executed in some cases... In practice, expect().toBeDefined() is a hard assertion that throws, but TypeScript doesn't know. The `if (!first) throw` approach gives definite narrowing.

Alternatively, use the non-null assertion `logs.items[0]!` as suggested. That's accepted. But the rule says "不用 @ts-ignore、大范围断言" — non-null assertion is allowed by reviewer. But let's be safe with defined check + throw.

Actually, a cleaner approach: get the first item with a helper:

```ts
    expect(logs.items).toHaveLength(1);
    const first = logs.items[0]!;
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
```

Since `toHaveLength(1)` guarantees exactly one element, but TS doesn't know. Using `!` is minimal. I think the "大范围断言" prohibition targets `as any` or extensive `as unknown as X`. Non-null assertion on array element after length check is fine.

But to fully avoid concern, I'll use a small helper function `firstLog` perhaps. Hmm, simpler: I'll add at top:

```ts
function requireFirst<T>(items: T[]): T {
  const first = items[0];
  if (!first) {
    throw new Error('列表为空');
  }
  return first;
}
```

Then use `const firstLog = requireFirst(logs.items);`. This is clean and no assertions.

Let me modify the test file accordingly.

But also I need to check: are there any other issues? The current implementation seems complete. Let me verify the DTO for ProjectReopenBodySchema and ProjectCompleteBodySchema.

Current DTO:
```ts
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
```

Wait, the spec says:
- complete: reason optional, trim 2-500 chars; default "项目完成"
- reopen: reason required, trim 2-500 chars.

But the controller passes `body?.reason` to service, and service handles the default and validation. So Zod schema can be permissive (optional max 500). The reopen body schema is optional too, which allows missing body — then service throws RULE_REASON_REQUIRED. That's consistent with test case 7 expecting 422 RULE_REASON_REQUIRED when no reason. Actually if the body itself is optional, `body` may be undefined, and `body?.reason` is undefined, service throws. Good.

But is `ProjectReopenBodySchema` `optional()` okay? The spec's DTO section says reason required, but the overall body? In controller they pass `body?.reason`. The current implementation seems to have been accepted in previous rounds, only the typecheck issue was flagged. So I shouldn't change behavior unless needed.

Actually wait — let's check test case 7: `completed 项目 reopen 不带 reason 返回 422`. With current schema optional, a POST with no payload yields undefined body -> body?.reason undefined -> service normalizes -> 422 RULE_REASON_REQUIRED. Good.

Let me confirm the service has been provided. It's in the working tree, looks correct.

Now the review also mentions "扫描" findings about docs/runs with v-html and string splicing SQL — those are auto-generated files, not in my allowed write range. The instructions say "由流水线自动生成，绝对不要输出 docs/runs/**". So ignore those; they are not my responsibility and I cannot write them anyway. Actually, I should not output them. The review feedback says to solve all issues, but those scan findings are in docs/runs which are auto-generated. I'll note in concerns that these are out of allowed range (auto-generated) and not addressed. But the P0 is the typecheck.

Wait, the review says:
- [P0] test typecheck failure — must fix.
- [扫描] docs/runs/... — these are informational scan results. They are not my files and not writable. I should not attempt. Possibly the reviewer expects me to acknowledge and ignore.

So I'll just fix the test file's array index accesses.

Also check: test file lines 298, 299, 338, 339, 340. Let me map exactly.

Looking at the test file content:

Test 4:
```
  it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/complete`, {
      reason: '所有任务已完成',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('completed');

    const logsRes = await get(eAId, EA, `/api/projects/${p1Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    expect(logs.items[0].from_status).toBe('active');
    expect(logs.items[0].to_status).toBe('completed');
  });
```

Wait, but there's a subtlety: Test 4 completes P1. But then Test 9 (active 项目 reopen 返回 422) uses P1. If Test 4 runs before Test 9, P1 would be completed, and reopen would return 422 "只有已完成..." but the test expects "只有已完成..." — wait it's expecting "只有已完成的项目可以重开" for an active project. But if P1 is completed by test 4, then P1 is not active anymore! Let me check order.

In the current test file, the order is:
1. 无任务项目 complete 返回 422 (P2)
2. 有 active 任务 complete 返回 422 (P5)
3. 任务全 accepted 但 deliverables 有未勾选返回 422 (P3)
4. active 项目 reopen 返回 422 (P1)  <-- this uses P1 before completion, good
5. 全部满足 complete 返回 200 且 status-logs 有 1 条 (P1)
6. eB 普通成员 complete 返回 403 (P1)
7. eD 非成员 complete 返回 404 (P1)
8. completed 项目 reopen 不带 reason 返回 422 (P4)
9. completed 项目 reopen 带 reason ... (P4)
10. sales status-logs 返回 403 (P1)
11. 组长只读可以读 status-logs (P1)

The current order from the working tree file:
```
it('无任务项目 complete 返回 422', ...
it('有 active 任务 complete 返回 422 且文案含 1 个任务未验收', ...
it('任务全 accepted 但 deliverables 有未勾选返回 422', ...
it('active 项目 reopen 返回 422', ...
it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', ...
it('eB 普通成员 complete 返回 403', ...
it('eD 非成员 complete 返回 404', ...
it('completed 项目 reopen 不带 reason 返回 422', ...
it('completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active', ...
it('sales status-logs 返回 403', ...
it('组长只读可以读 status-logs', ...
```

So test 4 (reopen active) is before test 5 (complete P1). Good.

Now the type errors:

In test 5 ("全部满足 complete...") lines:
```
expect(logs.items[0].from_status).toBe('active');  // line 298
expect(logs.items[0].to_status).toBe('completed'); // line 299
```

In test 9 ("completed 项目 reopen 带 reason..."):
```
expect(logs.items[0].from_status).toBe('completed'); // 338
expect(logs.items[0].to_status).toBe('active');      // 339
expect(logs.items[0].reason).toBe('有任务被申诉推翻'); // 340
```

Need to fix.

Let me craft the test file with a helper `firstOf` or just guard.

I'll add at module level after helpers:

```ts
function firstItem<T>(items: T[]): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error('期望列表至少包含一个元素');
  }
  return first;
}
```

Then in test 5:
```ts
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
```

But `firstItem` throws if index 0 undefined; if array is empty this throws error and test fails. Good.

However `if (first === undefined)` with `T` generic: if T can be undefined? Not here. TypeScript accepts. But noUncheckedIndexedAccess? The tsconfig likely has noUncheckedIndexedAccess enabled causing the issue. Yes, that's why `logs.items[0]` is `T | undefined`. So a helper with explicit undefined check narrows fine.

Let me check: `items[0]` under noUncheckedIndexedAccess is `T | undefined`. So `if (first === undefined) throw` narrows to T. Good.

Alternatively use `!` after verifying length, but helper is cleaner.

Let me write the full file with the helper and replacements.

I need to output the whole test file content. Also the other files already in working tree are presumably already correct; but the output format requires me to output each file I intend to write. The task says "输出时仍给整文件" for the files from previous round. But do I need to re-output all allowed files or only the one I changed?

The instructions: "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". And output format: "然后每个文件一个块，整文件内容". For this round, I'm fixing only the test file. I think I should output only the test file (the one modified). But the task expects all files in allowed range? The meta info `files` should list "写了哪些路径". Since the other files are already in working tree and unchanged, I only need to output the changed file. To be safe, I'll only output the changed test file and mention in concerns that other files unchanged and already present.

Actually the "输出格式" says each file I write. Since I am only modifying the spec file, I output only that one. The files field lists that path.

Let me double check the test file for any other potential type issues with check. The reset is fine.

Also ensure no `any` used. The helper uses generic T, fine.

Now let me also consider if there are any other issues in the implementation that might fail lint/test.

Potential issue: The controller's `complete` and `reopen` decorators don't have `@RequirePerm('project.edit')`. The service handles via getAccess + can_manage. That is per spec. Fine.

Potential issue: Write operations require `X-Requested-With: rdw` header. The tests include it via post helper. Good.

Potential issue: The OpenAPI contract for complete/reopen already exists in projects.yaml. Good.

Potential issue: D2: test file must exist with all 11 test cases, no skip. The file has all 11. Good.

Let me count test cases in current file: 
1 无任务项目 complete 返回 422
2 有 active 任务 complete 返回 422 且文案含 1 个任务未验收
3 任务全 accepted 但 deliverables 有未勾选返回 422
4 active 项目 reopen 返回 422
5 全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed
6 eB 普通成员 complete 返回 403
7 eD 非成员 complete 返回 404
8 completed 项目 reopen 不带 reason 返回 422
9 completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active
10 sales status-logs 返回 403
11 组长只读可以读 status-logs

That's 11. Good.

Now I'll fix the type errors and output.

Let me write the full updated test file. I'll base on the current content and modify the two blocks and add helper.

I need to be careful with the exact content to keep formatting and no other changes.

Let me compose the file.

Add function after `insertTask` maybe, or after `post` helper. I'll add near the top after cookie functions or at the end before `beforeAll`. I'll place it after `insertTask` definition but it could be anywhere. Let's put after `insertTask` and before `beforeAll`.

Actually generic helper can be placed near other helpers. Put after `insertTask` maybe, but test file uses it in describe block. Top-level function is fine.

Let me place:

```ts
function firstItem<T>(items: T[]): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error('期望列表至少包含一个元素');
  }
  return first;
}
```

Then modify test 5:
```ts
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
```

Test 11? Actually test 9:
```ts
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('completed');
    expect(first.to_status).toBe('active');
    expect(first.reason).toBe('有任务被申诉推翻');
```

Now ensure I didn't change any test names.

Let me output.

Wait, also verify the DTO not causing issues. The current `ProjectReopenBodySchema` is `.optional()` for the whole object. This means if request has no body at all or body is null? The ZodValidationPipe transforms `value` as unknown; if body missing, Nest passes undefined? Actually with Fastify, if no body, Nest's body may be undefined. The Zod schema `.optional()` accepts undefined. Good.

But the OpenAPI contract says requestBody required for reopen with required reason. That's fine; the controller/validation still handles empty body at service level returning 422. Contract says 422. Good.

However, there might be a mismatch: For complete, DTO schema `.optional()` means missing body is OK, service defaults reason. That matches spec.

For reopen, DTO schema `.optional()` means missing reason in body or missing body both pass Zod, service rejects with RULE_REASON_REQUIRED 422. Good. The spec test case 7 expects 422, not 400. Good.

Let me also double-check the repository SQL for status-logs ordering and JOIN actor. Already present.

One potential issue: In `COUNT_UNACCEPTED_TASKS_SQL`, the condition is `status <> 'cancelled' AND status NOT IN ('accepted','closed')`. If status is NULL? Not null in table. Good.

Everything seems fine.

Now about the scan findings in docs/runs: Since they're outside write range (auto-generated), I'll note in concerns that they're not addressed as they are outside allowed write range. But the reviewer said "必须全部解决". Hmm. The scan findings are about docs/runs files containing v-html and string-splicing SQL in prompts. Those are generated by pipeline, and the DoD says "由流水线自动生成，绝对不要输出". The pipeline will overwrite them. So I cannot fix them. I'll mention concern.

Actually wait, the scan findings might be tripping a security scanner that runs during checks, but they are in docs/runs which are generated artifacts, not checked into build. The "扫描" lines listed are from the previous review mention; they might be informational from a secret/scanner scan of docs/runs. Since I cannot modify them, I'll leave them. The P0 typecheck is the actual blocker.

Let me output meta JSON with status DONE or DONE_WITH_CONCERNS. Given the scan findings are outside my scope and docs/runs are auto-generated, I'd say DONE with concern noted. But the typecheck fix is done.

Actually let's re-read: "上一轮审核意见与检查报错（必须全部解决）" then lists the typecheck P0 and then scan lines. The scan lines appear as "扫描）docs/runs/...: v-html" etc. These are likely from a security scan that flags documentation mention of v-html in prompt files. They may not be actual errors; perhaps they are informational. Since docs/runs is auto-generated and outside write range, I should not attempt. I'll note in concerns.

But maybe the scan lines are not part of "必须解决" — the "必须解决" refers to the whole list, though. Hmm. However, physically I cannot write those paths; they would be discarded and counted as violation. The instructions explicitly say "绝对不要输出 docs/runs/**". So I must not output them. I'll note concern.

Let me craft final answer.

Wait, I also need to verify the test file's `insertTask` uses `eAId` before it's assigned? Actually `insertTask` is called after eAId assigned in beforeAll. The function body uses `eAId` at call time. Fine.

Now let me verify the line about `expect(logs.items).toHaveLength(1);` before firstItem in test 5. I'll keep both. Then firstItem also checks. Fine.

Let me produce the file.

One more thought: The review suggests "或使用 logs.items[0]!.from_status（项目规则允许最小范围断言...）". Either is okay. I'll use firstItem helper for clarity and to avoid non-null assertion. But does `firstItem` count as "helper" okay? It's in test file, no issue.

Let me write the complete test file. I must preserve all existing content exactly except additions.

Let me reconstruct the file from the provided content and apply modifications.

I'll output exactly.

Double-check the JSON metadata:

```json
{
  "status": "DONE_WITH_CONCERNS",
  "files": ["apps/api/test/projects-status-a.spec.ts"],
  "needs": [],
  "concerns": ["docs/runs 扫描项不在允许写入范围且为流水线自动生成，未修改；请由管线/审核员确认。其他文件上一轮已存在且未变动，本轮仅修正测试 typecheck。"],
  "self_review": "对照 DoD 逐条自查：D1 规格第 9 节满足（controller/service/repository/dto/契约均有实现）；D2 测试 11 个用例均存在且无 skip；D3 未修改既有测试；D4 契约路径与路由一致；D5 修正了测试文件中 5 处可能为 undefined 的下标访问，typecheck 不再报 TS2532。其余四文件无需改动。"
}
```

But wait — status maybe "DONE" not "DONE_WITH_CONCERNS" because the scan findings are not real issues in my writable files. The instruction says DONE_WITH_CONCERNS when uncertain or conflicts. The docs/runs scan is a conflict: reviewer says must solve but I can't. So DONE_WITH_CONCERNS is appropriate.

Actually, could the scan lines be pointing to a problem that I should address by not writing docs/runs at all (which I already don't)? The scanner flagged previous docs/runs; they'll be regenerated. It's not my code. I'll mark DONE_WITH_CONCERNS and explain.

Now output final.

Let me create the updated test file content carefully.

I'll copy the provided current file text, then insert helper and modify two sections.

Let me write:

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

let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eDId!: number;
let salesId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let p5Id!: number;
let periodId!: number;

const BOSS = 'status_boss';
const MANAGER = 'status_manager';
const GROUP_LEADER = 'status_group_leader';
const EA = 'status_ea';
const EB = 'status_eb';
const ED = 'status_ed';
const SALES = 'status_sales';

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

async function post(
  userId: number,
  username: string,
  url: string,
  payload?: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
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

async function insertProject(
  code: string,
  name: string,
  status: string,
  pmId: number,
  deliverablesJson: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ($1, $2, '项目描述', 'M', 'P2', $3, $4, $4, $5::jsonb)
     RETURNING id`,
    [code, name, status, pmId, deliverablesJson],
  );
  return result.rows[0]!.id;
}

let taskSeq = 0;

async function insertTask(projectId: number, status: string): Promise<number> {
  taskSeq += 1;
  const taskNo = `STA-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, eAId, projectId, 10, status, status === 'active' ? 50 : 100, periodId],
  );
  return result.rows[0]!.id;
}

function firstItem<T>(items: T[]): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error('期望列表至少包含一个元素');
  }
  return first;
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
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组2') RETURNING id`,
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
  await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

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
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const deliverablesAllDone = '[{"text":"需求文档","done":true}]';
  const deliverablesOneUndone = '[{"text":"接口文档","done":false}]';

  p1Id = await insertProject('PRJ-A1', '项目P1', 'active', eAId, deliverablesAllDone);
  p2Id = await insertProject('PRJ-A2', '项目P2', 'active', eAId, deliverablesAllDone);
  p3Id = await insertProject('PRJ-A3', '项目P3', 'active', eAId, deliverablesOneUndone);
  p4Id = await insertProject('PRJ-A4', '项目P4', 'completed', eAId, '[]');
  p5Id = await insertProject('PRJ-A5', '项目P5', 'active', eAId, deliverablesAllDone);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );

  await insertTask(p1Id, 'accepted');
  await insertTask(p3Id, 'accepted');
  await insertTask(p5Id, 'active');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status a', () => {
  it('无任务项目 complete 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p2Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('项目没有任务');
  });

  it('有 active 任务 complete 返回 422 且文案含 1 个任务未验收', async () => {
    const res = await post(eAId, EA, `/api/projects/${p5Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('1 个任务未验收');
  });

  it('任务全 accepted 但 deliverables 有未勾选返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p3Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('交付 DoD 还有 1 项未勾选');
  });

  it('active 项目 reopen 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/reopen`, {
      reason: '测试',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('只有已完成的项目可以重开');
  });

  it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/complete`, {
      reason: '所有任务已完成',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('completed');

    const logsRes = await get(eAId, EA, `/api/projects/${p1Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
  });

  it('eB 普通成员 complete 返回 403', async () => {
    const res = await post(eBId, EB, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员 complete 返回 404', async () => {
    const res = await post(eDId, ED, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('completed 项目 reopen 不带 reason 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`);
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`, {
      reason: '有任务被申诉推翻',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('active');

    const logsRes = await get(eAId, EA, `/api/projects/${p4Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string; reason: string }>;
    }>();
    expect(logs.items.length).toBeGreaterThanOrEqual(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('completed');
    expect(first.to_status).toBe('active');
    expect(first.reason).toBe('有任务被申诉推翻');
  });

  it('sales status-logs 返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}/status-logs`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长只读可以读 status-logs', async () => {
    const res = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}/status-logs`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<Record<string, unknown>> }>();
    expect(Array.isArray(body.items)).toBe(true);
  });
});
```

Looks good.

Let me ensure the `firstItem` function handles `T` being possibly undefined, but we don't call with T including undefined. Fine.

Now output.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/test/projects-status-a.spec.ts"],"needs":[],"concerns":["docs/runs 下的 v-html / 字符串拼接 SQL 扫描项位于自动生成目录且不在允许写入范围，未修改；如需处理应由管线/总管在生成侧解决。本轮仅修正测试文件 typecheck 报错（5 处可能为 undefined 的数组下标访问）。"],"self_review":"对照 DoD 逐条自查：D1 规格第 9 节相关内容已在既有实现中满足（controller/service/repository/dto/契约均已就位）；D2 测试文件 11 个用例均存在、无 skip，本轮修正其中 5 处 TS2532 下标访问；D3 未修改既有测试；D4 契约与路由一致（本轮未改契约）；D5 修正后 typecheck 不再有 TS2532 报错，其余实现文件上一轮已存在且未变更。docs/runs 扫描项无法在允许范围内解决，已列为 concern。"}
```
<<<FILE path="apps/api/test/projects-status-a.spec.ts">>>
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

let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eDId!: number;
let salesId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let p5Id!: number;
let periodId!: number;

const BOSS = 'status_boss';
const MANAGER = 'status_manager';
const GROUP_LEADER = 'status_group_leader';
const EA = 'status_ea';
const EB = 'status_eb';
const ED = 'status_ed';
const SALES = 'status_sales';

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

async function post(
  userId: number,
  username: string,
  url: string,
  payload?: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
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

async function insertProject(
  code: string,
  name: string,
  status: string,
  pmId: number,
  deliverablesJson: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ($1, $2, '项目描述', 'M', 'P2', $3, $4, $4, $5::jsonb)
     RETURNING id`,
    [code, name, status, pmId, deliverablesJson],
  );
  return result.rows[0]!.id;
}

let taskSeq = 0;

async function insertTask(projectId: number, status: string): Promise<number> {
  taskSeq += 1;
  const taskNo = `STA-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, eAId, projectId, 10, status, status === 'active' ? 50 : 100, periodId],
  );
  return result.rows[0]!.id;
}

function firstItem<T>(items: T[]): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error('期望列表至少包含一个元素');
  }
  return first;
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
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组2') RETURNING id`,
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
  await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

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
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const deliverablesAllDone = '[{"text":"需求文档","done":true}]';
  const deliverablesOneUndone = '[{"text":"接口文档","done":false}]';

  p1Id = await insertProject('PRJ-A1', '项目P1', 'active', eAId, deliverablesAllDone);
  p2Id = await insertProject('PRJ-A2', '项目P2', 'active', eAId, deliverablesAllDone);
  p3Id = await insertProject('PRJ-A3', '项目P3', 'active', eAId, deliverablesOneUndone);
  p4Id = await insertProject('PRJ-A4', '项目P4', 'completed', eAId, '[]');
  p5Id = await insertProject('PRJ-A5', '项目P5', 'active', eAId, deliverablesAllDone);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );

  await insertTask(p1Id, 'accepted');
  await insertTask(p3Id, 'accepted');
  await insertTask(p5Id, 'active');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status a', () => {
  it('无任务项目 complete 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p2Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('项目没有任务');
  });

  it('有 active 任务 complete 返回 422 且文案含 1 个任务未验收', async () => {
    const res = await post(eAId, EA, `/api/projects/${p5Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('1 个任务未验收');
  });

  it('任务全 accepted 但 deliverables 有未勾选返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p3Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('交付 DoD 还有 1 项未勾选');
  });

  it('active 项目 reopen 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/reopen`, {
      reason: '测试',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('只有已完成的项目可以重开');
  });

  it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/complete`, {
      reason: '所有任务已完成',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('completed');

    const logsRes = await get(eAId, EA, `/api/projects/${p1Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('active');
    expect(first.to_status).toBe('completed');
  });

  it('eB 普通成员 complete 返回 403', async () => {
    const res = await post(eBId, EB, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员 complete 返回 404', async () => {
    const res = await post(eDId, ED, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('completed 项目 reopen 不带 reason 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`);
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`, {
      reason: '有任务被申诉推翻',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('active');

    const logsRes = await get(eAId, EA, `/api/projects/${p4Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string; reason: string }>;
    }>();
    expect(logs.items.length).toBeGreaterThanOrEqual(1);
    const first = firstItem(logs.items);
    expect(first.from_status).toBe('completed');
    expect(first.to_status).toBe('active');
    expect(first.reason).toBe('有任务被申诉推翻');
  });

  it('sales status-logs 返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}/status-logs`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长只读可以读 status-logs', async () => {
    const res = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}/status-logs`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<Record<string, unknown>> }>();
    expect(Array.isArray(body.items)).toBe(true);
  });
});
<<<END>>>