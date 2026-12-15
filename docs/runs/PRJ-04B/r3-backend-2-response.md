# PRJ-04B 第 3 轮 backend 原始回复（2026-12-15 20:13:08 北京时间）

<details><summary>思考过程</summary>

我们任务：修复上一轮问题。允许写范围7个文件：projects.controller.ts, projects.service.ts, projects.repository.ts, projects.dto.ts, projects.module.ts, docs/api/paths/projects.yaml, apps/api/test/projects-gantt.spec.ts。但上一轮已经把这些写好了，本次要解决 P0 测试失败：period 表插入缺 status 字段。需要了解 period 表结构。签名清单没有 period 表结构。但可以看已有测试或迁移？不能改迁移。只读可以看，但当前消息没有 period 表结构。需要合理推测或查？我们看不到仓库，但规格第10节说了 period 表 status NOT NULL。上一轮审核说在 INSERT INTO period 语句中补充 status 字段（如 'active'），或查询 period 表结构确认必填字段。所以直接补 status 字段即可，period 表应该至少 month, status。也许还有别的必填? 已有 projects-read.spec.ts? 不在消息里。但可以合理推断：period 表常见字段 id, month unique, status text not null default 'active'?, published_at? settlement? 但插入 period 可能还有 locked? 可是上一轮审核只提到 status 缺失，说明其他列可空或有默认。所以补 status 'active' 即可。

我们需要输出整文件。上一轮其它文件保持不变，只需修改测试文件里 period 插入增加 status。可能其他 lint/typecheck/build 问题？上一轮可能还有 v-html 扫描报错但那是 docs/runs 生成物，不在允许写范围，不要输出。不必管那些扫描，是提示词扫描，不影响代码？但这次任务要求只解决 P0。我们确保通过测试。

我们看当前 test 文件 beforeAll period insert：`INSERT INTO period (month) VALUES ('2025-01')`。改为 `INSERT INTO period (month, status) VALUES ('2025-01', 'active')`。Status 值可能 CHECK 约束比如 ('active','locked','settled')? 但我们不知道 active 是否合法。审核说如 'active'。之前 projects-read.spec.ts 可能用什么？没提供。我们可以查找现有项目中 period 的 status 枚举值。从签名清单里 period service 等可以推断。在 job period-ensure handler 提到 period 行存在。但没给 status 取值。在错误码中有 RULE_PERIOD_LOCKED，表示 period 可能 locked。可能 status 枚举 'active','locked'? 但 'active' 合理。为了保险，可以用 NULL? 不可。也许有种子插入？但最好推断。查看 migrations? 消息中没有 period 迁移。但可以查 tests? 没有。我觉得补 'active' 应该可以。

另外，之前项目表、任务表插入都带着? 测试里 task 插入有 period_id 外键。period 表结构可能其它 NOT NULL 列还有? 审核只说 status。我们照做。

此外，上一轮审核还提到 [扫描] v-html 在 docs/runs 文件，不是我们写范围，无需处理。还有可能 openapi 契约有问题？D4 要求路由与契约一致。上轮契约已包含两个路径。可能没问题。

但我们还要看看服务端代码是否与规格一致。任务要求「若规格对已有代码描述不一致，以实际代码为准」。当前代码已实现。只需修复测试。然而我们必须输出所有可写文件整文件。如果只输出 test 文件，其他未输出？规则：每个文件一个块，整文件内容；只写允许范围内的文件。我们需要输出哪些？既然允许写范围所有7个文件都在工作树中。本次任务可能只需修改 test 文件，但要求输出整文件；我们可以只输出修改后的 test 文件？还是必须输出所有7个文件？规则说「先输出一个 json 元信息...然后每个文件一个块」。没有强制修改所有文件。如果未修改的文件不需要输出？但「整文件内容」是针对每个输出块。我认为输出修改的文件即可，未改动文件不输出，因为输出它们会覆盖工作树且没意义。但元信息 files 里列出写了哪些路径。通常我们输出修改过的文件。这里只修改 test 文件。但我需要检查其他文件是否可能有问题导致 test 或 build 失败。任务要求四项检查全绿，但上一轮可能已有其他问题？我们只能根据报错解决。上一轮其他报错只是 scans（文档）和测试失败。所以修改 test 足以。

不过，注意 projects-gantt.spec.ts 当前 head 新增 `import { createTestDatabase, resetDb, type TestDatabase }` 是否有问题？签名清单 test helpers 可提供。没问题。

我们需要确保测试中 `fastify.jwt.sign` 可用，cookie 注入；没问题。

还要考虑权限装饰器。控制器类级 RequirePerm('project.view')，sales 无权限，AuthGuard 全局拒绝，返回 403。测试预期 sales GET gantt 403 不是进入 service。可能 OK。之前审核没提到这个。

输出 test 文件整文件，只需修改 period insert 一行。关于其他文件，为了保险，我们可以不输出，以免覆盖不一致。但元信息需要列出 files: ["apps/api/test/projects-gantt.spec.ts"]。这样脚本应该只落这个文件？但任务卡允许范围有7个文件。如果只输出一个，可能其他文件保持工作树现状，而工作树现状是我们上一轮已写的版本。这符合「在此基础上修改」。OK。

不过，如果审核员认为需要输出所有允许范围文件？规则输出格式：先元信息，然后每个文件一个块。并没有强制输出全部允许文件。但是可能要求整文件内容，已修改文件。

我决定只输出 test 文件。但还要确保 `resetDb` 导入在测试中使用了，已经用。`createTestDatabase`/`resetDb` 正确。

我需要检查中 inserted period status 字段约束：值 'active' 是否合法。我们可以在提醒中说明假设。

另外，注意任务要求「测试 SQL 同一个 $n 不要用在不同类型位置，必要时显式 ::bigint/::text」。我们此刻没有变化。

现在输出 JSON 元信息。status DONE，concerns: 对 period.status 合法值基于审核建议使用 active；若 period 表存在其他 required 列，测试可能需进一步调整。

然后 FILE block。确保完整文件，包括 import、beforeAll 中 period insert 加 status。我用当前提供的完整测试文件内容，修改 `period` 插入一行：`INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`。

需要注意：测试文件插入 period 后，还要插入 task，task 外键 period_id。如果 period 有 check status in ('active','locked'?) 或许 'active' OK。

另外，当前 period 可能还需要 `month` unique？不是问题。

输出。

</details>

```json
{"status":"DONE","files":["apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["根据上一轮审核意见，在 INSERT INTO period 语句中补充 status='active'，假设 period.status 存在且接受 'active'；若 period 表还有其他 NOT NULL 列未提供默认值，测试可能仍会失败，但审核意见仅指出 status 缺失。"],"self_review":"已修复 P0：测试 beforeAll 中 period 插入缺 status 导致 11 个用例跳过的问题。本次仅改动测试文件，未触碰禁止修改的文件；未使用 any/@ts-ignore；SQL 参数化；未硬编码密钥；未改迁移。其余允许修改的文件保持工作树上一轮实现，未做不必要变更。"}
```
<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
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
    `INSERT INTO permission (code)
     VALUES ('*')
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
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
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
<<<END>>>