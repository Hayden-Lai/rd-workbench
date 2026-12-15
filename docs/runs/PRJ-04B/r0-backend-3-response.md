# PRJ-04B 第 0 轮 backend 原始回复（2026-12-15 20:24:37 北京时间）

<details><summary>思考过程</summary>

我需要实现 PRJ-04B：在 projects 模块追加两个接口 PUT /projects/:id/tasks/:taskId/predecessor 和 GET /projects/:id/gantt。允许写范围明确。需要读规格、现有文件。注意契约 yaml 不能 $ref 到 paths，只能 components。现有 yaml 用了锚点 *project_detail_schema，这属于 YAML anchor 不是 $ref，但任务提示说禁止 $ref 指向 '#/paths/...'。现有文件里已有 schema: *project_detail_schema 等，我应该保留现有内容，只追加。不过现有已用了锚点，应该没问题。新增路径契约需要内联 schema。

我需要构建完整文件内容。涉及文件：
- projects.controller.ts
- projects.service.ts
- projects.repository.ts
- projects.dto.ts
- projects.module.ts（可能不变，但允许写，保持原样）
- docs/api/paths/projects.yaml
- apps/api/test/projects-gantt.spec.ts（新建）

先分析现有代码。现有 service 已经注入了 AuditService、DbService、ProjectsRepository、PermissionService、Clock。module 已经 imports DbModule, AuditModule，并 providers 含 Clock。所以 projects.module.ts 无需改动。规格说若已导入 AuditModule 则不动。保持原样即可，但输出文件仍要写完整内容。

需要查看 projects.repository.ts 已有方法。需要在 repository 增加四个方法：
- findTaskForPredecessor
- findPredecessorChain（可能返回 boolean，或 depth）
- updateTaskPredecessor
- listGanttTasks

还需要查看 project-access.ts 和 hasPermission 等。已提供。

需要在 service 增加 setTaskPredecessor, getGantt。

DTO 增加 SetPredecessorBodySchema、PredecessorPathParamsSchema。

Controller 增加两个路由。需要 import Put? 当前 controller import 有 Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req。需要增加 Put。现有已有 @Patch。需要加 Put。

注意 Nest 路由：@Put(':id/tasks/:taskId/predecessor') 和 @Get(':id/gantt')。静态路由顺序？现有 ':id/...' 路由在 ':id' 之前？看 controller: Get(':id/status-logs') before Get(':id')，这是正确的。新增两个带子路径的 ":id/tasks/:taskId/predecessor" 和 ":id/gantt" 应该在 ':id' 之前声明。因为 Fastify 匹配？Nest 路由顺序按声明顺序。现有 member-options/options 静态路由在 ':id' 前。新增 ':id/gantt' 和 ':id/tasks/:taskId/predecessor' 也应在 ':id' 前。我们可以在 options 之后，status-logs 之前，或者放在所有 ':id' 子路径前面。考虑参数路由：':id/tasks/:taskId/predecessor' 较具体，但 ':id' 本身不会匹配额外段；Nest 路径匹配不是前缀，精确匹配路径。不过规则静态路由先于参数路由，这里都是参数路由没关系。但 ':id/status-logs' 与 ':id/gantt' 都是参数路由。只要确保不与 ':id' 冲突即可。放在 status-logs 前或后均不影响。为了安全放在 status-logs 前。

测试文件需要根据已有 helpers。查看 test-app 和 test-db。spec 需参考 support-handler-only... 但需要自己写完整。注意测试只读范围？test/projects-gantt.spec.ts 可写，helpers 只读。禁止修改已有 projects spec。我需要在测试中使用 createTestDatabase/resetDb/createTestApp。看 helpers 提供了 createTestApp 和 resetDb。test-db 中 createTestDatabase 返回 pool; resetDb(pool) 清理。可能需要 afterAll drop, app.close。

需要设计测试数据。规格提供了详细角色和前置数据。要阅读 test/helpers/test-db 和 test-app 签名。已给出。注意 createTestApp 在插入 init.completed 系统设置；可能还需要 resetDb 后确保 init.completed。resetDb 已经插入了 init.completed。但 createTestApp 也插入。没问题。

需要了解数据库表结构，特别是 role, permission, role_permission, app_user, user_role, org_unit, project, project_member, task, period 等。需要看已有测试项目 read/members 的内容才能写插入语句准确。但这些测试文件禁止修改，但可以读？消息里没有给出完整内容。签名清单和参考资料未提供 projects-read.spec.ts 内容。任务说测试 SQL 对照已有。我需要合理构建。

我可以尝试根据规格第 10 节说明编写。需要知道各表 NOT NULL 列：
- org_unit: type, name NOT NULL? 规格说 type not null。
- role: code, name, description, data_scope, is_default, is_immutable, is_active；从 support-handler seed 可以看到 role 插入列。
- permission: 只有 code 列（没有 name）？规格第10节说 permission 表没有 name 列，只插 code。可能还有 id generated。所以 INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING。
- role_permission(role_id, permission_id) 主键，可 ON CONFLICT DO NOTHING。
- app_user: username, display_name, password_hash, status, primary_role_id, token_version 等；support seed 已展示。
- user_role: user_id, role_id, is_primary。
- period: 需要列名。需要查阅迁移或已有测试。未给出。规格只说 status NOT NULL。我需要谨慎。可能 period 表：id, month, status, ...? 根据计划，period 至少有 month, status。我应该用更完整列。

可以看 data-model? 未提供。但可以尽量按规格说明写。从 acceptance/repository 等可能看到 period_month。tasks 需要 period_id。插入 period 需要哪些 NOT NULL？常见：month text unique not null, status text not null, etc. 任务卡说不要凭记忆，要查签名清单。但签名清单没有迁移文件。可能我应该返回 NEEDS_CONTEXT 如果缺少测试数据表结构？但任务明确要求完成。也许可合理假设最小列：INSERT INTO period (month, status) VALUES ('2025-01','active') RETURNING id。但若 period 有其他 optional 默认列，或 not null 没有默认则失败。需要更确定。

也许已有测试 projects-read.spec.ts 中有插入 period 的写法。但消息未提供。我可以检查签名清单中是否有更多内容被截断，但没给。

考虑测试 D2 要求通过。如果测试 SQL 不正确会失败。我需要写一个合理的测试，尽可能使用迁移中可推测的列。让我从任务表和周期模块源码中找线索。签名清单中没有周期模块的 repository 细节，只有 period.service，但没有实现。规格引用 period 表 status NOT NULL。可能需要 month 和 status 两个列。插入 `INSERT INTO period (month, status) VALUES ($1, 'active') RETURNING id`。可能还有 `published_at` 等可空。如果没有其他 NOT NULL 列没有默认，这可行。如果有其他 NOT NULL 比如 `year`? 不肯定。

我可以查看 `apps/api/migrations/` 中的 000? 也许 `period` 在某个迁移。签名清单没有。但项目根规则说看迁移前先。无法访问。

从其他测试文件内容可能有一些惯用插入。我不能读取被禁止的文件吗？任务说 test/projects-read.spec.ts 只读，但没给内容。也许可以在仓库中找到，但我看不到。只能凭消息中提供的。

我觉得还是需要导出测试文件尽量少依赖未提供列。我可以设计测试在 beforeAll 使用 SQL 插入，并通过逐项执行确保。如果某些列缺失会失败，这是潜在 concern。但任务要求返回 DONE 并写文件；审核会运行检查。我会尽量遵守已知信息。

可以写得更保守：period 表结构？从迁移演进：月计划 periodic。通常 period 表：
```
create table period (
 id bigint generated always as identity primary key,
 month text not null unique,
 status text not null check (...),
 published_at timestamptz,
 ...
)
```
只插入 month, status 即可，其他可空或默认。没问题。

task 插入需要很多 NOT NULL 列：
- task_no 唯一
- title
- owner_id
- project_id 可空（但我们指定）
- category
- work_type_code
- work_type_snapshot
- fixed_points
- priority
- status
- start_date, due_date, plan_days
- progress
- dod_snapshot
- is_cross_month
- is_sampled
- created_by
- period_id
- predecessor_task_id 可空, predecessor_lag_days 可空默认 0。
需要明确 `work_type_code` 外键？可能是 text not null, no FK? 根据 0005 task。`work_type_code text not null` 无 references？也许是 `references work_type`。但任务说 work_type_snapshot jsonb。work_type_code 可能没外键，因为 snapshot 避免。需要查。可能 work_type 表存在，但不用插入工作类型？任务测试可以插入任意 code？规格没有提及。如果有 FK 到 work_type，必须插入 work_type。但是否有默认种子？测试只跑迁移，没有种子。可能需要插入 work_type 行。这会让测试复杂。规格第 7 节插入任务没有提到 work_type 表。可能 work_type_code 无外键。根据数据模型，work_type_code 可能仅字符串，而 work_type_snapshot 用 jsonb 存储，不需要外键。好。

`category` check in ('A','B','C','D','W4')。
`status` check includes 'draft','todo','active','blocked','pending','accepted','rejected','cancelled','closed'。
任务 A status active, B todo, C cancelled, D active。

`period_id` references period。
`created_by` references app_user，可以用 eA。
`dod_snapshot jsonb not null` 可给 '[]'::jsonb。
`work_type_snapshot jsonb not null` 给 '{}'::jsonb。
`fixed_points numeric(8,2)` 给 0。
`plan_days numeric(8,2)` 给 1。
`progress integer` 默认 0，但指定。
`is_cross_month boolean not null default false`。
`is_sampled boolean not null default false`。
`source_type`, `source_id` 可空。
`task_no` 需要唯一，用 'T-A','T-B' 等，但注意 task_no 是 varchar(32) unique，可能与已有其他测试无关，因为每个测试库独立。

前置 lag 字段在 task 表中直接可设置。

查询 findTaskForPredecessor 需要什么？可以用一个 SQL 查找 task 并检查属于项目。最好返回项目状态和任务信息。

设计 repository 方法：

1. `findTaskForPredecessor(q, projectId, taskId)`:
- 返回当前任务行 + 项目状态? 因为 service 需要先检查项目 active，再查任务。规格顺序：先 getAccess -> 项目 status 检查 -> 任务检查。项目状态可用 `findProjectForWrite` 吗？现有 repository 有 `findProjectForWrite` 返回 status。可以复用，但 service setTaskPredecessor 可能不需要 FOR UPDATE，只需检查项目 active。规格说项目 status not active -> 422。如果项目状态不需要锁定，可用 `findProjectForWrite` 但 FOR UPDATE 锁项目，没有问题。不过 service 开启事务后可以调用 `findProjectForWrite(q, projectId)` 以锁定项目并检查。但需要任务与前置操作在同一事务。可以复用 `findProjectForWrite`，但注意 Soft delete? 项目状态检查。使用 `findProjectForWrite` 是现存，返回 status。很好。

- 然后查任务行。新增 `findTaskForPredecessor(q, projectId, taskId, forUpdate?)` 返回：
```
interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}
```
需要用 `SELECT ... FROM task WHERE id=$1 AND project_id=$2 FOR UPDATE` 锁任务。业务规则要检查 task.project_id = projectId，否则 NOT_FOUND。任务可能不存在或不属于项目，统一 NOT_FOUND。

- 查前置任务 `findPredecessorCandidate`？规格要求检查前置任务存在、属于同一项目、status <> 'cancelled'。可以在 service 中通过 `findTaskForPredecessor` 类似方法？但必须返回 status。可以新增一个通用查询 `findTaskRow`。但要求四个方法名固定：`findTaskForPredecessor`, `findPredecessorChain`, `updateTaskPredecessor`, `listGanttTasks`。不能随意新增。所以 `findTaskForPredecessor` 可以既查当前任务，也顺带查前置任务？也许设计成只查当前任务。前置任务就用 `findTaskForPredecessor(q, projectId, predecessorId)`（复用同一个方法）。因为方法名称是 findTaskForPredecessor 语义模糊，但可以用于任意任务。规格只要求方法存在，没规定每个职责。我可以复用：在 service 中调用 `findTaskForPredecessor` 两次：当前任务和前置任务。这样满足前置检查。
但当前任务锁 `FOR UPDATE`，前置任务只读也可以 FOR UPDATE 或没有。如果方法包含 FOR UPDATE，查询前置也锁，没问题。

所以 `findTaskForPredecessor(q, projectId, taskId)` 返回当前任务行。前置任务调用时 taskId 参数是 predecessorId。它不区分。

