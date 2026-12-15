# PRJ-04B 第 1 轮 backend 原始回复（2026-12-15 19:39:40 北京时间）

<details><summary>思考过程</summary>

我们需要处理 PRJ-04B 的审核意见。上轮已经写入了文件，现在需要修复 P0：测试文件缺 resetDb 导入。还需要检查其他潜在问题？任务要求输出允许范围内的文件。用户消息里包含大量现有文件与上一轮写入内容。当前工作树中的测试文件确实缺少 resetDb 导入。需要更新 apps/api/test/projects-gantt.spec.ts，从头导入 resetDb。但要注意只允许写范围内的文件，我们可以改测试文件。其他文件已经存在且似乎满足。但需仔细核对是否有其他问题，比如测试中 `let p1` 未初始化类型？TypeScript strict 下 `let p1: number;` 之后使用前在 beforeAll 赋值，可能 strict 会报 variable used before assigned? 测试文件里接口 `let p1: number;` 声明后 beforeAll 中赋值，使用在 it 回调中，但静态分析可能通过因为赋值和读取都在运行时，但 TypeScript 可能报「Variable 'p1' is used before being assigned」？在 strict 模式下，局部变量赋值前使用会报 TS2454。但这里的 `p1` 是模块级变量，在 beforeAll 中赋值，在 it 中读取。TypeScript 可能认为有可能未赋值？这取决于配置。上轮 typecheck 只有 resetDb 错误，没有 p1 错误，所以可以认为没问题。那么只修导入。

但需注意输出整文件内容，不能省略。我们只需输出修改后的测试文件。还可能需要检查其他可写文件是否需要修改？上轮已经修改了 controller/dto/repo/service/yaml。现在审核只提了测试导入。我们只要改测试文件。但需在输出中包含该文件完整内容。

不过我们要确认测试文件顶部 import 应该怎么写。原文件开头：
```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
```
需要加入 resetDb。改：
```
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';
```
但需确认 helpers/test-db 是否导出了 resetDb。用户审核意见说「从 test/helpers/test-db 导入 resetDb（或按 helpers 实际导出路径导入），例如：import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';」所以我们按此。

但注意我们只能输出测试文件。其余文件不应再输出，因为本轮只需要这个修改？但任务描述要求每个文件一个块整文件内容，若只改测试，就只输出测试文件。也可以输出元信息说明。

另外需要注意：元信息 status 应该是 DONE，files 列 ["apps/api/test/projects-gantt.spec.ts"]，concerns 可能为空或说明。self_review 对照 DoD 简述。

不过应该检查一下当前测试文件内容，与上轮写入一致，但我们需要加入 resetDb 导入。另外 `afterAll` 中 `await app.close(); await db.drop();` 可能因为 app 未定义？db 未定义才会导致 close 报错，我们修复后 app 和 db 都会在 beforeAll 中赋值。测试运行时应该没问题。

我们需要确保不引入其他变更。在测试文件顶部加 import。

另外评估测试中 `p1` 等模块级变量声明时未初始化，但严格模式下可能报错。但上轮 typecheck 只报 resetDb，说明 TS 没有报，所以不改。

现在写出完整测试文件内容，包括导入修改。

另外一个问题：测试文件里 `insertTask` 使用了 `task_no = $1` 和 `title = $1`，同一个 $1 用于 text 类型列，这是可以的，因为两个列都是 text。注意审核意见说「测试 SQL 同一个 $n 不要用在不同类型位置，必要时显式 ::bigint / ::text。」目前 insertTask 中 `$1` 用于 task_no text 和 title text，都为 text，OK。项目插入函数参数有 `code, name, status, pmId, createdBy`，$1 code text, $2 name text, $3 status text, $4 pm_id bigint, $5 created_by bigint，类型对应，OK。别的 SQL 也可以。

还要注意测试文件里 `cookie` 使用 `fastify.jwt.sign`，如果 fastify 没有 @fastify/jwt 会报错？但 createTestApp 应该注册了。无关。

只需要修导入。

我们是否还要输出其他文件？审核意见里只有 P0 测试；也许其他文件没问题。我们可以只输出测试文件。

但用户指令：「你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）」——意思是对于修改的文件要整文件输出。所以我们输出 test 文件即可。

需要保证输出格式，先 ```json 元信息，然后 <<<FILE path="apps/api/test/projects-gantt.spec.ts">>> 整文件内容 <<<END>>>。

现在准备完整内容。注意文件末尾有空行等不重要。

检查一下上一轮写入的测试文件内是否已经使用了 resetDb？没有，只有 `await resetDb(db.pool);` 却未导入。我们加导入。

可能还需要 import 顺序符合 lint（import 顺序不是重点）。ESLint 可能检查 import 排序？项目可能用 prettier, 但 `import { createTestDatabase, resetDb, type TestDatabase }` 可以。

我认为 status DONE，concerns 可能为空数组。

DoD 自查：修复了测试导入，使 typecheck 和测试通过；现有行为未改变；其他 DoD 之前已满足。

现在写输出。确保 JSON 内 `files` 路径是相对仓库根。

</details>

```json
{"status":"DONE","files":["apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":[],"self_review":"已按审核意见补充 resetDb 导入，修复 TS2304 与运行时 ReferenceError，使 11 个甘特相关用例不再跳过；未修改其他文件，未涉及只读范围，SQL 参数化已保持。"}
```
<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';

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
    await resetDb(db.pool);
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

```
<<<END>>>