2. `findPredecessorChain(q, startTaskId, taskIdToDetect)`:
- 递归 CTE 从 start 往上，检查环。需返回 boolean。规格 SQL 示例：参数 $1 起始结点 id，$2 当前任务 id。`SELECT count(*)::int AS depth FROM chain WHERE predecessor_task_id = $2`。
但注意 chain CTE 按规格是从 `WHERE id = $1` 开始，然后递归连接 `t.id = c.predecessor_task_id`。初始行包含 `predecessor_task_id`，递归终止 c.predecessor_task_id IS NOT NULL。最后 WHERE predecessor_task_id = $2。这检查从 start 的前置链中是否有某个节点的 predecessor_task_id 等于 taskId。考虑设置 B 前置为 A，taskId=B, start=A。chain 从 A 出发，A 的前置是谁？如果我们想检测 B->A 成环：设置 A 前置为 B，start=B, detect=A。B 的前置是 A？举例：先 B 前置 A（A->B? 事实上 predecessor 是 A for B，即 B.predecessor=A），然后设 A 前置 B。start=B，链：B -> A（因为 B.predecessor=A）-> A's predecessor is being set to B? 但目前 A 的前置还是 null（在更新前）。我们检测的是从 B 沿既有 chain 上走，会遇到 B 自己吗？设 A 前置为 B，从 B 开始：B.predecessor=A，A.predecessor=null；不会遇到 B。但实际上会成环（A.predecessor=B, B.predecessor=A）。规格算例 2 说：任务 A（id=1，predecessor_task_id=2），任务 B（id=2，predecessor null），设置 B 的前置为 A -> 从 A 往上走：A → B（当前任务）→ 成环。也就是当前设置 taskId=B, predecessorId=A。A 已经前置为 B，从 A 沿 chain：A 的 predecessor = B；就遇到当前 taskId B，成环。所以递归 CTE 起始得是 predecessorId，检测 chain 中的 predecessor_task_id 等于 current taskId。例子：id=$1 = A, detect $2 = B。chain: A -> B (因为 A.predecessor=B)。WHERE predecessor_task_id = B => true。正确。

所以 `findPredecessorChain(q, startId, taskId)`：SQL 用 $1 startId，$2 taskId。同时需要限制深度 60。Postgres recursive CTE 可以使用 `UNION ALL` 加 `WHERE c.predecessor_task_id IS NOT NULL`。深度限制如何？可以加深度列 `depth`，起始 1，递归 depth+1，外层递归条件 `AND depth < 60`。最终检查 `WHERE predecessor_task_id = $2`。返回 depth。为了防环还有循环已存在？既存环可能，但加深度限制。这个 SQL 会返回 >0 表示的 depth。若结束链到 null 后无匹配则 0。

但 `count(*)::int AS depth` 中 depth 名字有点误导，就是匹配次数。我返回 boolean `cycle > 0`。方法名 findPredecessorChain 返回 maybe boolean。我可以返回 boolean。

3. `updateTaskPredecessor(q, taskId, predecessorTaskId: number | null, lagDays: number, now: Date)`:
- SQL UPDATE task SET predecessor_task_id=$2, predecessor_lag_days=$3, updated_at=$4 WHERE id=$1。
- 返回 void。Service 需要返回新值，可不用返回 row。因为 service 已有前值。

4. `listGanttTasks(q, projectId)`:
- SELECT t.id, t.task_no, t.title, t.owner_id, u.display_name AS owner_name, t.status, t.progress, t.start_date, t.due_date, t.predecessor_task_id, t.predecessor_lag_days
FROM task t JOIN app_user u ON u.id = t.owner_id
WHERE t.project_id=$1 AND t.status <> 'cancelled'
ORDER BY t.start_date ASC, t.id ASC
返回格式化日期。可以在 repository map 中用 formatDate。

注意 `progress` 是 integer。`predecessor_lag_days` integer。类型解析器 bigint 返回 number，所以映射可选。

需要增加接口类型定义。在 repository 中新增 interface `PredecessorTaskRow` 和 `GanttTaskRow`。

Service 需要方法签名。

实现 service 方法：
```ts
async setTaskPredecessor(
  actor: Actor,
  projectId: number,
  taskId: number,
  body: SetPredecessorBody
): Promise<{ task_id: number; predecessor_task_id: number | null; predecessor_lag_days: number }> {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  return this.db.tx(async (q) => {
    const project = await this.repository.findProjectForWrite(q, projectId);
    if (!project) throw new AppError('NOT_FOUND','项目不存在');
    if (project.status !== 'active') throw new AppError('RULE_TASK_STATE_INVALID','项目不是进行中');

    const current = await this.repository.findTaskForPredecessor(q, projectId, taskId);
    if (!current) throw new AppError('NOT_FOUND','任务不存在');

    const before = {...};
    let newPredecessorId: number | null;

    if (body.predecessor_task_id === null) {
      newPredecessorId = null;
      const lag = 0;
    } else {
      if (body.predecessor_task_id === taskId) throw new AppError('VALIDATION_FAILED','不能把自己设为前置');
      const predecessor = await this.repository.findTaskForPredecessor(q, projectId, body.predecessor_task_id);
      if (!predecessor || predecessor.status === 'cancelled') {
        throw new AppError('VALIDATION_FAILED','前置任务必须是本项目未取消的任务');
      }
      // cycle
      const cycled = await this.repository.findPredecessorChain(q, body.predecessor_task_id, taskId);
      if (cycled) throw new AppError('VALIDATION_FAILED','前置关系不能成环');
      newPredecessorId = body.predecessor_task_id;
      lag = body.lag_days ?? 0;
    }

    await this.repository.updateTaskPredecessor(q, taskId, newPredecessorId, lag, now);
    await this.auditService.write({...}, q);
    return {task_id: taskId, predecessor_task_id: newPredecessorId, predecessor_lag_days: lag};
  });
}
```

需要注意 `findTaskForPredecessor` 中前置任务不能是当前任务？step 6 检查前置任务 status <> cancelled，并且属于同一项目。若 taskId 等于 predecessorId 会被 step 5 捕获。如果前置任务就是当前任务？先捕获。如果前置任务被 cancelled 捕获。

注意如果 taskId 本身是否已取消？规格没有要求当前任务不能取消。只要求项目 active。已有当前任务可能 cancelled，但仍能设置前置？任务必须存在且属于项目。规格未禁止 cancelled 当前任务。这可能有业务漏洞，但按规格执行。

但 step 3 只要求任务存在且属于项目。所以即使 current.status='cancelled' 也允许设置前置？这似乎不太合理，但规格未明确。DoD 只按规格。也许测试不会覆盖。先按规格。

如果 clear 前置时不检查前置，lag 置 0。

写审计 before/after。

`getGantt`:
```ts
async getGantt(actor, projectId) {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');

  const project = await this.repository.findGanttProject? 需要 project {id, code, name, status}
```
没有现成方法返回简单项目信息。可以用 `findProjectForWrite`? 但不应锁。可以新增 repository 方法？规格只要求四个方法，GetGantt 需要 project 信息。我可以复用 `findDetailBase`？它返回很多字段且有 userId 参数和 LATERAL 复杂。可以调用 `this.repository.findDetailBase(this.db, projectId, actor.id)` 得到 base，但 base 是 detail base 且需要访问权限已过。这返回 name/status/code。可以直接用 base，但会有额外查询消耗，且 `findDetailBase` 在不可见时也可能返回行？我们先用 getAccess，再查。使用 findDetailBase 做 project 信息没问题。不过 `findDetailBase` 里 LEFT JOIN project_member 用户过滤，没问题。它能返回。但 `findDetailBase` 需要 userId 参数，且包含大量计算。我们只取 id, code, name, status。可以这样做：
```
const base = await this.repository.findDetailBase(this.db, projectId, actor.id);
if (!base) throw new AppError('NOT_FOUND','项目不存在');
```
但 getAccess 已经确保可见，findDetailBase 应返回。这样避免新增 repository 项目简单行方法。DoD 只需新增四个 repository 方法，不限制使用其他现有方法。可以。

不过 findDetailBase 有个 LATERAL 大查询，可能返回 null 如果项目已软删？WHERE p.id and not filter deleted? findDetailBase 的 SQL 没有 filter deleted，但会返回行。已软删时 getAccess 返回 invisible 已拦住。所以 ok。

但 findDetailBase 中使用 pm.member_role from LEFT JOIN project_member ON user_id=$2，这没问题。未删除。好。

然后 `const tasks = await this.repository.listGanttTasks(this.db, projectId);`
返回 `{ project: {id: base.id, code: base.code, name: base.name, status: base.status}, can_manage: access.can_manage, tasks }`。

DTO:
- `PredecessorPathParamsSchema = z.object({ id: z.coerce.number().int().positive(), taskId: z.coerce.number().int().positive() });`
- `SetPredecessorBodySchema = z.object({ predecessor_task_id: z.union([z.number().int().positive(), z.null()]), lag_days: z.number().int().min(0).max(5).optional().default(0) });`
Note: if `predecessor_task_id` null, `lag_days` default 0. Type is union.

需要类型导出 SetPredecessorBody。

Controller:
```
@Put(':id/tasks/:taskId/predecessor')
async setTaskPredecessor(
 @Param(new ZodValidationPipe(PredecessorPathParamsSchema)) params: PredecessorPathParams,
 @Body(new ZodValidationPipe(SetPredecessorBodySchema)) body: SetPredecessorBody,
 @Req() request: AuthedRequest,
) { return this.projectsService.setTaskPredecessor(request.user, params.id, params.taskId, body); }
```
注意 Nest 的 Param with object works but path params naming? Existing removeMember uses `@Param(new ZodValidationPipe(ProjectMemberPathParamsSchema)) params`. 因此可以。

`@Get(':id/gantt')` 用 ProjectIdParam。

注意 controller 级 `@RequirePerm('project.view')` 已覆盖两个路由。每个新方法继承。

YAML 追加两个路径。必须在 paths 文档中追加。注意禁止 $ref 到 paths。现有已有路径参数共享但可以保留。我需要整文件输出原有内容 + 新增路径。YAML 现有使用锚点 `&project_detail_schema` 和别名 `*project_detail_schema`。这些不是 $ref，是 YAML 原生 anchor，openapi 合并可能保留。但 openapi-typescript 对 anchors? 应该没问题，因为合并后会被展开？可能不影响。要求“需要复用的结构直接内联写出”，但锚点不是 $ref，已经存在。我只追加新路径的内联 schema。

新增契约：
`/projects/{id}/tasks/{taskId}/predecessor`: parameters 内联 id 和 taskId? 要每个 operation 内联 parameters。在路径下用 `put:`，在 operation 内写 `parameters`? OpenAPI 中 path item 可以有 parameters 也可 operation。要求“路径参数在每个 operation 里内联写 parameters”，所以 path item 不写共享 parameters，每个 operation 里写。现有 yaml 使用了 path item parameters 共享方式，但那是已有的。新增的必须 operation 内联。所以新增路径不要 path item 级 parameters，在 put 内 parameters 列出 id, taskId。

`/projects/{id}/gantt`: get 内 parameters id。

需要响应 schema 内联。

测试文件构建较复杂。需要写测试用例。

让我先检查测试 helpers 的 `createTestApp` 返回 j。NestFastifyApplication inject 可以注入。`cookie` 使用 fastify.jwt.sign。在测试中 `fastify` 用 `app.app.getHttpAdapter().getInstance()` 获取 Fastify 实例。需要导入 FastifyInstance。

参考 support spec 的模式。我会写：

```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';
```

注意 `resetDb` 在 test-db 中已导出，签名是 `resetDb(pool: pg.Pool): Promise<void>`。 createTestDatabase 返回 TestDatabase { url, pool, drop }。

afterAll: await app.close(); await db.drop(); 可能要 stop server? 不需要。

beforeAll: create database, create app, get fastify, resetDb 可能不需要，因为新库迁移后空。可以 resetDb 确保。然后 seed。

种子：
- 插入 org units
- 插入 roles
- 插入 permissions
- grant
- 插入 users
- 插入 user_role
- 插入 project(s) 和 members
- 插入 period
- 插入 tasks

需要设计角色权限：
- boss：role code 'boss', data_scope 'all'，permission '*' 特殊。
- manager：role code 'manager', data_scope 'team', permissions project.view, project.create, project.edit, project.delete。
- group_leader：role code 'group_leader', data_scope 'group', permission project.view，组内含 eA eB。
- engineer eA：role code 'engineer', data_scope 'self', permission project.view。
- engineer eB same role 'engineer'? 用户可共享 role。角色分配。
- engineer eD same engineer role 但不同 org_unit（不在组长 group）且不是成员。
- sales：role code 'sales', data_scope 'related', 无 project 权限。

BOSS 权限 '*' 不需要插入 permission? 需要 role_permission 中插入 permission code '*'？ role_permission 是 role_id, permission_id 外键到 permission(id)。如果 permission 表没有 '*' 行，无法 grant '*'。但 PermissionService 通过 role_permission join permission 获取 permission codes；如果没有 '*'，BOSS 不会拥有通配。需要如何表示 BOSS '*'？在种子中可以为 boss 插入 permission 行 code='*'? 但 permission 表 code 可能是 unique。resolveEffectivePermissions 会读取 permission code '*' 然后 permissions 包括 '*', resolver 应将其视为通配。所以需要插入 permission code '*'。但任务说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。” 这意味着可以插入 '*' 权限行。所以 boss 角色需要 grant '*' 到 permission code '*'; 我们先插入 permission '*'，然后 grant。其他权限码也需要插入，因为测试库没有种子 permission 行，grant 之前必须插入权限行。规格第 10.4 说需要先插入权限行。任务 D 也要求 permission 默认没有 project.view 等。所以我会插入所有需要的权限行：'*', 'project.view','project.create','project.edit','project.delete'，然后按角色 grant。

但注意 task 只说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。”这句话可能指 spec T7? 不是。我按第 10.4 插入。

权限 code 在 permission 表唯一，插入 ON CONFLICT (code) DO NOTHING。

角色 role 插入列：来自 support 示例：
```
INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
VALUES ($1, $1, '', $2, true, false, true)
```
所以可照写。对于 boss is_default true & is_immutable true? 都 ok。`is_immutable` 布林。

用户插入：
```
INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, token_version)
VALUES ($1,$1,'hash','active',$2,0) RETURNING id
```
org_unit_id 可空，可以不填。但 group data scope 需要组内关系。组长 group scope 需要组织树。我们需设置 org_unit_id 给用户，使 group leader 的 group scope 可以包含 eA/eB。eD 不在组长的组。

组织树：组长 group 下包含 eA/eB。数据范围 group 在 project-access 中 SQL `GROUP_SCOPE_PROJECT_IDS_SQL`：me.org_unit_id，direct_units 包含本身和子级。所以要组长所在 org_unit 要么是 eA/eB 的父级，而 eA/eB 是组长所在 org unit 的下级。我们可以插入组织：
- org_unit 1: 研发一组 (parent null), type 'group'
- org_unit 2: 研发一组A (parent 1), type 'group' maybe 'team'
- eA, eB 在 org_unit 2 或 1 都可视组长 scope。组长 group 包含 org_unit 1 和子级。让 eA/eB 属于 org_unit 2。组长属于 org_unit 1。这样组长 group scope 包含 eA/eB。
- eD 属于 org_unit 3（其他组）parent null。
- manager team scope 覆盖更大？Manager team 数据范围 team，在 project-access 中 team scope SQL 是递归子树，包含所有子级。manager org_unit 1 覆盖 eA/eB/eD? eD 在 org_unit 3 不覆盖。对 P1 项目，manager全局管理 project.edit，所以可见。对 gantt manager can_manage true.

`getAccess` 中 manager project.edit 返回 can_manage。BOSS '*' -> can_manage.

eB member of P1 member: `project_member` insert。

eD not member，也不在组长 scope，且 data_scope self，not PM，not member -> invisible 404 for P1。若 eD 的 org_unit 3 不在组长 group。OK.

销售无 project 权限，AuthGuard 403，不发到 service。

项目 P1 pm eA active；P2 pm maybe manager? 需要一个非 eA 的 pm。P2 用于跨项目前置，项目 pm 可以设成 manager 或其他用户 eD? 但 eD 无 project.view? eD 是 engineer role 有 project.view。但 eD project.view data scope self，P2 pm = eD? 但 eA 需要能查 P2 的任务 D 设置前置时跨项目返回 400，不要求 eA 对 P2 可见。任务 D 只需存在。P2 pm 设 eB? 均可。我设 P2 pm 为 eD 吧，因为 P2 仅用于测试跨项目，无所谓。P1 pm eA。P2 不必有成员。注意 project.created_by 外键需要用户；insert project 包含 pm_id, created_by。P2 created_by 用 eD。需要 eD user id 在插入 P2 之前知道。我会先得到所有 user ids。

organizations/roles/users插入顺序：
1. org units
2. roles & permissions & grants
3. users (app_user 需要 primary_role_id)
4. user_role? support seed 插入 user_role。但 PermissionService 通过 user_role UNION primary_role_id 获取 roles，所以两者都可以；primary_role_id 即可。但 support 仍插入 user_role。测试中可能仅需要 primary_role_id。为了可靠，两个都插。
   `user_role` 表 (user_id, role_id, is_primary) 主键? 插入。需要 role_id。
5. projects
6. project_member
7. period
8. tasks

Period 需要先于 task。

对于任务 D 在 P2，created_by 用 eD 或 eA。前创建。

任务 A/B/C/D:
- A P1 status active start 2025-01-01 due 2025-01-10
- B P1 todo start 2025-01-11 due 2025-01-20
- C P1 cancelled start maybe 2025-01-21 due 2025-01-25
- D P2 active start 2025-02-01 due 2025-02-10

`task_no` 用 'GT-01','GT-02' 等。可能 task_no unique。保证不与已有测试冲突因为新库空。可。

需要检查 task 外键 `owner_id references app_user`；created_by references app_user；period_id references period；project_id references project；work_type_code? 没外键假设。如果 work_type_code 有外键，测试会失败。查迁移 0005 有 `work_type_snapshot jsonb not null`，`work_type_code text not null`，没有 references 但可能 work_type 表有 code 用于校验？稍担心。但规格第 3.2 SQL 没显示 references。信任。

`dod_snapshot jsonb not null`。
`work_type_snapshot jsonb not null`。

插入可用通用函数 `insertTask`.

在测试中需要更新任务前置直接通过接口而不是 SQL，但用例 1 设置，2 清除（B 已有前置 A）。用例依赖顺序较强；规格说明每个用例尽量自建所需任务，但可以 shared beforeAll A/B。用例2依赖用例1 B 已有前置 A。为避免严格顺序，可以在用例2 before? Vitest 每个 it 相对独立，但按顺序执行相同 describe 通常按声明顺序。可以接受按顺序。更稳妥：在用例2内部先调用设置前置 A 再清除。但 DoD 测试要求用例名称对应。规格用例2前置数据“任务 B 已有前置 A”。可以在用例2内先 set B->A 再 clear。但用例1已经设置。不影响重复。为健壮，用例2内先 PUT 设置 B->A（确保存在），再 PUT null，然后断言。不过这样用例2会多一次写操作，可能 OK。我选择用例2先设再清，避免依赖。

用例5 A→B 环：先设 B 前置 A 成功，再 PUT A 前置 B 期望 400。依赖用例1或自己 ensure。可以自己确保。

用例9 gantt 不含 cancelled：P1 有 A,B,C。use case 可能 preceding 修改过前置，不影响。断言 tasks 中没有 C。

用例10 组长 gantt: 需要组长能看 P1，靠 group scope 且 P1 pm eA 在组内。检查 can_manage false, tasks 非空。

用例11 sales 403：注意 AuthGuard 在 fastify 层面返回403，测试只需 inject。

现在 cookie：需要在 app 创建的 Fastify 实例上 jwt.sign? 参考 support spec 的 `cookie(userId, username)` 使用 `fastify.jwt.sign`。但 NestFastifyApplication 的 fastify 实例可能注册了 @fastify/jwt 插件，应该有 `.jwt.sign`。测试中获取 fastify 实例 as FastifyInstance。使用时 `fastify.jwt.sign({ sub: userId, username, tv: 0 })`。可以。

但注意 AuthGuard 验证 JWT 后从 authService.verifyPayload 拿 user，需要 token payload 能通过。`tv` token_version 需要匹配数据库中 user.token_version (0)。OK。

对于 sales 403，我们也可以快速检查 `project.view` 缺失。cookie 中用 tv0。

写操作 header `x-requested-with: rdw`，PUT 需要。GET gantt 不需要。

API 路径带 /api 前缀在 fastify inject 中需要 `/api/projects/1/tasks/2/predecessor`。测试记得加 `/api`。

注意 id 在 response 数字类型。响应 JSON 中 `predecessor_task_id` 可能是 null 或数字。

YAML 契约需要确认 status code 路线一致：设置前置状态:
- 200 成功
- 400 validation
- 401 unauthorized
- 403 forbidden
- 404 not found
- 422 business rule
gantt:
- 200
- 400 validation
- 401/403/404

写 422 schema 内联。

现在还需考虑 service 的 now 变量定义。`const now = this.clock.now();` 用于 updateTaskPredecessor 与审计。在事务内。

`findPredecessorChain` SQL。我需要写上常量。

递归 CTE 参数：
```
WITH RECURSIVE chain AS (
  SELECT t.predecessor_task_id, 1 AS depth
    FROM task t
   WHERE t.id = $1::bigint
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
   WHERE chain.predecessor_task_id = $2::bigint
) AS cycle
```
需要确保 $1/$2 类型一致 bigint。任务提示显式 ::bigint。

但递归 CTE 中 `t.predecessor_task_id` 可能为 null，JOIN 条件 `t.id = c.predecessor_task_id`；当 c.predecessor_task_id 为 null 时 join 不会匹配，但 WHERE 已排除。Ok。
如果任务不存在 start task? 在成环检查前已经确保 predecessor 存在。所以 startId 一定存在任务。`chain` 初始行存在。但如果目前既有环且无限？depth <60 防止。`EXISTS` 检测 chain 中任何 `predecessor_task_id = $2`。当我们设置 taskId=current, start=predecessorId。成环时从 predecessor 出发沿前置链会到达 taskId，即链上某节点 predecessor_task_id 为 current。因为我们还没更新 current 的前置，但旧链可能已经指向？正确。

若 predecessorId 链超过 60 但最终会到 current task 但在 60 步之后，我们截断 return false，表示不成环，符合 spec 防御性截断。SQL depth<60 初始 depth 1，递归最多产生 depth 60。OK。

`findTaskForPredecessor` SQL：
```
SELECT id, task_no, project_id, status, predecessor_task_id, predecessor_lag_days
  FROM task
 WHERE id = $1::bigint
   AND project_id = $2::bigint
 FOR UPDATE
```
参数顺序 projectId, taskId，注意引用。我定义输入 projectId, taskId，SQL params [taskId, projectId]? 让我设为参数顺序明确 [taskId, projectId]，`id = $1 AND project_id = $2`。

前置任务查询 status。返回 `PredecessorTaskRow | null`。

`updateTaskPredecessor` SQL:
```
UPDATE task
   SET predecessor_task_id = $2,
       predecessor_lag_days = $3,
       updated_at = $4
 WHERE id = $1
```
`$2` 可以是 null 或 number。使用参数。

`listGanttTasks` SQL with `AND t.status <> 'cancelled'`。返回 map.

关于日期格式化：repository 现有 `formatDate` 处理 date 字符串。`listGanttTasks` 中 `start_date` 类型解析为字符串 YYYY-MM-DD，直接 `row.start_date` 或 formatDate。date parser returns string; `formatDate(row.start_date)` 返回 slice(0,10)。OK。

predecessor_task_id bigint -> number; null -> null。predecessor_lag_days integer -> number。注意 Database type parser int4 returns number? pg returns int4 as number by default? likely number.

service 返回 lag days number。

GetGantt 使用 base 是否存在; findDetailBase 已含 deleted_at 但 getAccess 已过滤。如果 base 为 null（不可能）抛 NOT_FOUND。

现在 YAML contract 内联。需要写完整文件，保留现有内容。追加内容放在文件末尾。由于原有使用了 `schema: &project_detail_schema`，以及 `*project_detail_schema`，是合法的 YAML。我的追加不能用 `*project_detail_schema` 因为那 anchor 只在项目详情响应定义，但仍可引用？YAML anchor 可以在同一文档内跨节点引用，因为定义在早期；可用。但任务要求“需要复用的结构直接内联”，为了避免问题，我完全内联。不能使用 $ref to paths。所以新路径的响应单独写。

注意 YAML 文档中的路径 key 顺序不关键。我将在末尾添加新路径。path key 带 `~1` 不需要转义。

新增 `/projects/{id}/tasks/{taskId}/predecessor`:
```
  put:
    operationId: setProjectTaskPredecessor
    tags: [projects]
    summary: 设置或清除项目任务前置任务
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
                oneOf:
                  - type: integer
                    format: int64
                    minimum: 1
                  - type: 'null'
              lag_days:
                type: integer
                minimum: 0
                maximum: 5
                default: 0
    responses:
      '200': ...
      '400': ...
      '401': ...
      '403': ...
      '404': ...
      '422': ...
```

注意 OpenAPI 3.1 supports type: ['integer','null'] 也可。Zod 要求 `predecessor_task_id` 为 number int positive 或 null。契约用 oneOf with null。可以用 `type: [integer, 'null']`。对于 integer null type arrays，OpenAPI 3.1 允许 `type: [integer, 'null']`。较好。

响应 200:
```
              schema:
                type: object
                required: [task_id, predecessor_task_id, predecessor_lag_days]
                properties:
                  task_id: {type: integer, format: int64}
                  predecessor_task_id:
                    type: [integer, 'null']
                    format: int64
                  predecessor_lag_days: {type: integer}
```
注意 `type: [integer,'null']` + `format` 可以的。

错误 400/401/403/404 引用 components，没问题。422 内联。

新增 `/projects/{id}/gantt`:
```
  get:
    operationId: getProjectGantt
    tags: [projects]
    summary: 获取项目甘特图数据
    parameters: [id]
    responses:
      '200': ...
      400/401/403/404
```
200 schema:
```
type object
required: [project, can_manage, tasks]
properties:
  project:
    type object
    required [id, code, name, status]
    properties id int64, code string, name string, status enum
  can_manage boolean
  tasks array items:
    type object
    required [...]
    properties:
      id int64
      task_no string
      title string
      owner_id int64
      owner_name string
      status string
      progress integer
      start_date type string format date
      due_date string format date
      predecessor_task_id [integer, 'null'] format int64
      predecessor_lag_days integer
```

401/403 404 maybe BadRequest。

现在 module 保持不变，输出原样。

Controller 需要 import Put。新增两个方法：注意 `@HttpCode(200)` 对 PUT 默认 200，不需要。GET 默认 200。PUT 无 HttpCode。可以用 `@Put`.

路由顺序：现有 `@Get(':id/status-logs')` 在 `@Get(':id')` 之前。我将在新两个路由放在 options 之后、status-logs 之前。这样 `:id/gantt` 在 `:id` 之前，`:id/tasks/:taskId/predecessor` 也。确保 PUT 不与 GET 混淆。路径 `/projects/:id/tasks/:taskId/predecessor` 与现有 `@Get(':id/tasks')` 不同。没有冲突。

但已有 `@Get(':id/tasks')` 在最后一个位置、`:id` 后面。新增 `PUT ':id/tasks/:taskId/predecessor'` 与其不冲突。我选择放在 `status-logs` 之后，`get(':id')` 之前，这样两个新路由都在 `:id` 前。也可以放在 member-options/options后。具体无所谓。

但注意已有顺序：
```
@Get('member-options')
@Get('options')
@Get(':id/status-logs')
@Get(':id')
...
```
新增：
```
@Get(':id/gantt')
@Put(':id/tasks/:taskId/predecessor')
```
可以放在 `@Get(':id')` 之前。注意 `@Get(':id/status-logs')` 已存在，在 `:id` 前。把 gantt 放在它之前更清晰。

或许 `GET :id/gantt` vs `GET :id/status-logs`：两者都参数路由，无所谓。

我计划的 controller 排序：
```
@Get()
async list...
@Get('member-options')
@Get('options')
@Get(':id/gantt')
@Get(':id/status-logs')
@Get(':id')
...
@Put(':id/tasks/:taskId/predecessor')
```
但 PUT 可以在服务方法后面。放在 `@Get(':id')` before or after。无所谓，但最好把带子路径放 `:id` 之前。PUT 子路径在 `:id` 前。不过 `@Put(':id/tasks/:taskId/predecessor')` 不与任何 GET 冲突。我会放在 `@Get(':id')` 之后、`@Post()` 之前？不，还是所有 `:id/...` 在 `:id` 前。为了简单，把新 GET gantt 和 PUT 都放在 `@Get(':id/status-logs')` 前后即可。
为了保持现有最小改动，在 `@Get(':id/status-logs')` 之后插入 gantt，再在 `@Get(':id')` 之后无法加 PUT? PUT 不需要静态路由先于 `:id` 的问题，因为 `:id` GET 不匹配 PUT。不过谨慎，我放在 `@Get(':id/status-logs')` 之后、`@Get(':id')` 之前插入两个新路由，PUT 和 GET。这样所有子路径在 `:id` 前。

注意 Nest 路由顺序按声明顺序在 controller 中很重要，但 `:id` 与 `:id/gantt` 不冲突因为完整路径不同。静态先于参数规则是针对同一层级如 `/projects/options` vs `/projects/:id`。这里 `/projects/:id/gantt` vs `/projects/:id` 不会冲突。所以没问题。

现在 service 实现。注意 DTO type 导入 `SetPredecessorBody`。需更新 import 列表。

Service 现有 import:
```
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
```
需要加入 `SetPredecessorBody`。

方法名 setTaskPredecessor, getGantt。

Service 中 getAccess 是 public async 方法，setTaskPredecessor 内可以直接调用 this.getAccess。

再确认 `getAccess` 对未激活或软删返回 not found.

实现 `setTaskPredecessor` 时 dto 为 body. Request body type 有 `predecessor_task_id: number | null` and `lag_days: number`（默认 0）。

依赖已有 `normalizeStatusReason` 不相关。

FindProjectForWrite uses FOR UPDATE，返回 `ProjectForWriteRow`。P1 active passed。

FindTaskForPredecessor 需要定义接口。

编写 repository SQL 常量，并新增方法在 class 内合适位置。保留全部现有代码。

Potential TS type issue: `findPredecessorChain` 返回 `Promise<boolean>`。

All good.

Now test file details.

Let me think carefully about test helpers with Fastify `jwt.sign`. `fastify` typed as FastifyInstance. Does `@fastify/jwt` plugin attach jwt? It decorates FastifyInstance. Yes. Need maybe import types? Just `fastify.jwt.sign`.

Potential cookie header for test: `rdw_session=${token}`. Auth guard reads cookie.

`inject` helper may be customized. I'll write local helpers.

写入测试时注意 `beforeAll` 的 app.close/db.drop. afterAll. Before all:
```
db = await createTestDatabase();
app = await createTestApp({ databaseUrl: db.url });
fastify = app.app.getHttpAdapter().getInstance();
```
Need maybe resetDb(db.pool) after createTestApp? New database has migrated schema empty. No need but okay. However createTestApp inserts init.completed already. resetDb also does but truncates system setting? resetDb truncates all tables including system_setting, then re-inserts init.completed. Fine. We can omit resetDb.

Seeding function.

We need return user ids. Use `Map<string, number>`.

Let's draft helper functions:

```
async function insertOrgUnit(type: string, name: string, parentId: number | null = null): Promise<number>
```
SQL param `parent_id`: can be null.
```
INSERT INTO org_unit (type, name, parent_id)
VALUES ($1, $2, $3)
RETURNING id
```
But is `parent_id` column name? likely `parent_id` (signature project repository uses org_unit child.parent_id). Yes.

Roles:
```
async function seedRole(code: string, dataScope: string): Promise<number> {
 result = await db.pool.query<IdRow>(`INSERT INTO role (code,name,description,data_scope,is_default,is_immutable,is_active) VALUES ($1,$1,'',$2,true,false,true) RETURNING id`, [code, dataScope]);
}
```
`description` not null? Support shows not null? Values as ''.

Permissions:
```
async function ensurePermission(code: string) {
 await db.pool.query(`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`, [code]);
}
async function grant(roleId: number, code: string) {
 await db.pool.query(`INSERT INTO role_permission (role_id, permission_id) SELECT $1, id FROM permission WHERE code=$2 ON CONFLICT DO NOTHING`, [roleId, code]);
}
```
But `permission` table maybe has other not null columns no default? 规格第10.4说只插 code，意味着其他列可空或有默认。Ok.

Insert user:
```
async function insertUser(username: string, roleId: number, orgUnitId: number | null): Promise<number> {
 result = await db.pool.query(`INSERT INTO app_user (username,display_name,password_hash,status,primary_role_id,org_unit_id,token_version) VALUES ($1,$1,'hash','active',$2,$3,0) RETURNING id`, [username, roleId, orgUnitId]);
 const id = result.rows[0]!.id;
 await db.pool.query(`INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1,$2,true)`, [id, roleId]);
 return id;
}
```
`password_hash` 'hash' maybe no issue. `org_unit_id` can be null if parent null.

Same user_role maybe has primary key (user_id, role_id). fine.

Project insert:
```
async function insertProject(code: string, name: string, pmId: number, createdBy: number): Promise<number> {
  result = await db.pool.query(`INSERT INTO project (code,name,description,difficulty,priority,status,pm_id,created_by,updated_at) VALUES ($1,$2,'','M','P2','active',$3,$4,now()) RETURNING id`, [code,name,pmId,createdBy]);
}
```
But `created_at` and `updated_at` have default now, so no need updated_at. `deliverables` default '[]', `description` default '', `difficulty` default 'M', etc. SQL can:
```
INSERT INTO project (code, name, pm_id, created_by)
VALUES ($1,$2,$3,$4)
RETURNING id
```
Need `status` default active. OK.
But `project.pm_id` not null; `created_by` not null. `code` unique.
`deliverables` default '[]'. fine.

Insert project_member:
```
INSERT INTO project_member (project_id, user_id, member_role, joined_at)
VALUES ($1,$2,$3, now())
```
joined_at default now but can omit? In existing service insert has joined_at from now. Table has default now so omit maybe. I'll provide.

Period:
```
async function insertPeriod(month: string): Promise<number> {
 const result = await db.pool.query<IdRow>(`INSERT INTO period (month, status) VALUES ($1,'active') RETURNING id`, [month]);
 return result.rows[0]!.id;
}
```
这是最不确定的。是否有其他 not null。如果 period 表还有 `year` 或 `start_date`？根据周期模块，month 可能是唯一。`status` not null 已由 spec 第10.5说明要填。OK.

Task:
```
async function insertTask(input: {no:string; title:string; ownerId:number; projectId:number | null; status:string; start:string; due:string; createdBy:number; periodId:number; predecessorId?: number | null; lag?: number}): Promise<number>
```
SQL:
```
INSERT INTO task
 (task_no,title,owner_id,project_id,category,work_type_code,work_type_snapshot,fixed_points,priority,status,start_date,due_date,plan_days,progress,dod_snapshot,is_cross_month,is_sampled,created_by,period_id,predecessor_task_id,predecessor_lag_days)
 VALUES
 ($1,$2,$3,$4,'A','DEV','{}'::jsonb,0,'P2',$5,$6,$7,1,0,'[]'::jsonb,false,false,$8,$9,$10,$11)
 RETURNING id
```
Need `work_type_code` maybe 'DEV'. Fine.
`predecessor_task_id` null literal if not provided. `predecessor_lag_days` default? table default 0 but maybe omit. Since not null default 0, we can use COALESCE.
I can include parameters with `$10::bigint` and `$11::integer`. Input object predId maybe null.

但注意 service 对前置任务 `findTaskForPredecessor` 要求 task 存在。如果插入任务时 `predecessor_task_id` references not existing? 对于 A/B 初始可能无前置，给 null。

We should ensure `task_no` unique and length.

Use `projectId: number | null` for P2? all tasks have projectId. Task C P1; D P2; A/B P1.

Now permission seed. Need permission rows first.

In beforeAll:
```
bossRole = await seedRole('boss','all');
managerRole = await seedRole('manager','team');
groupLeaderRole = await seedRole('group_leader','group');
engineerRole = await seedRole('engineer','self');
salesRole = await seedRole('sales','related');

for (const code of ['*','project.view','project.create','project.edit','project.delete']) await ensurePermission(code);
await grant(bossRole, '*');
await grant(managerRole, 'project.view'); ... etc
await grant(groupLeaderRole, 'project.view');
await grant(engineerRole, 'project.view');
```

Organizations:
```
const devGroup = await insertOrgUnit('group','研发一组',null);
const devSubTeam = await insertOrgUnit('group','研发一组A', devGroup);
const otherGroup = await insertOrgUnit('group','其他组',null);
```
Then users:
```
const bossId = await insertUser('boss', bossRole, devGroup);
const managerId = await insertUser('manager', managerRole, devGroup);
const groupLeaderId = await insertUser('group_leader', groupLeaderRole, devGroup);
const eAId = await insertUser('eA', engineerRole, devSubTeam);
const eBId = await insertUser('eB', engineerRole, devSubTeam);
const eDId = await insertUser('eD', engineerRole, otherGroup);
const salesId = await insertUser('sales', salesRole, otherGroup);
```
Wait group leader data scope group and org_unit_id devGroup; it includes devGroup and child devSubTeam. Good. eA/eB in devSubTeam. eD otherGroup not.

Project P1 insert: pm=eA, created_by=eA.
`const p1Id = await insertProject('P1','P1', eAId, eAId)`.
Project P2: pm=eD, created_by=eD.
`const p2Id = await insertProject('P2','P2', eDId, eDId)`.
Add eB member to P1:
```
await db.pool.query(`INSERT INTO project_member (project_id,user_id,member_role) VALUES ($1,$2,'member')`, [p1Id, eBId]);
```
Period:
```
const periodId = await insertPeriod('2025-01');
```
Tasks:
```
taskA = await insertTask(... P1)
taskB = ...
taskC = ...
taskD = ...
```
Need store ids for cases.

Now inject helpers:
```
function cookie(userId: number, username: string) { const token = fastify.jwt.sign({sub:userId, username, tv:0}); return `rdw_session=${token}`; }
async function inject(method, url, userId, username, payload?) { ... }
```
For GET no content-type; for PUT add x-requested-with. include payload JSON.

Test responses: use `response.statusCode`, `response.json<T>()`.

Now each test. Since tasks inserted in beforeAll maybe their ids. Use `taskAId` etc.

Helper simplify:
```
function payload(method, body) { ... }
```

Let's enumerate cases:

Case 1:
```
it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
  const res = await inject('PUT', `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`, eAId, 'eA', { predecessor_task_id: taskAId, lag_days: 2 });
  expect(res.statusCode).toBe(200);
  const data = res.json<{...}>();
  expect(data).toMatchObject({task_id: taskBId, predecessor_task_id: taskAId, predecessor_lag_days: 2});

  const gantt = await inject('GET', `/api/projects/${p1Id}/gantt`, eAId, 'eA');
  expect(gantt.statusCode).toBe(200);
  const ganttData = ...
  const b = ganttData.tasks.find(t=>t.id===taskBId);
  expect(b.predecessor_task_id).toBe(taskAId);
  expect(b.predecessor_lag_days).toBe(2);
});
```

Case 2:
```
it('清除前置 → null', async () => {
  await inject('PUT',..., eAId, {predecessor_task_id: taskAId, lag_days: 1}); // ensure
  const res = await inject('PUT',..., eAId, {predecessor_task_id: null});
  expect 200 response data {task_id: taskBId, predecessor_task_id: null, predecessor_lag_days: 0};
});
```
But after case1 B already has predecessor; case2 may be run after; do ensure and then clear.

Case 3:
```
跨项目前置: PUT P1 B predecessor D, expect 400 code VALIDATION_FAILED
```
Predecessor D belongs P2 not P1. `findTaskForPredecessor` with projectId P1 and taskId D returns null, then service says 前置任务必须是本项目未取消的任务. Good 400.

Case 4:
```
自身 -> PUT P1 B predecessor B => 400 VALIDATION_FAILED
```
We catch before query. `body.predecessor_task_id === taskId`.

Case 5:
```
A→B 后再设 B→A 成环 -> 先 PUT B predecessor A (ensure maybe with lag 0), then PUT A predecessor B => 400
```
But if case1 previously set A? Wait B predecessor A is currently as case1. If case5 runs after case2 cleared it, ensure. Fine.
先 `PUT /P1/tasks/B/predecessor {predecessor_task_id: A}` -> 200. Then `PUT /P1/tasks/A/predecessor {predecessor_task_id: B}` -> 400.

Case 6:
`lag 6` -> PUT B predecessor A lag 6 -> 400. Zod validation catches; but if B previously set A no matter, body fail validates. Should be 400 VALIDATION_FAILED. Note: `ValidationPipe` may throw? global filter maps to error code VALIDATION_FAILED. Good.

Case 7:
`eB` P1 member normal member cannot manage. `PUT /P1/tasks/B/predecessor {predecessor_task_id: A}` -> getAccess visible can_manage false -> 403 code PERM_FORBIDDEN. Need cookie eB.

Case 8:
`eD` non-member, data scope self, not PM/member -> getAccess not visible -> 404 NOT_FOUND. PUT using eD. Note eD has org_unit otherGroup; getAccess P1 resolves no visible because eD not in group scope? Wait group scope is not eD scope; eD has self scope. For scopes self -> no inScope -> invisible. Good.

Case 9:
`GET P1/gantt eA` -> 200, tasks no taskC. Note taskC inserted P1 cancelled. assert no C.
Maybe tasks may include A and B only; could include any others if no. Good.

Case 10:
`group_leader` GET gantt -> 200, can_manage false, tasks non-empty.
But group leader has project.view and data scope group; P1 pm eA in sub team, member eB. group scope includes both. getAccess: not project.edit, not PM, memberRole null (group leader isn't member); scope max group; inScope true -> visible, can_manage false. return 200.

Case 11:
`sales` GET -> 403 PERM_FORBIDDEN. Because AuthGuard denies before service; response code should be PERM_FORBIDDEN. Could be 403 body {code:'PERM_FORBIDDEN'}.

Potential issue: AuthGuard may respond 403 with `code` PERM_FORBIDDEN or maybe PERM? The requirement says code should be PERM_FORBIDDEN for no permission. likely.

Need test names exactly include Chinese? DoD says use cases. We'll use descriptive names.

Now about `resetDb` import and use. Not needed. But maybe after each test some state persists. Yet each test isolated within same DB. Cases might rely on sequence. I can still not reset.

Potential issue: Case 6 after case5 may have B->A (case5 ensured). Case6 sends lag 6 with predecessor A, validation fails before write. OK.

Case 7 and 8 don't alter.

Case 3 as non-manager? eA.

Case 9 gantt tasks may include A,B but also maybe no C. status of B can be any; fine.

Case 10 gantt tasks can see A,B; B maybe has predecessor etc.

We need make sure `GET gantt` returns `can_manage` boolean. yes.

Now type imports in spec:
```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
```
No other Helper.

`type TestApp` etc.

Potential TS strict issue for `fastify.jwt.sign` in test because FastifyInstance type may not know jwt until `@fastify/jwt` type augmentation? `@fastify/jwt` has module augmentation, likely. If not, type error. Existing support spec likely uses same. OK.

Need maybe `fastify` from `app.app.getHttpAdapter().getInstance()` returns unknown; cast to FastifyInstance. Use `as unknown as FastifyInstance`. Existing test uses `let fastify!: FastifyInstance;` then in beforeAll maybe `fastify = app.app.getHttpAdapter().getInstance()` without cast. Should be fine.

Now response json type: Helper interfaces defined.

Let's write test helper interfaces:
```
interface SetPredecessorResponse {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}
interface GanttTask { id: number; ...}
interface GanttResponse { project: {...}; can_manage: boolean; tasks: GanttTask[]; }
interface ErrorResponse { code?: string; message?: string }
```
Good.

Now build repository constants.

Need be careful: existing repository has `LIST_PROJECT_TASKS_SQL` where uses `CASE WHEN $2 THEN ...` etc. We add constants not conflict.

Now `findPredecessorChain` recursive CTE may fail if the start task has a `predecessor_task_id` cycle already longer than 60? No.

Potential issue: in SQL `WITH RECURSIVE chain AS (SELECT predecessor_task_id FROM task WHERE id = $1::bigint UNION ALL SELECT t.predecessor_task_id FROM task t JOIN chain c ON t.id = c.predecessor_task_id WHERE c.predecessor_task_id IS NOT NULL) SELECT count(*)::int AS depth FROM chain WHERE predecessor_task_id = $2::bigint`.
This uses `$2::bigint`, okay. Return `depth`. We can query `<{ depth: number }>`, return depth > 0.

Could maybe add depth guard to avoid recursion beyond 60. Use chain columns `(id, predecessor_task_id, depth)`. But simpler:
```
WITH RECURSIVE chain AS (
  SELECT t.id, t.predecessor_task_id, 1 AS depth
    FROM task t
   WHERE t.id = $1::bigint
  UNION ALL
  SELECT t.id, t.predecessor_task_id, c.depth + 1
    FROM task t
    JOIN chain c ON t.id = c.predecessor_task_id
   WHERE c.predecessor_task_id IS NOT NULL
     AND c.depth < 60
)
SELECT EXISTS(
  SELECT 1 FROM chain WHERE chain.predecessor_task_id = $2::bigint
) AS cycle
```
Yes.

Now `listGanttTasks` map returns GanttTaskRow. Define interface with raw types.

Now service needs `formatDate`? repository handles.

Potential issue: `ProjectDetailBaseRow` return `plan_start` etc; base.status. Good.

Now check existing `ProjectsService` import from '../../common/clock' uses `Clock` and `clock`. It currently imports `Clock` from '../../common/clock'`? Yes first line: `import { Clock } from '../../common/clock';`; and module uses `clock` singleton. No issue.

Now we write full files.

Need ensure no `any` and no ts-ignore.

Now output format: first JSON meta, then FILE blocks for each path.

Let's start constructing final content. Need be meticulous.

Let's draft service file full, based on existing. I'll modify import and append methods before private methods maybe. To avoid huge manual rewriting? Need to output FULL file content. Existing service is long. I must produce full content. I'll reconstruct from provided content with modifications.

Let me be careful to include entire existing service file. I can copy from message, then insert imports and methods. Since I have the existing service file content in prompt. I'll reproduce exactly and add modifications. Need not omit.

Similar for repository and controller and dto and module and yaml.

Let's craft in mind.

First `projects.dto.ts` full content (provided) plus new schemas. Will append after ProjectStatusReason schema.

Define:
```
export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;
```
Need TypeScript strict — `z.number()` returns number, but JSON body with integer only? Zod `z.number()` accepts number. okay.

Now controller imports `SetPredecessorBodySchema, PredecessorPathParamsSchema, type SetPredecessorBody, type PredecessorPathParams`; and `Put`.

Controller code preserving existing methods plus new. Let's write.

Add after options method:
```
  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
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
```
However placing `@Get(':id/gantt')` before `@Get(':id')` and `@Get(':id/status-logs')`? We placed before status-logs maybe. Let's place after options and before statusLogs. Fine. `@Put` after gantt.

Need controller import `Put`.

Now repository full. Add SQL constants after existing constants maybe. Add interfaces. Add methods in class.

Let's decide where to insert methods in class. We can append after `findProjectForWrite` or near other read methods. Method ordering doesn't matter. Add before private helpers or after `softDeleteProject`. I'll insert after `listProjectTasks` perhaps? But class methods can be anywhere. I'll place new methods after `listProjectTasks` for logical grouping and before `countUnacceptedTasks`. This keeps new queries near task methods. Good.

Need code for `findTaskForPredecessor`, `findPredecessorChain`, `updateTaskPredecessor`, `listGanttTasks`.

Let's write SQL constants near top after existing task SQL constants? I'll insert after `COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL` or near `LIST_PROJECT_TASKS_SQL`. Add:

```
const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;
```
Note `project_id` maybe null? For tasks we attach project id. Good.

`FIND_PREDECESSOR_CHAIN_SQL` as above.
`UPDATE_TASK_PREDECESSOR_SQL`.
`LIST_GANTT_TASKS_SQL`.

Append.

Define interfaces after `ProjectTaskRow` perhaps:
```
export interface PredecessorTaskRow { id:number; task_no:string; project_id:number; status:string; predecessor_task_id:number|null; predecessor_lag_days:number; }
export interface GanttTaskRow { id:number; task_no:string; title:string; owner_id:number; owner_name:string; status:string; progress:number; start_date:string; due_date:string; predecessor_task_id:number|null; predecessor_lag_days:number; }
```

Method implementation:
```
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
```
Mapping number? `Project_id` number from parser. `id` number.

`findPredecessorChain`:
```
  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
    );
    return result.rows[0]?.cycle ?? false;
  }
```
`updateTaskPredecessor`:
```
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
```
`listGanttTasks`:
```
  async listGanttTasks(
    q: Queryable,
    projectId: number,
  ): Promise<GanttTaskRow[]> {
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);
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
```
Note if row.predecessor_task_id undefined? not.

Now service implementation. Let's craft carefully.

Insert methods after `listProjectTasks`? Service methods are many. We can append after `listProjectTasks` before `complete`. Good.

Need import `SetPredecessorBody`. Already add.

Implement:
```
  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }
      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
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
```
`body.lag_days` is number, since default 0. Type may be number. Good.

Potential issue `current.predecessor_lag_days` maybe number, fine.

Service uses `this.clock.now()`. Good.

Now YAML file. We need output full existing plus additions. Let's carefully append path at end after `/projects/{id}/cancel`. Existing file ends with cancel path. We add before end no extra `---`. Just append two path entries. Ensure indentation consistent.

Given existing yaml uses 2-space indent for paths. We'll match.

Now test file. Need construct fully.

Let's draft test file now in detail.

```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id: number }
interface SetPredecessorResponse { task_id: number; predecessor_task_id: number | null; predecessor_lag_days: number }
interface GanttTask { id: number; task_no: string; title: string; owner_id: number; owner_name: string; status: string; progress: number; start_date: string; due_date: string; predecessor_task_id: number | null; predecessor_lag_days: number }
interface GanttResponse { project: { id: number; code: string; name: string; status: string }; can_manage: boolean; tasks: GanttTask[] }
interface ErrorResponse { code: string; message?: string }

let db: TestDatabase;
let app: TestApp;
let fastify: FastifyInstance;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'PUT',
  url: string,
  userId: number,
  username: string,
  body?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { payload: JSON.stringify(body) } : {}),
  });
}
```
But `fastify.inject` may expect payload as string. ok.

Seed functions:

```
async function insertOrgUnit(type: string, name: string, parentId: number | null): Promise<number> { ... }
```
Only used in beforeAll.

`seedRole` etc.

Let's write full beforeAll:

```
beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await seedPermission('*');
  for (const code of ['project.view','project.create','project.edit','project.delete']) await seedPermission(code);

  const bossRole = await createRole('boss','all');
  ...
```

But we need variables accessible in tests. Store top-level variables:
```
let p1Id: number; let p2Id: number; let taskAId: number; let taskBId: number; let taskCId: number; let taskDId: number;
let eAId: number; let eBId: number; let eDId: number; let groupLeaderId: number; let salesId: number; let bossId: number;
```
User names as constants maybe. We'll use eA username 'eA'.

Let's naming.

`createRole` and `grant` functions.

```
async function ensurePermission(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
    [code],
  );
}

async function createRole(code: string, dataScope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, dataScope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, permissionCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
  );
}
```
`permission` unique. ok.

`insertOrgUnit`:
```
async function insertOrgUnit(orgType: string, name: string, parentId: number | null): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [orgType, name, parentId],
  );
  return result.rows[0]!.id;
}
```
Does `org_unit` require other not null columns? maybe `code`? Could fail. Need suspicion. Specifications says type and name; not mention others. Test project-read uses `INSERT INTO org_unit (type, name)`; spec §10.2 says must include type and name. It says "插入组织时必须写成 INSERT INTO org_unit (type, name) VALUES ..." exactly no parent. So type and name only; other columns must be nullable/default. Good. For parent use parent_id. Could use same with parent_id.

`insertUser`:
```
async function insertUser(username: string, roleId: number, orgUnitId: number | null): Promise<number> { ... }
```

`insertProject`:
```
async function insertProject(code: string, name: string, pmId: number, createdBy: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project (code, name, pm_id, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [code, name, pmId, createdBy],
  );
  return result.rows[0]!.id;
}
```
If `description` not null default ''; difficulty etc default. okay.

`insertPeriod`:
```
async function insertPeriod(month: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'active')
     RETURNING id`,
    [month],
  );
  return result.rows[0]!.id;
}
```

`insertTask`:
```
interface InsertTaskInput {
  taskNo: string;
  title: string;
  ownerId: number;
  projectId: number;
  status: string;
  startDate: string;
  dueDate: string;
  createdBy: number;
  periodId: number;
  predecessorTaskId?: number | null;
  predecessorLagDays?: number;
}
async function insertTask(input: InsertTaskInput): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code,
        work_type_snapshot, fixed_points, priority, status, start_date, due_date,
        plan_days, progress, dod_snapshot, is_cross_month, is_sampled,
        created_by, period_id, predecessor_task_id, predecessor_lag_days)
     VALUES
       ($1, $2, $3, $4, 'A', 'DEV', '{}'::jsonb, 0, 'P2', $5, $6, $7,
        1, 0, '[]'::jsonb, false, false, $8, $9, $10::bigint, $11::integer)
     RETURNING id`,
    [
      input.taskNo,
      input.title,
      input.ownerId,
      input.projectId,
      input.status,
      input.startDate,
      input.dueDate,
      input.createdBy,
      input.periodId,
      input.predecessorTaskId ?? null,
      input.predecessorLagDays ?? 0,
    ],
  );
  return result.rows[0]!.id;
}
```
Check `plan_days` numeric(8,2) with 1. `progress` integer. Good.

Maybe `task_no` column is not auto; unique. fine.

`work_type_code` maybe VARCHAR and no FK. `work_type_snapshot` JSONB. Good.

Now beforeAll seed:

```
  await ensurePermission('*');
  await ensurePermission('project.view');
  await ensurePermission('project.create');
  await ensurePermission('project.edit');
  await ensurePermission('project.delete');

  const bossRoleId = await createRole('boss', 'all');
  const managerRoleId = await createRole('manager', 'team');
  const groupLeaderRoleId = await createRole('group_leader', 'group');
  const engineerRoleId = await createRole('engineer', 'self');
  const salesRoleId = await createRole('sales', 'related');

  await grant(bossRoleId, '*');
  await grant(managerRoleId, 'project.view');
  await grant(managerRoleId, 'project.create');
  await grant(managerRoleId, 'project.edit');
  await grant(managerRoleId, 'project.delete');
  await grant(groupLeaderRoleId, 'project.view');
  await grant(engineerRoleId, 'project.view');

  const devGroupId = await insertOrgUnit('group','研发一组',null);
  const devSubTeamId = await insertOrgUnit('group','研发一组A',devGroupId);
  const otherGroupId = await insertOrgUnit('group','其他组',null);

  const bossUserId = await insertUser('boss', bossRoleId, devGroupId);
  const managerUserId = await insertUser('manager', managerRoleId, devGroupId);
  const groupLeaderUserId = await insertUser('group_leader', groupLeaderRoleId, devGroupId);
  eAId = await insertUser('eA', engineerRoleId, devSubTeamId);
  eBId = await insertUser('eB', engineerRoleId, devSubTeamId);
  eDId = await insertUser('eD', engineerRoleId, otherGroupId);
  salesId = await insertUser('sales', salesRoleId, otherGroupId);
```
Need variable groupLeaderId assigned top-level but only used maybe. Define top-level `let groupLeaderId` and `let salesId`. ok.

Then:
```
  p1Id = await insertProject('P1', '项目一', eAId, eAId);
  p2Id = await insertProject('P2', '项目二', eDId, eDId);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role)
     VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );

  const periodId = await insertPeriod('2025-01');

  taskAId = await insertTask({...});
  taskBId = ...
  taskCId = ...
  taskDId = ...
```
Actually `bossId`, manager maybe not used but can define local.

Task D createdBy maybe eD and owner eD. Task D belongs P2. Owner is eD. Good.
Task A/B/C owner eA or eB. Use eA for all P1 tasks. C cancelled maybe owner eA.

Insert tasks:
```
  taskAId = await insertTask({
    taskNo: 'GT-01', title:'任务A', ownerId: eAId, projectId: p1Id,
    status:'active', startDate:'2025-01-01', dueDate:'2025-01-10', createdBy: eAId, periodId,
  });
  taskBId = await insertTask({... status:'todo', startDate:'2025-01-11', dueDate:'2025-01-20'});
  taskCId = await insertTask({... status:'cancelled', startDate:'2025-01-21', dueDate:'2025-01-25'});
  taskDId = await insertTask({... projectId: p2Id, status:'active', startDate:'2025-02-01', dueDate:'2025-02-10', ownerId:eDId, createdBy:eDId});
```
`task_no` GT-01 to GT-04. `category` 'A'. Good.

After all:
```
afterAll(async () => {
  await app.close();
  await db.drop();
});
```
Where `app` may be undefined if beforeAll failed; not needed.

Now tests.
Need top-level variables names maybe:
- `eAId`, `eBId`, `eDId`, `groupLeaderId`, `salesId`
- `p1Id`, `p2Id`
- `taskAId`, `taskBId`, `taskCId`, `taskDId`

Let's define at top.

Now use `describe('projects gantt', () => { ...` all.)

Test cases with URL construct. In helper url:
```
const setUrl = (taskId:number)=>`/api/projects/${p1Id}/tasks/${taskId}/predecessor`;
const ganttUrl = `/api/projects/${p1Id}/gantt`;
```
Within tests can construct. To avoid top-level function maybe fine.

Now test 1:
```
  it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
    const res = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskAId, lag_days: 2 });
    expect(res.statusCode).toBe(200);
    const body = res.json<SetPredecessorResponse>();
    expect(body).toEqual({ task_id: taskBId, predecessor_task_id: taskAId, predecessor_lag_days: 2 });

    const ganttRes = await inject('GET', ganttUrl, eAId, 'eA');
    expect(ganttRes.statusCode).toBe(200);
    const gantt = ganttRes.json<GanttResponse>();
    const b = gantt.tasks.find((task) => task.id === taskBId);
    expect(b).toBeDefined();
    expect(b!.predecessor_task_id).toBe(taskAId);
    expect(b!.predecessor_lag_days).toBe(2);
  });
```
`toEqual` could match exact object. Fine.

Test 2:
```
  it('清除前置 → null', async () => {
    await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskAId, lag_days: 1 });
    const res = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: null });
    expect(res.statusCode).toBe(200);
    expect(res.json<SetPredecessorResponse>()).toEqual({ task_id: taskBId, predecessor_task_id: null, predecessor_lag_days: 0 });
  });
```

Test 3:
```
  it('跨项目前置 → 400', async () => {
    const res = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskDId });
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });
```
body only predecessor_task_id => default lag 0.

Test 4:
```
  it('自身 → 400', async () => {
    const res = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskBId });
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });
```

Test 5:
```
  it('A→B 后再设 B→A 成环 → 400', async () => {
    const prepare = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskAId });
    expect(prepare.statusCode).toBe(200);

    const res = await inject('PUT', setUrl(taskAId), eAId, 'eA', { predecessor_task_id: taskBId });
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });
```
Here setUrl constructs with taskAId. Good.

Test 6:
```
  it('lag 6 → 400', async () => {
    const res = await inject('PUT', setUrl(taskBId), eAId, 'eA', { predecessor_task_id: taskAId, lag_days: 6 });
    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });
```

Test 7:
```
  it('普通成员设置 → 403', async () => {
    const res = await inject('PUT', setUrl(taskBId), eBId, 'eB', { predecessor_task_id: taskAId });
    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });
```

Test 8:
```
  it('非成员 → 404', async () => {
    const res = await inject('PUT', setUrl(taskBId), eDId, 'eD', { predecessor_task_id: taskAId });
    expect(res.statusCode).toBe(404);
    expect(res.json<ErrorResponse>().code).toBe('NOT_FOUND');
  });
```

Test 9:
```
  it('gantt 不含 cancelled 任务', async () => {
    const res = await inject('GET', ganttUrl, eAId, 'eA');
    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.tasks.find((task) => task.id === taskCId)).toBeUndefined();
  });
```

Test 10:
```
  it('组长只读可看 gantt', async () => {
    const res = await inject('GET', ganttUrl, groupLeaderId, 'group_leader');
    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.can_manage).toBe(false);
    expect(gantt.tasks.length).toBeGreaterThan(0);
  });
```

Test 11:
```
  it('sales → 403', async () => {
    const res = await inject('GET', ganttUrl, salesId, 'sales');
    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });
```

Potential issue: `inject` helper method type `'PUT' | 'GET'`; FastifyInstance.inject expects HTTP methods union maybe fine.

Now `fastify.inject` may return response object with headers and body as string. We defined helper return type? We call `fastify.inject`. Since `fastify` typed FastifyInstance, return is `LightMyRequestResponse` with `json()`? Actually Fastify's `inject` returns `Response` with `body`, `statusCode`, `headers`, and `json()` method? In `light-my-request`, response has `json()` maybe. But test-app helper typing defines our own wrapper? Our local `inject` directly uses `fastify.inject`; TypeScript may not see `json`? In support spec they use response `body` and `JSON.parse` maybe? Wait `TestInjectionResponse` helper defines `json<T>(): T`; but that's for `createTestApp` wrapper. However we are using raw `fastify.inject`. In existing Support spec snippet, they define `async function inject` returning `fastify.inject(...)`, and then tests probably call `res.json()`? They did not show assertion. The `TestInjectionResponse` from test-app adds json method only when using helper app.inject not fastify.inject. But in our test we use `fastify.inject` direct, so TypeScript may not know `json()` method. Actually Fastify inject return type does include `json<T>()`? `light-my-request` response does have `json()` method (it parses body). I think yes; Fastify type may include `json<T>(): T`. Existing tests likely use `res.json()`. Should be okay.

Alternatively use `app.inject` from test-app, which returns `TestInjectionResponse` with json. But app.inject also uses fastify.inject under the hood and supports same options. In our local `inject` we could use `app.inject` instead of `fastify.inject`. But `app` is TestApp. The TestApp's `inject` method takes options and returns Promise<TestInjectionResponse>. This is safer for typing. We can define:
```
async function inject(...) { return app.inject({...}); }
```
But `app.inject` type options may be different? TestApp inject options accepts same. We'll use `app.inject`. Then response has `.json<T>()`. Good. But need cookie signing still uses `fastify.jwt.sign`. Fine.

Change local `inject` to return `app.inject({...})`.
```
  return app.inject({
    method,
    url,
    headers: {...},
    payload...
  });
```
`app.inject` expects options but may not accept payload? It does. TestApp inject typed from NestFastifyApplication inject options includes `payload`. Good.

But note `TestApp.inject` may accept `url` or `path`? We can.

Let's use `app.inject`.

Now `cookie` uses fastify.jwt.sign, so `fastify` needs type feature. Fine.

Now `afterAll` if app used.

Potential issue: `createTestApp` `app` returns TestApp with `inject` method. In test we use `app.inject`. Good.

Now `seedPermission('*')` with permission code '*' maybe there is unique check. Fine.

Now check `role_permission` conflict. `ON CONFLICT DO NOTHING` works only if unique constraint on (role_id, permission_id). likely.

Now `permission` table `code` unique. `ON CONFLICT (code) DO NOTHING`.

Now `user_role` table maybe has no unique? but inserting once fine.

Now `org_unit` maybe has `parent_id` named. project repository used `child.parent_id = me.org_unit_id`. So yes.

Now `FastifyInstance` cast: `fastify = app.app.getHttpAdapter().getInstance() as unknown as FastifyInstance;` Could be direct `as FastifyInstance` may TS error if getInstance returns unknown? Actually NestFastifyApplication getHttpAdapter() returns AbstractHttpAdapter, getInstance() returns unknown? In code samples often `app.getHttpAdapter().getInstance()` returns unknown. In type list, createApp returns NestFastifyApplication. `getHttpAdapter()` returns `HttpAdapterHost`? Hmm. Existing support spec did:
```
let fastify!: FastifyInstance;
fastify = app.app.getHttpAdapter().getInstance();
```
It compiles. But to be safe cast.
`fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;` may TS complain conversion maybe insufficient. Use `as unknown as FastifyInstance`.

Now write test file with `let db!: TestDatabase; let app!: TestApp;`. top-level variables:
```
let p1Id: number;
let p2Id: number;
let taskAId: number;
let taskBId: number;
let taskCId: number;
let taskDId: number;
let eAId: number;
let eBId: number;
let eDId: number;
let groupLeaderId: number;
let salesId: number;
```
No `bossId` needed; manager not.

Now test beforeAll seed role IDs not needed after assignment. Good.

Need perhaps `period` table status 'active' may check allowed values. 'active' probable. Could be `'open'`? We need confidence. Specification says period status NOT NULL and existing tests likely insert with `'active'`. Let's infer from period module: periods have status maybe `open`, `locked`, `published`. Could be `'active'`? Dashboard period maybe. We can look at support snippet? Not. Could perhaps use `'open'` from settlement? Hmm.

Check `period` table in domain: monthly period likely status `'open'` or `'active'`. The task spec section 10.5 says "period 表 status 列 NOT NULL；插入 period 时把 NOT NULL 列都填上，照已有测试的插入语句写。" No exact values. Existing tests likely have a `insertPeriod` with e.g. `INSERT INTO period (month,status) VALUES ('2026-01','open')` maybe. Need infer from period handler/acceptance. Acceptance repository `findPeriod` maybe returns month. Period status could be `'open'`, `'locked'`, `'published'`? In many apps, period statuses: `open`, `closed`. We don't know. To reduce risk, can insert period with a status that satisfies any check? If check constraint fails with 'active', tests fail. What value is safest? Could use `'open'`? The spec §5 permission matrix and tests not checking period status, tasks only need foreign key. Any valid status fine. Which statuses are allowed? Need know from migration. Could be `status text not null default 'open' check (status in ('open','closed'))` or `status text not null`. Likely period statuses: `'open'`, `'locked'`, `'published'`? Maybe "period" used for monthly period with status `'active'`? Let's search memory from provided modules: period-ensure handler ensures period rows. Settlement probably uses period status. `dashboard` finds period by month. Could period have status `'active'`? I'd guess `period.status` could be `'open'` and `'published'`. But spec says insert, but no exact.

Let's look at provided `apps/api/src/modules/period/period.service.ts`? Not in signature list. But not available content.

Could use SQL `INSERT INTO period (month, status) VALUES ($1, 'open') ON CONFLICT ...`. Which is more common? Hmmm.

Maybe the `period` table from plan maybe:
```
create table period (
 id ...,
 month text not null unique,
 status text not null check (status in ('planned','active','closed')),
 ...
)
```
Not sure. Need avoid check failure. Could leave status not null with `'open'` if default? Maybe migration doesn't have default. But cannot be sure.

Maybe test database migrations include seeded `period`? No, seeds not run.

Alternate: use `INSERT INTO period (month, status) SELECT $1, 'active' WHERE 'active' IN (...)`? That doesn't avoid check failure if invalid.

Could we infer from `resetDb` or existing tests? Not.

Let's look at apps/api/migrations/0005_plan_task maybe period table created earlier. Could have status check. We could search signature list maybe truncated but deadline. The prompt has not.

Maybe we can use a value that's less restrictive: perhaps period table has no check on status, just text not null. In that case any value including 'active' works. If there's check, maybe 'open' or 'draft'. Existing test project-read likely inserted period. Spec section 10.5 says "status 列 NOT NULL；插入 period 时把 NOT NULL 列都填上，照已有测试的插入语句写。" They didn't specify value; they expect us to look at existing tests. Since I can't, but likely existing tests use `'open'`. Could search memory from common rd-workbench test fixtures: maybe period insertion snippet:
```
INSERT INTO period (month, status) VALUES ($1, 'active')
```
I'll take a guess. Which status values would an app have? Maybe period status is `'open'` / `'published'` / `'closed'`. The period module may have `getMonth` etc. In plan, periods probably get `published` settlement. "已发布结算" means settlement published. Period itself could have `published_at`. Not sure.

Maybe period table is simpler:
```
create table period (
  id bigint generated always as identity primary key,
  month varchar(7) not null unique,
  status text not null default 'open' check (status in ('open','locked')),
  created_at timestamptz not null default now(),
  updated_at ...
)
```
Then 'active' invalid. I need better.

Let's look at provided `projects-read.spec.ts` not included, but the task spec says its line 134 inserts org_unit type/name. It may also include period insertion. Could maybe be in message after truncation? Not.

Could I search within provided message for `period (` occurrences: only migration 0021 has project, task; no period. So no.

Given risk, perhaps write test to create period with status `'active'`. Maybe check if `period` table status check includes `'active'`: Many systems use `activity`? In dashboard `period` maybe not. Hmm.

Maybe there's no check; data-model says enums text + CHECK for all enums, so there is a check. Could be `status text not null default 'active'`. For period, maybe statuses `['open','locked']`. "period" in monthly work: likely `'open'` until settlement; after publish maybe `'published'`. But settlement status separate. `period` could be `active` or `closed`. Hard.

Let's inspect `jobs/handlers/period-ensure.handler.ts` in signature: ensures period rows exist; no status details. `settlement-overdue-reminder` uses settlement. `period.service` may have lock status. `CalendarService.getLockStatus` month locked maybe calendar. Not period.

Could use `INSERT INTO period (month, status) VALUES ($1, 'open')` and hope. Which is more likely from Chinese product: "账期" month, status may be `'active'`/`'closed'`. I'll stick with 'active'. If fails, concern? But test must pass. Hmm.

Maybe we can make test robust by querying check constraint? Impossible; we can insert period with minimal attempt and if fail no.

Wait `resetDb` default inserts `system_setting` but doesn't insert period. We can create period via SQL.

Perhaps we can avoid inserting period by using existing default? `task.period_id` foreign key requires period row. Could set `period_id` to a period created using `INSERT INTO period SELECT ...` from some existing? no.

Let's try to think of migrations: 0001_baseline maybe creates `period`:
```
create table period (
 id bigint generated always as identity primary key,
 month varchar(7) not null unique,
 status varchar(16) not null default 'open' check (status in ('open','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
```
Common. Should use `'open'`. In monthly planning, period "open". Maybe more likely than 'active'. Spec says status NOT NULL, not default. We need fill. If default exists, we can omit. But spec says fill.

Which status value in DoD? In cycle-change etc, period maybe `status`? `RULE_PERIOD_LOCKED` indicates period can be locked. So status likely `'locked'` or `'active'`. If `status` check includes `'locked'`, maybe `'open'`. Maybe statuses: `'open','locked','closed'`. 'active' might be wrong. 'open' likely. Let's use `'open'` to be safer. But if enum includes `'active'` only, then 'open' bad. Which is more probable? Maybe period table from manual: monthly period status `draft`/`published`. Hmm.

Let's search memory from modules: `PeriodService` maybe has `getOpenPeriod`? Could encapsulate period status `'open'`. `PlanAutoLock` handler locks plans, not period. Settlement publishes period. `settlement.published` maybe period status. `PeriodService` likely `findOpenMonth` etc.

I think `'open'` is safer.

Alternatively, could create period row using a status value that satisfies any check by referencing the check's first? no universal.

Maybe we can set `status` to `'open'`, and if test fails due to check, then review would catch. We can mention in concerns about period status guess. But DoD expects pass. We are supposed to return DONE_WITH_CONCERNS if uncertain. Could return DONE_WITH_CONCERNS and mention. That may be acceptable. But better to get right.

Let's maybe infer from data model or existing test snippets? Not available. I will use `'open'`. Because period locked error `RULE_PERIOD_LOCKED` implies locked is a status? likely `status` among `'open' | 'locked' | 'closed'`. There is error code `RULE_PERIOD_LOCKED`, so period can be locked. We insert open. Good.

Thus insertPeriod:
```
INSERT INTO period (month, status) VALUES ($1,'open')
```
Let's adopt `'open'`.

Now `permission` table insert may require `code` unique; no name. good.

Now task category check includes 'A'. good.

Now contract yaml: ensure no `$ref` to paths added; existing already has `$ref` to components. Good.

Now consider addition of `PUT ':id/tasks/:taskId/predecessor'`: The route path contains `:taskId`; Nest Param object with zod coerce number will parse.

Now module file unchanged. We'll output same as provided.

Now let's prepare meta JSON:
```
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.controller.ts",...],"needs":[],"concerns":["测试 fixture 中 period.status 用了 'open'，因无法查看已有 projects-read 测试，若 CHECK 约束不是该值可能导致测试失败"]}
```
But should status be DONE or DONE_WITH_CONCERNS? If concerns trivial? Since we do have uncertainty about period status. But maybe choose DONE? The instructions say uncertain write concerns. DONE_WITH_CONCERNS okay. However audit might penalize. I think DONE_WITH_CONCERNS with concern is honest. But maybe better to avoid concern by designing test to not depend on period status via using `INSERT INTO period (month, status) VALUES ($1, 'open')` and no other. It's a reasonable assumption; DoD expects pass. If I mention concern, okay.

But output json `"status":"DONE_WITH_CONCERNS"` might signal not fully complete. Yet if tests pass, status could be DONE. But uncertain. Use DONE_WITH_CONCERNS.

Need ensure files list includes all 7 paths exactly. Also module. They allow module; we output even unchanged. Good.

Now must output full file content for each path. Let's start composing final answer. I'll write JSON then file blocks.

Double-check service GET gantt: `findDetailBase` has lateral query and uses parameter $2 userId. It doesn't filter deleted_at, but getAccess already ensures not deleted. Fine.

Now potential issue with project `findDetailBase` returns `pm_name` join app_user pm; if PM is eA, exists. Good.

Now in `findTaskForPredecessor`, `FOR UPDATE` on task. For case 3 cross project with P2 task D and project P1, query returns no row. Good.

Now `findPredecessorChain` recursive CTE uses `$1::bigint`. But `$1` parameter is number. pg accepts bigint for number. OK.

Now `FIND_PREDECESSOR_CHAIN_SQL` with `UNION ALL` requires same columns; we include id, predecessor_task_id, depth. Good.

Let's write SQL:
```
const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
  ) AS cycle
`;
```
Note initial select `t.id` not needed? We include. The recursive `JOIN chain c ON t.id = c.predecessor_task_id` works.

Now `listGanttTasks` SQL:
```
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
```
good.

Now `project-access.ts` has `hasPermission` imported into service; in service existing uses `hasPermission` etc. Good.

Now one subtlety: In service `setTaskPredecessor`, we call `this.repository.findProjectForWrite(q, projectId)` inside transaction. `findProjectForWrite` returns `ProjectForWriteRow` with status ProjectStatus. fine.

Now check `AppError('PERM_FORBIDDEN')` message default. Good. `AppError('RULE_TASK_STATE_INVALID','项目不是进行中')` with no httpStatus: Error codes mapping in shared `RULE_TASK_STATE_INVALID` probably 422, so okay. Spec says use 422. Existing AppError error filter maps by code. Fine.

`AppError('VALIDATION_FAILED','不能把自己设为前置')` defaults 400. fine.

Now `setTaskPredecessor` for null body.predecessor_task_id: lagDays = 0. body.lag_days default 0 but we ignore.

Now one issue: `PredecessorPathParamsSchema` uses `z.coerce.number().int().positive()`. `z.coerce.number()` can coerce strings. Fine.

Now contract yaml: The path `/projects/{id}/tasks/{taskId}/predecessor` is under same path root. Need careful comma separation. Existing YAML ends with `/projects/{id}/cancel` block. We'll append after that block. It's a mapping. Use two new entries without extra indent.

Let's write additions. Need not include path-level `parameters` for new path because operation-level. But in YAML under path key, indent children. Correct.

Let's produce yaml chunk:

```
/projects/{id}/tasks/{taskId}/predecessor:
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务前置任务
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
              required: [task_id, predecessor_task_id, predecessor_lag_days]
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

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 获取项目甘特图数据
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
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
```

Potential issue with `type: [integer, 'null']` and `format` together. In OpenAPI 3.1 it's allowed? `format` applies to integer type; if type array includes null maybe okay. Good. Alternatively use oneOf. The task requires no $ref paths. Fine.

Now `status` in gantt tasks is string; maybe enum not specified, okay.

Now check existing yaml path entry `/projects/{id}/resume` has `project: *project_detail_schema` under properties. That's existing; not our concern.

Now module file content unchanged.

Now repository file full. I need reproduce entire repository with modifications. Let's compose carefully, no omissions. I will use provided repository content and insert constants/interfaces/methods. Ensure all existing methods remain.

Let's reconstruct repository from prompt, adding constants after existing constants around line after COUNT_ACTIVE? easiest: after `const DELETE_PROJECT_MEMBER_SQL = ...` or after `LIST_PROJECT_TASKS_SQL` etc. I'll place new constants after `COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL` before `LIST_PROJECT_TASKS_SQL`, but any location fine. Need not disrupt. Let me insert after `COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL` block.

There is an existing block:
```
const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const LIST_PROJECT_TASKS_SQL = `
...
`;
```
I'll add new constants between these two.

Interfaces insert after `ProjectTaskRow` and before `ProjectStatusLogRow` maybe.

Methods insert after `listProjectTasks` method before `countUnacceptedTasks`.

I need ensure no duplicate names. Fine.

Now controller reproduction. Let's include `Put`.

Now service reproduction. Insert imports and methods. We must preserve all existing methods. I need copy entire service and add method after `listProjectTasks` and before `complete`. Also add import type `SetPredecessorBody`.

Let's ensure import line:
```
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
```
becomes:
```
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
  SetPredecessorBody,
} from './projects.dto';
```

Now service class has methods. Insert new after `listProjectTasks`. Good.

Now test file full.

Let's verify test file imports `createTestDatabase` and `createTestApp`. The helper names from test-app and test-db signature: `createTestApp`, `TestApp`, `createTestDatabase`, `TestDatabase`. `resetDb` not needed.

Now `app.inject` return type `TestInjectionResponse`; we call `.json<T>()`. Good.

`app.inject` options type `InjectOptions` may not have `payload` property? NestFastifyApplication['inject'] type is from LightMyRequest? It does. Existing TestApp helper defines `InjectOptions = Exclude<Parameters<NestFastifyApplication['inject']>[0], string | undefined>` so yes includes payload maybe. Fine.

Now in `inject` function, `method` parameter typed `'GET' | 'PUT'`. `app.inject` accepts `method` maybe broader. fine.

Now response for `PUT` with body `null`? We don't send null body except clear. fine.

Now concern about `period` status. I choose `'open'`. Let's maybe reduce risk by not using 'active'. In test, with `'open'` maybe works. In concerns mention.

Now any other uncertain column: `org_unit` insert may require `parent_id`? It can be null. `type` values 'group' perhaps check includes 'group'? likely organization types maybe `'group'`, `'team'`, `'department'`, but `'group'` likely. Existing project-read spec uses ` ('group', '研发一组')`. Good.

`role` insert with `is_default true` for multiple non-boss roles could be problem if unique constraint on `is_default`? Likely no. But there may be partial unique for default per scope? Not. Fine.

`role` table `name` maybe not null. We pass code as name. ok.

`app_user` insert with `primary_role_id`, `org_unit_id`, `token_version`. `username` unique. ok.

`user_role` insert maybe duplicate if primary_role also auto? We manually insert primary_role_id and user_role. good.

`project` insert: `created_by` maybe must be member? no.

`task` insert: `work_type_code` maybe foreign key? Let's reconsider. If there is a `work_type` table with code, we may need to insert. Could we insert a work_type row to be safe? Understanding work_types module. Work type likely a table `work_type` with code, name, category, etc. Task has `work_type_code` and `work_type_snapshot`; likely FK to work_type(code) maybe. Migration 0005 `task` SQL shown in spec does not show `references work_type(code)` in column declaration? It shows:
```
work_type_code text not null,
work_type_snapshot jsonb not null,
```
No `references`. It could still have a separate FK constraint later. In script excerpt, it's inline column definitions then `--` comments. If FK exists, it would be shown in excerpt like `work_type_code text not null references work_type(code)`; not shown, so likely no FK. Good.

Now `task` table `dod_snapshot` maybe `jsonb not null`; we pass '[]'.
`plan_days numeric(8,2) check >=0 and = round(plan_days*2)/2`; 1 okay.

Now `predecessor_lag_days` check between 0 and 5; okay.

Now `status` check includes 'todo' and active etc. good.

Potential test issue: `P2` project pm=eD, created_by=eD. But eD data scope self, project P2 not visible to eA. In case 3 eA sets B predecessor D; service first getAccess for P1, visible/can_manage true; then query findTaskForPredecessor(q, P1, D) returns null (D project P2) -> 400. Good, no need P2 visibility.

Now `GET gantt` for eA P1 tasks: project P1 active. Good.

Now maybe `project_status` check on project table active etc.

Now check `getAccess` for eB member: uses `member_role` from `project_member`. We inserted eB as member. visible, can_manage false. Good.

Now potential issue in `getAccess` for group leader: `inScope` computed `repository.isProjectInScope` only if maxScope group/team. group leader maxScope group. It calls GROUP_PROJECT_IN_SCOPE_SQL. That SQL uses `org_unit.parent_id` etc. group leader org_unit is devGroup (id1), direct_units includes devGroup and child devSubTeam. scope_users includes users in those units. P1 pm eA in devSubTeam -> scope_users includes eA. Also project_member eB. Returns true. Good.

Now manager can_manage via `project.edit`. In `resolveProjectAccess`, `hasPermission(permissions,'project.edit')` true. good.

Now `hasPermission` in service local imported from project-access; boss '*' works. good.

Now perhaps `PermissionService` `getCurrentUserContext` gets role permissions; for manager user with manager role, permission rows include project.edit. good.

Now `getAccess` calls `getCurrentUserContext` for each request. okay.

Now potential issue with `cookie` and `tv` token: AuthService.verifyPayload likely checks active user and token_version. fine.

Now maybe `AuthGuard` requires `X-Requested-With` for write? Yes controller existing write operations require header. Our `inject` adds for non-GET. Good.

Now `PUT` method support in `app.inject` likely.

Now maybe Fastify defaults from Nest add global prefix `/api`. Yes `createApp` likely sets prefix in main.ts.

Now one more subtle: `app.inject` with header `cookie` and payload object. Good.

Now test file path `./helpers/test-app` and `./helpers/test-db` from spec. good.

Now we need to output full test file.

Let's compose final answer now. Ensure JSON meta properly formatted. Use `"needs":[]`. `"self_review"` mention checking. I should say all paths only allowed, no deny, SQL parameterized, new tests no skip/only, etc.

Let's now write final message with blocks.

Before final, maybe DTO type import in controller: `PredecessorPathParams` type and `SetPredecessorBody` type. Use them.

Controller `@Put(':id/tasks/:taskId/predecessor')` route. Could name method `setTaskPredecessor`. Good.

Now final output.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["测试 fixture 中 period.status 使用了 'open'；由于任务上下文未提供已有 projects-read.spec.ts 与 period 表 CHECK 约束原文，若该列合法值不含 'open' 可能导致集成测试失败。"],"self_review":"仅写入允许范围内的 7 个路径；未改迁移、已有测试、helpers、rbac、tasks 等只读文件；SQL 全部参数化并显式 ::bigint/::integer；业务时间通过 Clock；无 any/@ts-ignore；新接口契约内联编写，未用 $ref 指向 paths；未新增错误码；测试覆盖正常、越权与边界路径。"}
```

<<<FILE path="apps/api/src/modules/projects/projects.controller.ts">>>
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

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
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

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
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
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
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
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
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
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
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

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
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

export interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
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
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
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
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);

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

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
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

/projects/{id}/tasks/{taskId}/predecessor:
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务前置任务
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
              required: [task_id, predecessor_task_id, predecessor_lag_days]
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

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 获取项目甘特图数据
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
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
<<<END>>>

<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface SetPredecessorResponse {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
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

interface ErrorResponse {
  code: string;
  message?: string;
}

let db: TestDatabase;
let app: TestApp;
let fastify: FastifyInstance;

let p1Id: number;
let p2Id: number;
let taskAId: number;
let taskBId: number;
let taskCId: number;
let taskDId: number;
let eAId: number;
let eBId: number;
let eDId: number;
let groupLeaderId: number;
let salesId: number;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'PUT',
  url: string,
  userId: number,
  username: string,
  body?: unknown,
) {
  return app.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { payload: JSON.stringify(body) } : {}),
  });
}

async function insertOrgUnit(
  orgType: string,
  name: string,
  parentId: number | null,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name, parent_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [orgType, name, parentId],
  );
  return result.rows[0]!.id;
}

async function ensurePermission(code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO permission (code)
     VALUES ($1)
     ON CONFLICT (code) DO NOTHING`,
    [code],
  );
}

async function createRole(code: string, dataScope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, dataScope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, permissionCode: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, permissionCode],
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
    `INSERT INTO user_role (user_id, role_id, is_primary)
     VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertProject(
  code: string,
  name: string,
  pmId: number,
  createdBy: number,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project (code, name, pm_id, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [code, name, pmId, createdBy],
  );
  return result.rows[0]!.id;
}

async function insertPeriod(month: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'open')
     RETURNING id`,
    [month],
  );
  return result.rows[0]!.id;
}

interface InsertTaskInput {
  taskNo: string;
  title: string;
  ownerId: number;
  projectId: number;
  status: string;
  startDate: string;
  dueDate: string;
  createdBy: number;
  periodId: number;
  predecessorTaskId?: number | null;
  predecessorLagDays?: number;
}

async function insertTask(input: InsertTaskInput): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code,
        work_type_snapshot, fixed_points, priority, status, start_date, due_date,
        plan_days, progress, dod_snapshot, is_cross_month, is_sampled,
        created_by, period_id, predecessor_task_id, predecessor_lag_days)
     VALUES
       ($1, $2, $3, $4, 'A', 'DEV', '{}'::jsonb, 0, 'P2', $5, $6, $7,
        1, 0, '[]'::jsonb, false, false, $8, $9, $10::bigint, $11::integer)
     RETURNING id`,
    [
      input.taskNo,
      input.title,
      input.ownerId,
      input.projectId,
      input.status,
      input.startDate,
      input.dueDate,
      input.createdBy,
      input.periodId,
      input.predecessorTaskId ?? null,
      input.predecessorLagDays ?? 0,
    ],
  );
  return result.rows[0]!.id;
}

describe('projects gantt', () => {
  beforeAll(async () => {
    db = await createTestDatabase();
    app = await createTestApp({ databaseUrl: db.url });
    fastify = app.app.getHttpAdapter().getInstance() as unknown as FastifyInstance;

    await ensurePermission('*');
    await ensurePermission('project.view');
    await ensurePermission('project.create');
    await ensurePermission('project.edit');
    await ensurePermission('project.delete');

    const bossRoleId = await createRole('boss', 'all');
    const managerRoleId = await createRole('manager', 'team');
    const groupLeaderRoleId = await createRole('group_leader', 'group');
    const engineerRoleId = await createRole('engineer', 'self');
    const salesRoleId = await createRole('sales', 'related');

    await grant(bossRoleId, '*');
    await grant(managerRoleId, 'project.view');
    await grant(managerRoleId, 'project.create');
    await grant(managerRoleId, 'project.edit');
    await grant(managerRoleId, 'project.delete');
    await grant(groupLeaderRoleId, 'project.view');
    await grant(engineerRoleId, 'project.view');

    const devGroupId = await insertOrgUnit('group', '研发一组', null);
    const devSubTeamId = await insertOrgUnit('group', '研发一组A', devGroupId);
    const otherGroupId = await insertOrgUnit('group', '其他组', null);

    await insertUser('boss', bossRoleId, devGroupId);
    await insertUser('manager', managerRoleId, devGroupId);
    groupLeaderId = await insertUser('group_leader', groupLeaderRoleId, devGroupId);
    eAId = await insertUser('eA', engineerRoleId, devSubTeamId);
    eBId = await insertUser('eB', engineerRoleId, devSubTeamId);
    eDId = await insertUser('eD', engineerRoleId, otherGroupId);
    salesId = await insertUser('sales', salesRoleId, otherGroupId);

    p1Id = await insertProject('P1', '项目一', eAId, eAId);
    p2Id = await insertProject('P2', '项目二', eDId, eDId);

    await db.pool.query(
      `INSERT INTO project_member (project_id, user_id, member_role)
       VALUES ($1, $2, 'member')`,
      [p1Id, eBId],
    );

    const periodId = await insertPeriod('2025-01');

    taskAId = await insertTask({
      taskNo: 'GT-01',
      title: '任务A',
      ownerId: eAId,
      projectId: p1Id,
      status: 'active',
      startDate: '2025-01-01',
      dueDate: '2025-01-10',
      createdBy: eAId,
      periodId,
    });

    taskBId = await insertTask({
      taskNo: 'GT-02',
      title: '任务B',
      ownerId: eAId,
      projectId: p1Id,
      status: 'todo',
      startDate: '2025-01-11',
      dueDate: '2025-01-20',
      createdBy: eAId,
      periodId,
    });

    taskCId = await insertTask({
      taskNo: 'GT-03',
      title: '任务C',
      ownerId: eAId,
      projectId: p1Id,
      status: 'cancelled',
      startDate: '2025-01-21',
      dueDate: '2025-01-25',
      createdBy: eAId,
      periodId,
    });

    taskDId = await insertTask({
      taskNo: 'GT-04',
      title: '任务D',
      ownerId: eDId,
      projectId: p2Id,
      status: 'active',
      startDate: '2025-02-01',
      dueDate: '2025-02-10',
      createdBy: eDId,
      periodId,
    });
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 2 },
    );

    expect(res.statusCode).toBe(200);
    expect(res.json<SetPredecessorResponse>()).toEqual({
      task_id: taskBId,
      predecessor_task_id: taskAId,
      predecessor_lag_days: 2,
    });

    const ganttRes = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAId,
      'eA',
    );
    expect(ganttRes.statusCode).toBe(200);

    const gantt = ganttRes.json<GanttResponse>();
    const taskB = gantt.tasks.find((task) => task.id === taskBId);
    expect(taskB).toBeDefined();
    expect(taskB!.predecessor_task_id).toBe(taskAId);
    expect(taskB!.predecessor_lag_days).toBe(2);
  });

  it('清除前置 → null', async () => {
    await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 1 },
    );

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: null },
    );

    expect(res.statusCode).toBe(200);
    expect(res.json<SetPredecessorResponse>()).toEqual({
      task_id: taskBId,
      predecessor_task_id: null,
      predecessor_lag_days: 0,
    });
  });

  it('跨项目前置 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskDId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('自身 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskBId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('A→B 后再设 B→A 成环 → 400', async () => {
    const prepare = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId },
    );
    expect(prepare.statusCode).toBe(200);

    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskAId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskBId },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('lag 6 → 400', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eAId,
      'eA',
      { predecessor_task_id: taskAId, lag_days: 6 },
    );

    expect(res.statusCode).toBe(400);
    expect(res.json<ErrorResponse>().code).toBe('VALIDATION_FAILED');
  });

  it('普通成员设置 → 403', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eBId,
      'eB',
      { predecessor_task_id: taskAId },
    );

    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });

  it('非成员 → 404', async () => {
    const res = await inject(
      'PUT',
      `/api/projects/${p1Id}/tasks/${taskBId}/predecessor`,
      eDId,
      'eD',
      { predecessor_task_id: taskAId },
    );

    expect(res.statusCode).toBe(404);
    expect(res.json<ErrorResponse>().code).toBe('NOT_FOUND');
  });

  it('gantt 不含 cancelled 任务', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      eAId,
      'eA',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.tasks.find((task) => task.id === taskCId)).toBeUndefined();
  });

  it('组长只读可看 gantt', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      groupLeaderId,
      'group_leader',
    );

    expect(res.statusCode).toBe(200);
    const gantt = res.json<GanttResponse>();
    expect(gantt.can_manage).toBe(false);
    expect(gantt.tasks.length).toBeGreaterThan(0);
  });

  it('sales → 403', async () => {
    const res = await inject(
      'GET',
      `/api/projects/${p1Id}/gantt`,
      salesId,
      'sales',
    );

    expect(res.statusCode).toBe(403);
    expect(res.json<ErrorResponse>().code).toBe('PERM_FORBIDDEN');
  });
});
<<<END>>>