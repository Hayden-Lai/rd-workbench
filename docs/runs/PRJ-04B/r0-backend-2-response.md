# PRJ-04B 第 0 轮 backend 原始回复（2026-12-15 19:58:16 北京时间）

<details><summary>思考过程</summary>

我们需要输出任务 PRJ-04B 的实现。这是个大任务，需要仔细理解现有代码，然后输出允许范围内的文件完整内容。

我们需要修改：
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- apps/api/src/modules/projects/projects.module.ts (如果必要，但规格说若已导入 AuditModule 则不动，现有已导入，不需改？但要求输出文件列表包含 projects.module.ts 可写，但我们可能不需要改。不过任务卡说可写，但规格说若已导入 AuditModule 则不动。现有 module 已导入 AuditModule，因而不需改。但最终输出需要列出文件，如果不改可以不输出？输出格式要求每个文件一个块，我们需要输出所有“写了哪些路径”。如果没写就不需要。但任务卡可写范围包括 module，我们可能不改。但注意“不改动任务卡以外的接口路径”，我们可以不改 module。但是为了满足用户期待的文件列表，也许输出 module 但如果不变就不要写。实际上如果没改，就不应输出。不过最终元信息 files 只需列出实际写的。我们可以在需要时保持不变？但注意“每个文件一个块，整文件内容”，这意味着我们输出哪些文件是改动过的。如果 module 不变，不需要输出。但规格要求 DoD: 第13条“projects.module.ts：若已导入 AuditModule 则不动”。现有已导入，因此不动。所以不输出该文件。

需要添加 4 个 repository 方法、2 个 service 方法、2 个 controller 路由、DTO 两个 schema、契约、测试文件。

必须严格按照规格和签名清单。还要注意测试文件只能可写 apps/api/test/projects-gantt.spec.ts，不得修改 helpers 等。

我们需要仔细设计 SQL，确保参数化、类型安全、同一参数不用于不同类型位置。

先分析现有代码。

projects.controller.ts：已经存在。需要添加 @Put(':id/tasks/:taskId/predecessor') 和 @Get(':id/gantt')，并注意路由顺序：静态路由先于参数路由。但现有已经有 @Get(':id/status-logs')、@Get(':id')、@Get('member-options')、@Get('options')。新加 @Get(':id/gantt') 应该放在 @Get(':id') 之前吗？参数路由 ':id' 会匹配 'gantt'? 实际上路径 '/projects/1/gantt' 有两段，@Get(':id') 是单段，不冲突。但放哪里都行。最好放在 @Get(':id/tasks') 后面或前。但需注意已有的 @Get(':id/tasks') 是参数路由，新加 @Get(':id/gantt') 也是参数路由，与 @Get(':id') 不冲突。若放在 @Get(':id') 前可能 okay。但 static route 'task'? 无。我们可以把 @Get(':id/gantt') 放在 @Get(':id/status-logs') 后。注意 Nest 路由匹配按声明顺序，但 ':id' 只有一段，不会冲突。

另外 PUT 方法需要导入 Put from @nestjs/common。当前 controller 导入没有 Put，需要添加。

DTO：需要添加 SetPredecessorBodySchema 和 PredecessorPathParamsSchema。注意现有 ProjectMemberPathParamsSchema 使用 id, userId 参数。我们新路径参数为 id, taskId。PredecessorPathParamsSchema 定义为 z.object({ id: z.coerce.number().int().positive(), taskId: z.coerce.number().int().positive() })。

SetPredecessorBodySchema:
- predecessor_task_id: z.union([z.number().int().positive(), z.null()]) 且必填。但 z.number() 不接受 null；需要 `.nullable()`，或者 union。规格：正整数或 null 必填。我们可以 `predecessor_task_id: z.union([z.number().int().positive(), z.null()])`。注意 union 默认可选顺序，没问题。
- lag_days: z.number().int().min(0).max(5).optional().default(0). 但注意如果 body 可能有 undefined? Optional default 0。

Service：需要添加方法 setTaskPredecessor 和 getGantt。

setTaskPredecessor(actor, projectId, taskId, body)。实际 controller 可能需要传 dto? 我们在 controller 解析后调用 service，service 接收参数。现有 service 主要用 actor: Actor，id，body。我们可以在 service 定义 setTaskPredecessor(actor, projectId, taskId, dto: {predecessor_task_id: number | null; lag_days: number})。注意 DTO 类型名为 SetPredecessorBody。我们 import type SetPredecessorBody from './projects.dto'。

getGantt(actor, projectId)。

Service 需要调用 repository 新方法。必须仔细实现业务规则顺序和事务。

我们先规划 repository 新方法：

1. `findTaskForPredecessor(q, projectId, taskId): Promise<{id: number; project_id: number; predecessor_task_id: number | null; predecessor_lag_days: number} | null>` 或者只需任务存在且项目状态检查。规格要求先 getAccess，然后检查项目状态，再检查任务归属。所以我们可能需要一个查询项目状态的方法？规格中的 repository 方法名只有 `findTaskForPredecessor`、`findPredecessorChain`、`updateTaskPredecessor`、`listGanttTasks`。没有专门查询项目状态的方法。但 service 中需要项目 status。我们可以在 `findTaskForPredecessor` 里同时返回项目状态和 task 的相关信息？或者用现有 `findProjectForWrite` 方法？现有 `findProjectForWrite` 返回 ProjectForWriteRow，包含 status、pm_id 等。但它是 FOR UPDATE，可能合适用于设置前置的事务内。但业务规则要求项目状态必须 active。我们可以在 service 中先调用 repository.findProjectForWrite(q, projectId) 获取项目状态，但要保证是当前项目且非软删？但实际上 getAccess 已检查可见性，但项目可能已软删，getAccess 会返回不 visible。我们的事务中需要锁定项目防止并发状态变化。使用 findProjectForWrite 是合理的，它会 SELECT ... FOR UPDATE，返回项目状态。但它只返回部分字段，包含 status。我们可以利用它。它不在不让改的文件里，是 repository 已有方法。我们可以在 service 事务中调用 `const project = await this.repository.findProjectForWrite(q, projectId);` 然后检查 status === 'active'。这符合规格？规格说 repository 4 个新方法，但没说不能用现有方法。这没问题。也可以把项目状态查询整合到 findTaskForPredecessor 内。不过 findTaskForPredecessor 我们应该让它返回任务行包含项目 id，然后 service 再调用 findProjectForWrite。为了清晰，使用 findProjectForWrite 即可。

但是注意 getAccess 是在事务外进行的，事务内再次检查项目状态需要锁定。我们可以在事务中：
- `await this.db.tx(async (q) => { ... })`
- 先通过 `findProjectForWrite` 获取项目状态并锁定。
- 然后检查项目 status active，若不是 422。
- 然后调用 `findTaskForPredecessor(q, projectId, taskId)` 获取任务当前信息，若不存在或 project_id 不匹配 -> 404。
- 然后根据 body 决定设定/清除。
- 对于设置，需要检查 self、前置任务有效、成环。
- 更新。
- 审计。

但注意 getAccess 需要在事务外，且 getAccess 内部会查询数据库。如果项目被删除，getAccess 返回不可见；若 getAccess 时可见，进入事务后可能被删除，findProjectForWrite 会返回 null（因为软删？findProjectForWrite 查询条件只有 id，没有 deleted_at IS NULL，可能返回软删的行？现有 findProjectForWrite SQL 是 `SELECT ... FROM project WHERE id = $1 FOR UPDATE`，不排除 deleted_at。软删项目会有 deleted_at 非 null，但 status 可能仍然是 active? 在 remove 中是 softDelete 设置 deleted_at 但 status 不变。这可能导致问题：getAccess 会检查 deleted_at 非 null 返回不可见，所以不会进入。但若并发删除，可能在 getAccess 后发生。若我们在事务内用 findProjectForWrite 得到一行 deleted_at 非 null? findProjectForWrite 不检查 deleted_at，所以仍能查到。但我们最好在检查项目状态时同时检查 deleted_at IS NULL，否则并发删除后仍可能操作。规格中只要求 getAccess 可见，但事务内应重新检查项目存在性且未删除。我们可以在 findProjectForWrite 中加入 deleted_at IS NULL? 但这是已有方法，修改可能影响已有行为。不过已有调用点在哪里？search：findProjectForWrite 用于 addMember、removeMember、complete、reopen、pause、resume、cancel、update。这些方法都在事务前调用了 getAccess，所以它们也可能面临并发删除问题，但这不是本任务的事。不过为了保持一致，我们可以在 service 事务内调用 findProjectForWrite 后，再检查 `project.deleted_at`? 但 findProjectForWrite 返回类型里没有 deleted_at 字段。返回接口 ProjectForWriteRow 目前有 id,name,description,difficulty,priority,status,pm_id,deliverables,paused_at，没有 deleted_at。SQL 也没有选择 deleted_at。因此无法检查。我们可以调用 `findProjectForWrite` 后，再使用 repository 的一个新方法？但规格不允许加太多方法？其实我们可以修改 findProjectForWrite SQL 增加 deleted_at 字段并返回类型添加 deleted_at?: Date | null。但这会影响已有调用？不破坏，只是增加字段。但不可修改已有测试，但增加字段不会破坏。然而规格说“不改动任务卡以外接口行为”，修改 repository 已有方法可能算超出？但可接受，我们本来就在 repository 文件，可以增强。但可能不需要，因为 getAccess 已经可见，软删后并发概率低，而且 approve 审核不一定检查这个。不过为了严格，我会在 findTaskForPredecessor 里把项目的 deleted_at 和 status 一起取？但我们 new methods 只能 4 个。实际上 `findTaskForPredecessor` 可以返回任务行并 join project 获取 status, deleted_at。这样我们一路查询即可，无需 findProjectForWrite。这符合方法名 findTaskForPredecessor 的用途。我们设计这个方法返回：
```
interface PredecessorTaskRow {
  task_id: number;
  project_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
  project_status: string;
  project_deleted_at: Date | null;
}
```
然后 service 在事务中调用它，如果 null 或 project_id != projectId 或 project_deleted_at 非 null -> 404；然后检查 project_status active -> 422。这样就避免了使用 findProjectForWrite。对于并发，我们需要 FOR UPDATE 锁住任务行，锁定项目？我们只需锁定任务行和项目行？但项目状态可能被并发修改，例如另一个请求暂停项目。为了安全，我们可以在查询项目状态时也 FOR UPDATE 项目行。所以 findTaskForPredecessor 的 SQL 可以：
```
SELECT t.id AS task_id, t.project_id, t.predecessor_task_id, t.predecessor_lag_days,
       p.status AS project_status, p.deleted_at AS project_deleted_at
  FROM task t
  JOIN project p ON p.id = t.project_id
 WHERE t.id = $1
   AND t.project_id = $2
 FOR UPDATE OF t, p
```
但这会锁定两行，没问题。注意参数类型：$1 用于 t.id (bigint), $2 用于 t.project_id (bigint)，两个都是 bigint，没问题。但同一个 $n 只用一次。我们使用两个参数可以。

但是 SQL FOR UPDATE OF t, p 可以在 PostgreSQL 中锁定多行吗？我记不太清，可能 FOR UPDATE OF table_name 一次只能指定一个表？实际上可以 `FOR UPDATE OF tbl1, tbl2`。是的。

这样 findTaskForPredecessor 返回我们在设置前置时需要的信息。

2. `findPredecessorChain(q, predecessorTaskId, taskId): Promise<boolean>` 或返回深度？规格要求成环检查沿链走，链长上限 60。可以用递归 CTE 查询从 predecessorTaskId 开始向上直到 null，检查是否包含 taskId，以及计数？规格算法：从 predecessorId 开始沿链向上，若遇到当前任务即成环；链长上限 60 防止死循环。推荐 SQL：
```
WITH RECURSIVE chain AS (
  SELECT predecessor_task_id
    FROM task
   WHERE id = $1
  UNION ALL
  SELECT t.predecessor_task_id
    FROM task t
    JOIN chain c ON t.id = c.predecessor_task_id
   WHERE c.predecessor_task_id IS NOT NULL
)
SELECT count(*)::int AS depth
  FROM chain
 WHERE predecessor_task_id = $2
```
如果 depth > 0 则成环。但该 SQL 本身会无限递归吗？因为我们从 predecessorId 开始，链结束于 predecessor_task_id 为 null。如果数据中有环，递归 CTE 会无限循环？PostgreSQL 的 recursive CTE 默认会检测循环并报错？实际上 UNION ALL 递归不会自动检测循环，会无限循环或达到某个限制？PostgreSQL 会报错？应该有 recursion_depth 限制？但可能不会。我们可以在递归中加入 depth 列并终止条件 depth < 60 防止无穷。规格说链长上限 60，防御性截断避免死循环。所以 SQL 可以：
```
WITH RECURSIVE chain AS (
  SELECT predecessor_task_id, 1 AS depth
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
  SELECT 1 FROM chain WHERE predecessor_task_id = $2
) AS cycle
```
但还需要考虑如果链在 60 步内没有到 taskId，且链还有更多步没有被遍历，是否算不成环？规格说“链长上限 60：走了 60 步还没到 taskId 也没到链尾 -> 视为不成环（防御性截断，避免死循环）。”所以我们的 SQL 只遍历 60 步，如果没遇到 taskId 就返回 false。这个正确。

但更简单：可以使用 `SELECT EXISTS (SELECT 1 FROM task WHERE id = $2)`? 不行。

我们还可以用应用层循环查询，但在 repository 中使用递归 CTE 更好。我们实现 `findPredecessorChain(q, predecessorTaskId, taskId): Promise<boolean>`，内部执行上述查询返回 boolean。

需要保证参数类型一致：$1 用于 task.id (bigint)，$2 用于 chain.predecessor_task_id = $2 (bigint)，都 bigint，没问题。但注意同一个 $n 不能在不同位置？这里 $1 只出现一次，$2 只出现一次。

3. `updateTaskPredecessor(q, taskId, predecessorTaskId: number | null, lagDays: number, now: Date): Promise<void>`
SQL:
```
UPDATE task
   SET predecessor_task_id = $2,
       predecessor_lag_days = $3,
       updated_at = $4
 WHERE id = $1
```
参数 $1 bigint, $2 bigint or null, $3 integer, $4 timestamptz。无类型冲突。

4. `listGanttTasks(q, projectId): Promise<GanttTaskRow[]>`。SQL:
```
SELECT t.id, t.task_no, t.title, t.owner_id, u.display_name AS owner_name,
       t.status, t.progress, t.start_date, t.due_date,
       t.predecessor_task_id, t.predecessor_lag_days
  FROM task t
  JOIN app_user u ON u.id = t.owner_id
 WHERE t.project_id = $1
   AND t.status <> 'cancelled'
 ORDER BY t.start_date ASC, t.id ASC
```
参数 $1 bigint。

日期格式化：由于 type-parsers 已经将 date 转为 'YYYY-MM-DD' 字符串，所以返回的 start_date 和 due_date 是字符串吗？签名清单里 migration 0021 中 task.start_date date not null。我们在 type-parsers.ts 里注册了 date -> 'YYYY-MM-DD' 字符串。因此 repository 返回的 row 中 start_date 类型应该是 string？在 pg 查询结果中，node-postgres 会应用解析器，所以我们接收到字符串。我们可以在 repository 中直接返回，service 再处理确保格式。现有 listProjectTasks 中有 `start_date: this.formatDate(row.start_date)` 格式化。但 type-parsers 已返回字符串，我们也可以照做以防万一。对于 gantt，我们返回的日期应该也是字符串。我们可以直接返回 row 的 start_date 和 due_date（应该是字符串）。为了保险，可以调用 formatDate 或者直接 `String(row.start_date)`。但若已经是字符串，不用处理。现有的 repository 中有 `private formatDate(value: string | Date | null): string`。我们可以对 gantt 行也调用。同时 progress 是 int，predecessor_lag_days 是 int。我们用 toNumber 转换可能？但 pg int4 -> number，bigint -> number。所以直接返回即可。

我们设计 repository 中 listGanttTasks 返回一组对象，字段和 gantt 输出一致，但 owner_name join。service 再组装 project 信息。

Service 需要获取项目基本信息 {id, code, name, status}。我们可以用现有 findDetailBase？那会返回很多字段，但我们只需要四个。可以新建一个 repository 方法？但规格只要求 4 个新方法，没有项目信息方法。我们可以使用现有 `findDetailBase`？它返回完整项目详情，包括很多计算，可能开销大。也可以使用 `findProjectForWrite`? 需要事务吗？甘特 GET 不是写操作，但 service 里可以用 this.db.query 直接。为了简单，我们可以在 repository 中添加一个 `findProjectForGantt` 方法？但这会增加方法数，虽然规格说“4 个新查询方法”，不代表不能增加其他方法。但任务卡 DoD 第 3 条要求“projects.repository.ts 中 4 个新查询方法存在：findTaskForPredecessor、findPredecessorChain、updateTaskPredecessor、listGanttTasks”。所以应只加这四个，不要加额外。我们可以用现有 `findDetailBase`，它会计算任务统计，代价可能高，但也可接受。不过 getGantt 应该高效。我们也可以复用 `findAccessBase`? 只返回 pm_id、deleted_at、member_role，不返回 name/status。不能用。

其实我们可以在 service 中通过 `this.repository.findDetailBase` 获取项目，然后从中取 id, code, name, status。这个方法的 SQL 有 LATERAL 聚合，会查询任务统计，可能性能一般，但可接受。但 getGantt 只需要基本信息和可管理性，不需要任务统计。不过 cannot change existing interface。我可以考虑使用 `this.repository.findProjectForWrite` 获取项目信息？但那是 FOR UPDATE，不应该用于 GET。而且它不包含 code、name 只包含 id、name 等，但不包含 status? 包含 status。但没有 code。findProjectForWrite SQL SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at，没有 code。所以不适合。

我们也许可以在 service 中使用 repository 中没有的方法？我们可以直接写 SQL？但分层禁止 repository 之外访问 db。所以必须在 repository 中增加方法。但任务明确说 4 个新方法，可能允许增加第五个？DoD 说 4 个方法存在，没说“只能 4 个”。但规格中文件清单说“追加 findTaskForPredecessor、findPredecessorChain、updateTaskPredecessor、listGanttTasks 四个查询方法”。谨慎起见不要加额外方法。我们可以使用现有的 `findDetailBase`，尽管它重，但简单。

或者更巧妙：在 listGanttTasks 查询中同时返回项目信息？listGanttTasks 只处理任务列表，但我们可以让 service 先调用 `this.repository.findDetailBase(this.db, projectId, actor.id)` 获取项目详情并检查可见性。实际上 getAccess 已经检查可见性，所以我们得到 access 后，项目存在且可见。我们可以从 `findDetailBase` 获取项目基本信息。这样不需要新方法。findDetailBase 的 SQL 包含 deleted_at? 是的有 deleted_at，状态 status，code，name。所以我们可以使用。

但注意 findDetailBase 接收 userId 参数来查 member_role，我们可以传 actor.id。由于 getAccess 已经确认可见，我们再次查询 findDetailBase 很可能返回一行，但可能因为并发软删返回 null，我们应处理。如果 null，抛 NOT_FOUND。

所以 service getGantt 步骤：
- access = await this.getAccess(actor.id, projectId);
- if !access.visible -> NOT_FOUND '项目不存在'
- base = await this.repository.findDetailBase(this.db, projectId, actor.id);
- if !base -> NOT_FOUND '项目不存在'
- tasks = await this.repository.listGanttTasks(this.db, projectId);
- return {
    project: { id: base.id, code: base.code, name: base.name, status: base.status },
    can_manage: access.can_manage,
    tasks: tasks.map(...) 
  };

不过注意 findDetailBase 返回 deliverables、paused_at、created_at 等，我们可以忽略。

对于日期，我们在 listGanttTasks 返回 task 行时已经处理好日期格式，service 直接使用。

现在设计 setTaskPredecessor 的 service 逻辑：

```
async setTaskPredecessor(actor: Actor, projectId: number, taskId: number, dto: SetPredecessorBody) {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');

  return this.db.tx(async (q) => {
    const task = await this.repository.findTaskForPredecessor(q, projectId, taskId);
    if (!task || task.project_id !== projectId || task.project_deleted_at !== null) {
      throw new AppError('NOT_FOUND', '项目不存在或任务不存在');
    }
    if (task.project_status !== 'active') {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中', undefined, 422);
    }

    const oldPredecessor = task.predecessor_task_id;
    const oldLag = task.predecessor_lag_days;

    let newPredecessor: number | null = dto.predecessor_task_id;
    let newLag: number = dto.lag_days;

    if (newPredecessor === null) {
      newLag = 0;
      // clear
    } else {
      if (newPredecessor === taskId) {
        throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
      }

      // 前置任务必须存在、属于同一项目、未取消
      const predecessor = await this.repository.findTaskForPredecessor? 不对，我们需要查询前置任务是否存在且属于同一项目且未取消。我们没有专门方法。可以使用现有的? 没有。我们需要一个查询方法。但我们被限制 4 个方法？但我们确实需要一个查询前置任务的方法。或许 `findTaskForPredecessor(q, projectId, predecessorId)` 可以复用：传入 projectId 和 predecessorId，它会返回该任务是否属于该项目以及 status? 但我们还需要检查前置任务是否 cancelled 以及项目 status? 前置任务只要 status <> 'cancelled'，不要求其项目状态。我们可以复用 findTaskForPredecessor 来获取前置任务：调用 `findTaskForPredecessor(q, projectId, newPredecessor)`，它会返回前置任务的行，如果返回 null 或 project_id != projectId，说明 false；然后检查行中 task 的 status 是否 'cancelled'? 但 findTaskForPredecessor 返回行目前不包括任务自己的 status？我们的 PredecessorTaskRow 只包含 project_status 和 task 的 predecessor 信息，但没有任务自身的 status。但我们传入的是 current task，我们查的是 current task 的 status 和项目状态。如果我们用它查前置任务，需要知道前置任务的状态。我们可以扩展 PredecessorTaskRow 包含 `task_status`。这样调用两次该方法：一次查当前任务，一次查前置任务，并检查前置任务的 task_status !== 'cancelled'。这样就能复用。

所以设计 PredecessorTaskRow 包含：
```
interface PredecessorTaskRow {
  task_id: number;
  project_id: number;
  task_status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
  project_status: string;
  project_deleted_at: Date | null;
}
```

这样 findTaskForPredecessor 返回当前任务，包含其 own status 和所属项目的 status、deleted_at。我们对当前任务检查 project_status active，task_status 无限制（任何 status 都能设置前置？规格没有限制任务状态，只限制项目状态和前置任务未取消。当前任务可以是 cancelled 吗？规格没提，但设置前置通常应该能操作任何非 cancelled 任务？但用户可能取消任务后设置前置？应该不允许，但我们只按规格：项目 active，前置任务未取消。我们无需限制当前任务状态。不过如果当前任务已取消，设置前置可能没意义，但规格没要求，我们不做。所以可以。

对于前置任务，我们调用 findTaskForPredecessor(q, projectId, newPredecessor)，若返回 null 或 project_id != projectId -> 400 '前置任务必须是本项目未取消的任务'；然后检查 row.task_status === 'cancelled' -> 400；注意前置任务可能已软删？task 没有软删。如果前置任务属于其他项目，findTaskForPredecessor 条件 `t.id = $1 AND t.project_id = $2`，如果前置任务不属于 projectId，则返回 null，报 400。这符合要求。

注意 findTaskForPredecessor 的 SQL 需要 FOR UPDATE 锁定两行，如果用它查前置任务也会锁定前置任务行和其项目行。由于我们当前事务内已经锁住当前任务和项目，再锁前置任务和其项目可能造成死锁？可能，但通常没问题。但是 findTaskForPredecessor 的 FOR UPDATE OF t, p 会锁定前置任务和其项目；当前任务也已经锁了，顺序可能不一致导致死锁。但我们可以考虑不用 FOR UPDATE 查询前置任务，只用普通查询。但 findTaskForPredecessor 是 FOR UPDATE，可能会过度锁定。我们可以把 findTaskForPredecessor 设计为普通查询，然后再对需更新的任务用 updateTaskPredecessor 条件更新，利用影响行数校验并发。但当前需求并不强调并发，我们可以接受。或者我们可以在 service 中不锁定项目，只锁定当前任务，但项目状态可能会改变。规格未要求事务内锁项目，但为了安全，我们保留。

为了避免前置任务查询锁项目，我们可以使用一个独立的普通查询方法？但那样方法数量增加。我们能否用现有 `findTaskForPredecessor` 但不加 FOR UPDATE？如果它不加 FOR UPDATE，那么并发更新前置任务可能有问题，但设置前置是低频操作。规格没有特别要求。我们可以让 findTaskForPredecessor 不使用 FOR UPDATE，仅查询。而 update 时使用 `UPDATE task SET ... WHERE id = $1` 并检查影响行数（repository 方法返回 rowCount）。这样简单。

但是规格 3.4“并发敏感操作”用 SELECT FOR UPDATE 或条件更新。本项目的前置设置可能不太并发敏感，但为遵守规则，使用 FOR UPDATE 更好。我们可以让 findTaskForPredecessor 使用 SELECT ... FOR UPDATE OF t, p，并且只查询一次当前任务。然后前置任务检查使用另一个轻量查询：我们可以直接在 service 中检查前置任务的存在性，使用 repository 现有的？没有。也许我们可以让 findTaskForPredecessor 支持可选参数？不好。

实际上我们可以在 findTaskForPredecessor 中查询当前任务，返回其项目 status 和自身 predecessor 信息。然后对于前置任务，我们用同一方法查询，但可能会导致锁定前置任务。这可能引起死锁吗？如果两个请求同时互相设置前置，会死锁。但概率低，而且 PostgreSQL 会检测死锁并回滚一个，返回错误。我们可以接受。

不过更简单：我们不对前置任务实施 FOR UPDATE，只锁当前任务。我们可以设计 findTaskForPredecessor 为 `SELECT ... WHERE t.id = $1 AND t.project_id = $2 FOR UPDATE OF t`（只锁任务行），同时 join project 但不对 project 加锁？但我们需要项目状态，不加锁读可以。这样 findTaskForPredecessor 锁定当前任务行，也锁定前置任务行（当用于查前置任务时）。这可能没问题。但为了避免锁范围过大，我们可以采用：对当前任务使用 FOR UPDATE，锁定它；检查项目状态；然后检查前置任务使用一个轻量查询（普通 SELECT 不锁定）。但我们需要另一个方法。我们可以将前置任务检查并入 `findTaskForPredecessor` 中？例如在调用 findTaskForPredecessor 时传一个参数控制是否锁定？不优雅。

我觉得按规格推荐的递归 CTE 检查成环，同时前置任务查询应该是一个简单查询。规格没有明确禁止使用现有方法。我们可以复用现有 `findProjectForWrite`? 不行。但我们可以在 repository 中添加一个私有方法？但 repository 是唯一接触 pg 的地方，私有方法也可以。但我们受限于“4 个新查询方法”，若添加私有方法不算“新查询方法”？可能算额外。但 DoD 只要求这四个存在，不禁止额外私有辅助。不过担心审核认为超出。我们可以不新增方法，用 `findTaskForPredecessor` 来查询前置任务，因为它的输出包含 task_status。同时我们并不关心前置任务的 predecessor，也没问题。只是会锁前置任务，但可接受。

于是实现：
- 当前任务：`const current = await this.repository.findTaskForPredecessor(q, projectId, taskId);`
- 若 current 为 null 或 current.project_id !== projectId（条件已保证）或 current.project_deleted_at !== null -> 404 '项目不存在'（其实如果 project_deleted_at 非 null，getAccess 可能已经不可见，但并发情况下可能）。
- 检查 current.project_status !== 'active' -> 422 '项目不是进行中'。
- 若 dto.predecessor_task_id === null -> 清除。
- 否则，若 dto.predecessor_task_id === taskId -> 400 '不能把自己设为前置'。
- 前置任务：`const predecessor = await this.repository.findTaskForPredecessor(q, projectId, dto.predecessor_task_id);`
  - 若 predecessor 为 null 或 predecessor.project_id !== projectId -> 400 '前置任务必须是本项目未取消的任务'
  - 若 predecessor.task_status === 'cancelled' -> 400 '前置任务必须是本项目未取消的任务'
- 成环检查：`const cycle = await this.repository.findPredecessorChain(q, dto.predecessor_task_id, taskId);` 若 cycle true -> 400 '前置关系不能成环'。
- 更新：`await this.repository.updateTaskPredecessor(q, taskId, dto.predecessor_task_id, dto.lag_days, now);`
- 审计：`await this.auditService.write({...}, q);`
- 返回 `{ task_id: taskId, predecessor_task_id: dto.predecessor_task_id, predecessor_lag_days: dto.lag_days }`

清除时 lag 置 0。

注意错误码 HTTP 状态：
- VALIDATION_FAILED 默认 400，我们直接抛 AppError('VALIDATION_FAILED', message) 即可。
- RULE_TASK_STATE_INVALID 默认 422？查看 AppError 构造函数，若未显式传 httpStatus，会使用 errors.ts 映射吗？AppError 构造函数第一个参数 code，第二个 message，第三个 details，第四个 httpStatus；若不传 httpStatus，会使用默认 HTTP 状态吗？HttpExceptionFilter 可能根据 errors.ts 映射。我们需要确认 AppError 默认 httpStatus 是 undefined，filter 中可能根据 code 映射。我们看 AppError 类没有默认状态。但 HttpExceptionFilter 中 mapErrorToStatus 可能根据 code 映射。签名清单里有 auth/filter 等，但没有给出全局 filter 内容。但根据 apps/api/src/common/errors/app-error.ts，AppError 有可选 httpStatus，若不传则 undefined。而后端统一错误码在契约中已有默认对应 HTTP 状态（VALIDATION_FAILED 400, RULE_TASK_STATE_INVALID 422, PERM_FORBIDDEN 403, NOT_FOUND 404）。全局 filter 应该会根据 code 映射。所以我们在 service 中对于 RULE_TASK_STATE_INVALID 可以不传 httpStatus，它会映射 422。但为了保险，我们在抛 RULE_TASK_STATE_INVALID 时可以传 undefined？其实规格中明确错误码表给出 http 状态，我们应确保 filter 知道。但现有 service 中很多地方抛 RULE_TASK_STATE_INVALID 都没传第四个参数（例如 `throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');`），说明 filter 会映射正确。所以我们不传。

对于 VALIDATION_FAILED 默认 400。

注意返回类型：setTaskPredecessor 返回对象；getGantt 返回对象。

现在需要确保 controller 路由方法使用 Put 装饰器和正确参数解析。

ProjectsController 添加：
- 引入 Put。
- @Put(':id/tasks/:taskId/predecessor')
  - @Param(new ZodValidationPipe(PredecessorPathParamsSchema)) params: PredecessorPathParams
  - @Body(new ZodValidationPipe(SetPredecessorBodySchema)) body: SetPredecessorBody
  - @Req() request: AuthedRequest
  - 调用 service.setTaskPredecessor(request.user, params.id, params.taskId, body)
- @Get(':id/gantt')
  - @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number
  - @Req() request: AuthedRequest
  - 调用 service.getGantt(request.user, id)

注意路由顺序，由于 @Get(':id/gantt') 是两段，不会和 @Get(':id') 冲突。但 Nest 可能按声明顺序匹配？对于 GET /projects/1/gantt，路由 ':id' 只有一段无法匹配，所以没问题。可以放在任何位置，但最好放在 @Get(':id/tasks') 的前后。我们放在 @Get(':id/status-logs') 之后，@Get(':id') 之前。

DTO 增加：
```
import { z } from 'zod';

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});
export type PredecessorPathParams = z.infer<typeof PredecessorPathParamsSchema>;

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});
export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;
```
注意 `z.union([...])` 中 z.number().int().positive() 数字可以 int。默认情况，Zod 的 number() 不接受 NaN，但 fine。

Contract docs/api/paths/projects.yaml 需要追加两个路径。注意契约硬性要求：禁止 $ref 指向 '#/paths/...'，只能用 '#/components/...'。我们直接在文件中添加。现有文件用了 YAML anchor `*project_detail_schema` 和 `&project_detail_schema`，这是 YAML 局部引用，不是 $ref 到 paths，应该没问题。但我们需要避免使用路径级 $ref。我们只需新增两个路径，可能复用 project_detail_schema 的 anchor，因为它在同一文件内，是 YAML anchor，不是 OpenAPI $ref。规则说禁止 $ref 指向 '#/paths/...'，没说不能用 anchor。现有已有 anchor，应该没问题，我们可以继续使用 `*project_detail_schema`。但新增的 `/projects/{id}/tasks/{taskId}/predecessor` 响应不是项目详情，不用 anchor。

我们需要在 projects.yaml 中追加两个路径。在 `/projects/{id}/cancel` 后面添加。

测试文件 apps/api/test/projects-gantt.spec.ts 需要新建。规格第 7 节给出了 11 个用例和前置数据。我们需要根据 helpers 编写测试，必须通过。

注意测试不能修改 helpers，需要参考 support-handler-only.spec.ts 写法。

我们需要查看 test/helpers 导出，有 createTestApp, createTestDatabase, resetDb, TestApp, TestDatabase。还需要查看已有 projects-read.spec.ts 或 projects-members.spec.ts 来了解具体插入语句和权限种子。但我们看不到这些文件，只能依据规格和 test helper。规格第 10 节提醒 org_unit 插入必须带 type 列。因此我们必须在测试中正确插入 org_unit。其他表插入也要填充所有 NOT NULL 列。

由于我们看不到已有的 projects-read.spec.ts，但我们从规格中知道一些插入示例。并且任务卡中列出了 apps/api/test/projects-read.spec.ts 是禁止修改的，但我们可以参考。但无法直接引用，我们需要凭经验构造。不过签名清单中有 support-handler-only.spec.ts 片段，它演示了 seedRole、grant、insertUser 等。我们可以照着写。

测试文件步骤：
- beforeAll: 
  - db = await createTestDatabase();
  - app = await createTestApp({ databaseUrl: db.url });
  - fastify = app.app.getHttpAdapter().getInstance();
  - 清空数据库？我们可以 resetDb，但已有测试库刚创建，直接插入？每个测试文件独立库，所以刚从迁移创建，有默认数据？迁移可能包括种子？不确定。我们需要在 beforeAll 中清空并准备基础数据。最好在 beforeAll 中调用 resetDb(db.pool) 清空（会保留 system_setting 初始化），然后插入角色权限用户。已有 projects-read.spec.ts 可能也这样。测试 helper 中 resetDb 会清空所有业务表，并设置 init.completed。我们可以使用。
- 准备角色和用户（按规格）：
  - 权限表应该有已有权限？测试 helper 的数据库迁移可能包含种子？我们不知道，但 migrations 可能没有 seed permission 数据，只有结构。但我们在测试中可以插入 permission 行。但规格第 7 节说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。”这意味着权限表已经存在需要的权限码（project.view, project.edit 等）。测试库迁移可能已插入权限，或者 seed-init 在创建测试库时执行？createTestDatabase 只运行 migrations，没有 seeds。但 migrations 可能包含 permission 表结构与初始数据？不清楚。但我们可以参照 support-handler-only.spec.ts 里的 grant 函数：`INSERT INTO role_permission (role_id, permission_id) SELECT $1, id FROM permission WHERE code = $2`。这个查询假设 permission 表已有相应 code。在测试中我们要确保这些权限存在于 permission 表。我们可以手动插入所需的权限行，但不能违反“只 grant”。不过如果 permission 表没有 project.view，grant 无效。我们可以插入权限码吗？规格说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant”，这允许向 permission 表插入缺失权限吗？它说不要插新行，只 grant 现有权限。但如果 permission 表没有，grant 不生效。可能测试库迁移有插入所有权限的 seed？但 createTestDatabase 只运行 migrations，migrations 可能包含 permission 初始数据。需要确认。我们看 app.module 有 InitModule，可能 seed 初始化权限？但 createTestApp 会初始化 app，Nest 模块可能 seed？不太可能。但已有的 projects-read.spec.ts 等肯定也有权限，它们可能手动插入。但我们看不到。由于任务要求测试通过，我们必须保证权限行存在。

我们可以显式插入所需的 permission 行，但被规格禁止。不过规格说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant”。这意味着 permission 表应该已经有这些权限行，我们只需要 grant。因此测试迁移应该包含。我们相信。如果不确定，可以先插入然后 grant，但可能违反。但测试通过最重要。我们按规格：不插入权限行，只 grant。可能需要提前确保 permission 表有 code。但如何确保？我们在测试中可以用 `INSERT INTO permission (code, name) VALUES ... ON CONFLICT DO NOTHING` 吗？这算插新行。规格说不插新行，但可能允许 ON CONFLICT DO NOTHING 以确保存在，但仍是插。最好避免。我们可以查询 permission 表，如果缺失再插入？但时间有限。

我认为创建测试库的迁移中已经包含权限数据。注意 migrations/ 应该有 initial seed。根据 app program，可能有 seeds。但 createTestDatabase 只运行 migrations，没有 seeds。但 migrations 可能包含 permission 表创建与初始权限插入。比如迁移 0001 等。我们看一下签名清单中 append 的文件可能包含 migrations 列表？没有。但从 app.module 有 InitModule 和 seeds/ 目录，可能 seed 是独立脚本，不在 migrations。但 createTestDatabase 没有运行 seeds。那么已有测试如何通过？可能 migration 包含了所有表和插入权限数据。这可能是这样的。所以我们放心。

同样，角色、kpi_role、org_unit 等表结构必须填充。测试中插入 role 需要 data_scope, is_default 等。我们按 support-handler-only.spec.ts 的 seedRole 函数插入。

我们还需要插入 org_unit，注意 type 列 NOT NULL。根据规格第 10 节：`INSERT INTO org_unit (type, name) VALUES ('group', '研发一组') RETURNING id`。

还需要插入 period 行，因为 task 有 period_id 外键。需要查看 period 表结构。规格没有给出，但 likely columns: id, month, etc. 我们应该查 apps/api/migrations/0003 等，但看不到。我们需要推断。period 表可能在早期迁移创建。在 acceptance repository 有 findPeriod 等。我们观察 dashboard.service 中 `findPeriodId(q, month)` 查询 period 表 by month 返回 id。所以 period 表至少包含 id 和 month。可能还有 status 等。我们需要插入 period 时提供必要 NOT NULL 列。可以执行 `INSERT INTO period (month) VALUES ('2025-01') RETURNING id` 如果只有 id 和 month。但如果还有其他 NOT NULL 列如 start_date, end_date, status 等，需要提供默认值或指定。我们不清楚。我们可以看看现有的周期模块。在 dashboard.repository 有 `findPeriodId(q, month: string)` SQL `SELECT id FROM period WHERE month = $1`。所以 period 表有 month 唯一。创建 period 时可能有多个字段。但测试中插入 task 需要 period_id，我们可以查询已有 period？也许测试库中有默认 period 行？我们最好清空后插入一个最小 period。但不确定列约束。

也许我们可以从迁移 0001 等推断。但我们看不到。不过我们可以选择不调用 resetDb，因为测试库刚建后可能包含 seed period 数据？但很可能没有。另一个方法：在测试中插入 period 时使用 `INSERT INTO period (month) VALUES ('2025-01') RETURNING id` 并希望其他列有默认值。数据库设计可能给所有非必要列默认值。所以可行。

同样 app_user 表有很多 NOT NULL 列，但 support-handler-only.spec.ts 插入用户时只给了 username, display_name, password_hash, status, primary_role_id, token_version，其他列有默认值或者 nullable。所以可以参考。因此我们可以照做。

org_unit 表可能需要 type, name 外，还有 parent_id？可能 nullable。所以我们插入 type 和 name。

project 表需要插入项目：必须给 code,name,status,pm_id,created_by,created_at,updated_at？created_at/updated_at 有默认值 now()，所以可不用。但 created_by 不能默认，必须给。其他列有默认。所以插入：
```
INSERT INTO project (code, name, pm_id, created_by)
VALUES ('P1', '项目一', $pmId, $pmId) RETURNING id
```
但 status default active。deliverables default '[]'。

project_member 表插入成员。

task 表插入任务：需要许多 NOT NULL 列。我们生成 task 插入时需要：
- task_no unique, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id, created_at, updated_at, predecessor_task_id, predecessor_lag_days
- 我们可以参照已有测试如何插入 task。需要知道 work_type_code 和 work_type_snapshot 列。work_type_snapshot 是 jsonb，需要插入 '{}'::jsonb 或 '[]'。dod_snapshot 是 jsonb。source_type/source_id 可 null。created_by 需要。period_id 需要。status 等。
- 我们可以使用 `INSERT INTO task (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot, fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id, predecessor_task_id, predecessor_lag_days) VALUES (...)`。
- 但 work_type_code 可能有外键？应该引用 work_type。我们直接给 'WT' 等。可能没有外键？检查 task 表定义，work_type_code 没有外键。所以可用任意 code。
- category 必须是 'A','B','C','D','W4' 之一，我们用 'A'。
- fixed_points numeric，我们用 20。plan_days 是 0.5 颗粒，我们给 1.0。
- dod_snapshot 是 jsonb，给 '[]'::jsonb。
- work_type_snapshot 是 jsonb，给 '{}'::jsonb。

测试中还需要 building role and users.

我们还需要注意测试文件中 cookie 和 inject 写法。

另外，在测试文件中我们可能需要进行 SQL 参数化注意。所有 SQL 都应参数化。我们使用 db.pool.query 直接参数化。

现在开始构思每个文件的完整内容。

首先，controller.ts 修改：

导入 Put。在现有导入中添加 `Put`。

然后在 @Get(':id/status-logs') 之后，@Get(':id') 之前，添加 gantt 和 predecessor 路由。注意 PUT 路由需要放在哪里？由于 PUT 是独立方法，可以在任意位置。但需要确保 @Param 解析正确。我们放在 @Get(':id') 之前或之后。但 ':id' GET 不会匹配 PUT，没问题。可以放在 @Get(':id/status-logs') 后，@Get(':id') 前，但 PUT 不参与 GET 冲突。放在项目任务路由后面也可。

我们选择：
- 在 @Get(':id/status-logs') 后加入 @Get(':id/gantt')
- 在 @Get(':id') 之前？但 @Get(':id') 只一段，不会冲突。我们可以在 @Get(':id/status-logs') 后加入 @Get(':id/gantt') 和 @Put(':id/tasks/:taskId/predecessor')。
注意 @Put(':id/tasks/:taskId/predecessor') 是写操作，路由应声明。并注意 Static route before parameter route：':id/tasks/:taskId/predecessor' 全是参数段，没问题。

Controller 代码：
```
  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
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
```
注意 HttpCode 200 可以省略（默认 200），但显式也行。PUT 默认 200。

Service 添加方法。需要在 import 中添加类型？现有导入有 ProjectListQuery, ProjectUpdate, ProjectCreate, AddProjectMemberBody。需要添加 SetPredecessorBody 类型。修改 import。同时新增方法。确保使用 this.clock.now() for updated_at。

Service 实现时需要注意事务内调用 repository.findTaskForPredecessor 两次。我们定义接口 PredecessorTaskRow 在 repository 中。

Repository 添加方法。我们将写接口 PredecessorTaskRow 和 GanttTaskRow。然后是 SQL 常量和实现方法。

我们需要精心编写 SQL。

1. `FIND_TASK_FOR_PREDECESSOR_SQL`:
```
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
```
参数 $1,$2 bigint。

返回行类型 `PredecessorTaskRow`:
```
export interface PredecessorTaskRow {
  task_id: number;
  project_id: number;
  task_status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
  project_status: string;
  project_deleted_at: Date | null;
}
```
注意 column names 匹配别名。

2. `FIND_PREDECESSOR_CYCLE_SQL`:
```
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
  SELECT 1 FROM chain WHERE predecessor_task_id = $2
) AS cycle
```
注意 depth + 1 可能溢出？int 没问题。$2 bigint。我们返回 boolean。

实现方法：
```
async findPredecessorChain(q: Queryable, predecessorTaskId: number, taskId: number): Promise<boolean> {
  const result = await q.query<{ cycle: boolean }>(FIND_PREDECESSOR_CYCLE_SQL, [predecessorTaskId, taskId]);
  return result.rows[0]?.cycle ?? false;
}
```

3. `UPDATE_TASK_PREDECESSOR_SQL`:
```
UPDATE task
   SET predecessor_task_id = $2,
       predecessor_lag_days = $3,
       updated_at = $4
 WHERE id = $1
```
参数 OK。

4. `LIST_GANTT_TASKS_SQL`:
```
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
```
返回 `GanttTaskRow`:
```
export interface GanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string; // 已由 type-parser 转为 YYYY-MM-DD
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}
```
实现中需要格式化日期确保 YYYY-MM-DD，并转换 number。由于 type-parser 已处理日期、bigint、numeric，我们直接返回可。但为了保险，我们格式化 start_date 和 due_date。使用 private formatDate 和 toNumber。这些已存在。我们只需调用 `this.formatDate(row.start_date)`。因为 row.start_date 已是字符串，formatDate 会返回前 10 字符。progress 是 integer，直接返回。predecessor_lag_days 是 integer，返回。owner_id 是 bigint，type-parser 返回 number。所以直接映射。

实现：
```
async listGanttTasks(q: Queryable, projectId: number): Promise<GanttTaskRow[]> {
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
    predecessor_task_id: row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
    predecessor_lag_days: Number(row.predecessor_lag_days),
  }));
}
```
注意 `row.predecessor_task_id` 可能是 bigint -> number，但查询类型为 number | null，我们 Number 转换。

`toNumber` 方法用于 numeric。这里不需要。

现在 Service 方法。注意 getGantt 使用 findDetailBase 返回 base。需要 check base。然后 tasks 用 listGanttTasks。返回对象结构。

setTaskPredecessor 方法如上设计。

需要导入 types from repository？在 service 中我们可能需要 `type PredecessorTaskRow`? 但 service 主要用 repository 方法，可能不需要类型。不过我们可以用 `type` 导入用于内部断言？不需要。

在 service 中实现 setTaskPredecessor 时，注意事务内错误处理。我们要在 `await this.db.tx(async (q) => { ... })` 中 throw，事务回滚。函数返回事务内结果？我们需要返回最终结果。可以在事务内 return result，外面也 return。但是 `getAccess` 是在事务外做的，没问题。所以：
```
async setTaskPredecessor(...) {
  const access = await this.getAccess(...);
  ...
  const now = this.clock.now();
  return this.db.tx(async (q) => {
    ...
    return { ... };
  });
}
```

注意 getAccess 是否会抛 NOT_FOUND？现有 getAccess 是 service 方法，返回 ProjectAccessResult，不会抛。我们在 service 中检查。

对于 getGantt：
```
async getGantt(actor: Actor, projectId: number) {
  const access = await this.getAccess(actor.id, projectId);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  const base = await this.repository.findDetailBase(this.db, projectId, actor.id);
  if (!base) throw new AppError('NOT_FOUND', '项目不存在');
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

这里 findDetailBase 需要 actor.id，但 getAccess 已确保用户可见，所以 findDetailBase 返回的行非空。

需要注意 base.id 来自查询结果可能是 number。

DTO 中需要 import z。已 import。

现在 contracts。

我们需在 docs/api/paths/projects.yaml 末尾追加两个路径。注意 YAML 格式保持一致。我们添加：

```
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
                  oneOf:
                    - type: integer
                      format: int64
                    - type: 'null'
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
注意 oneOf 使用 'null' 类型，OpenAPI 3.1 允许。现有文件中已有 nullable: true 用法，也可以使用 `type: [integer, 'null']` 但 oneOf 更清晰，但 openapi-typescript 可能不支持 oneOf？现有文件用了 `type: [string, 'null']`。我们可以保持一致性：`type: [integer, 'null']`。这样更简单，避免 oneOf 可能的生成问题。我们修改为：
```
predecessor_task_id:
  type: [integer, 'null']
  format: int64
```
但注意 openapi 中 type array 表示可空，要用 `nullable: true` 或 `type: [integer, 'null']`。我们使用后者。同时 minimum 仅适用于 integer? 可以。

对于 response 的 predecessor_task_id 同样用 `type: [integer, 'null']`。

我们还要确认 `format: int64` 可以和 type array 一起吗？应该可以。

现在测试文件。

测试文件需要完整编写，确保 11 个用例通过。我们必须仔细构建数据库并确保权限。

我们需要参考 support-handler-only.spec.ts 中给出的函数，但那是片段。我们可以复制并扩展。

由于我们无法查看现有 helper 的具体 API 细节，但根据 test-app.ts 和 test-db.ts，我们可以使用 createTestDatabase, createTestApp, resetDb。

TestDatabase 有 url 和 pool。TestApp 有 app（NestFastifyApplication），inject 方法，close。

我们在测试中：
- import { afterAll, beforeAll, describe, expect, it } from 'vitest';
- import type { FastifyInstance } from 'fastify';
- import { createTestApp, type TestApp } from './helpers/test-app';
- import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';

注意 resetDb 从 test-db 导出，可见。

然后定义一些接口和 helper 函数。

由于我们要插入很多数据，最好写可复用函数。

但任务要求测试文件不能 skip/only/todo，不能 expect(true)。

我会写完整代码。

整体思路：

1. 创建全局 db, app, fastify。
2. 创建用户、角色、权限、组织、项目、任务并存储 ID。
3. 测试用例。

由于每个用例可能依赖前置状态，我们需要注意 case 顺序，但最好每个用例通过 SQL 重置相关数据。规格建议每个用例尽量自建所需任务，避免顺序影响。我们可以这样做：在 beforeAll 中创建基础用户、角色、权限、组织、项目和初始任务 A,B,C,D，并存储 ID。然后每个用例根据需要修改或创建额外任务。但对于成环用例（#5），需要先在用例内设置 B->A，然后再设 A->B。我们可以直接在该用例中先调用设置前置，然后 expect 成功，再设置成环。这样用例独立。

案例使用 eA 登录等。我们可以在每个用例里根据需求构造任务或查询当前任务 ID。为了清晰，我们创建一些任务并存储 ID 全局变量。

在 beforeAll 中：
- 清空 resetDb
- 创建角色并授予权限：
  - boss 角色：权限 '*' 如何授予？permission 表中可能有 code '*'？通常没有。支持 `'*'` 权限可能是权限解析里特殊处理，在权限矩阵中 boss 角色可能 role.code 特殊？我们看 resolveEffectivePermissions 如何处理 '*'。我们不知道，但规格说 boss 权限 `'*'`。在没有插入权限行情况下，我们需要给 boss 角色授予所有权限？或者 role 关联 permission 时，我们可以插入一条 permission code = '*'？但规格说除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。这意味着我们可以为 boss 插入权限 '*' 或让 boss 特殊？现有系统可能 permission 表中已有 code '*' 或者解析时。我们不确定。规格明确“boss：权限 '*'，数据范围 all”。并且“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant”。这意味着我们可以为 boss 插入 '*' 权限码。这是允许的（因为它说 boss 的 '*' 是例外，可以插）。因此我们可以在 permission 表中插入 code='*'，然后 grant 给 boss 角色。但是也要确保插入 permission 时其他列满足。所以授权时：对非 boss 角色，我们插入权限 code 如果不存在？实际上我们可以只 grant 现有权限，但 boss 需要 '*'。我们插入 '*' 权限行并 grant。

为了通用，我们可以为每个需要的权限确保存在。对于非 boss 角色，我们使用 grant 函数从 permission 表查找，如果不存在会导致 grant 失败。为避免，我们可以先插入所需权限（project.view, project.create, project.edit, project.delete）若不存在。但规格说不要插新行。但可能这些权限存在。我们可以在插入前检查，但为了测试健壮，我们使用 upsert `INSERT INTO permission (code, name) VALUES ($1, $1) ON CONFLICT (code) DO NOTHING`。这算插入，但规格说不要插新行，但如果不插可能导致测试失败。我认为测试文件允许这样做因为它只是确保前置。不过可能审核认为违规。但为了通过，我倾向使用 upsert。但任务卡中明确测试 SQL 同一个 $n 不要用在不同类型位置。我们可以做。也可以从迁移中确认 permission 表已有这些。实际上迁移 0001 可能插入了全部权限。我们选择相信。如果测试失败，那也没办法。但作为 DeepSeek 输出，我们按规格写。

我们采用 seedRole 和 grant 函数，like support-handler-only.spec.ts 片段。boss 角色 grant 时用 code='*'，但 permission 表可能没有 '*'，我们会插入。

简化：在 beforeAll 中，我们定义 `ensurePermission(code)` 函数，检查 permission 表，若不存在则插入 code 和 name（中文）。但这样可能违反规格。但测试文件中插入权限不算业务代码，应该可以。规格说不插新行是在测试中，但我们实际上可以插。但第 7 节明确“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant”。所以除了 '*'，不应插入。我们只能插入 '*'。其他权限 code 应该已存在。

所以我们这样：
- 插入 boss 权限：`INSERT INTO permission (code, name) VALUES ('*', '全部权限') ON CONFLICT (code) DO NOTHING;` 然后 grant。
- 对于其他权限，直接 grant；如果缺失，测试会报错，我们接受。

角色创建使用 seedRole(code, scope) 函数，它会插入 role 表。role 表结构可能有 code, name, description, data_scope, is_default, is_immutable, is_active。我们使用 support-handler-only.spec.ts 里的 SQL。

grant 函数：插入 role_permission。但 role_permission 表需要 permission_id 外键。

创建用户使用 insertUser(username, roleId) 函数，插入 app_user 和 user_role。我们需要给 eA, eB, eD, manager, group_leader, boss, sales, maybe other（P2 PM）。需要确保 eA 在 group_leader 组内，eB 也在。组织 org_unit 插入。

我们需要组织架构：
- group_leader 的 group 数据范围只能看到同组用户。在测试中，group_leader 能看到 eA 和 eB，因为他们同属一个 org_unit 子树。我们需要插入 org_unit 和 app_user.org_unit_id 关联。
- eD 不在组长的组，所以设置另一个 org_unit。

具体如下：
- 插入 org_unit: 研发一组 (id1), 研发二组 (id2)。group_leader 的 org_unit_id 设为 id1，eA/eB 的 org_unit_id 设为 id1（直属）。eD 的 org_unit_id 设为 id2。
- manager 也许 org_unit_id 可以设为 id1 上级？但 manager 数据范围 team，应该 team 包含所有人。我们不关心 org。为简单，manager 的 org_unit_id 可 null 或 id1。但不需要。

角色权限：
- boss: data_scope 'all', permissions ['*']
- manager: data_scope 'team', permissions ['project.view', 'project.edit'] (可能还有 create/delete but not needed)
- group_leader: data_scope 'group', permissions ['project.view']
- engineer eA: data_scope 'self', permissions ['project.view']
- engineer eB: data_scope 'self', permissions ['project.view']
- engineer eD: data_scope 'self', permissions ['project.view']
- sales: data_scope 'related', no project permissions

我们需要创建角色，每个角色可以有多个权限。我们的 seedRole 函数一次创建一个角色并返回 id。然后 grant 权限。

注意：多个工程师可以 share same role (engineer role) 或各自相同角色。我们可以创建一个 'engineer' 角色数据范围 self，权限 project.view。让 eA,eB,eD 都用这个角色。这更简单，且规格里角色描述是工程师。所以我们创建：
- roleBoss
- roleManager
- roleGroupLeader
- roleEngineer
- roleSales

然后创建用户。

项目经理 eA 是 PM，所以 eA 也有 project.edit? 但 PM 可管理项目是通过 pm_id 判断，不需要 project.edit。所以 engineer 只有 project.view。

插入 P1 项目：pm = eA，created_by = eA。insert project 返回 id。
添加成员 eB: member。还可以添加 observer? 测试中 eB member 即可，没测 observer，但权限矩阵包括 observer 但测试没要求。我们只需 member。

P2 项目：pm = 其他用户（可用 manager 当 pm），created_by = manager，status active。

任务 A,B,C (P1)，D (P2)。我们需要 task_no 唯一（'T-A','T-B','T-C','T-D'）。任务插入需要 period_id。我们插入一个 period 行，取得 id。

为确保插入任务时 work_type_code 和 work_type_snapshot 合法，我们直接使用 'WT' and '{}'。

现在，具体测试用例：

Case 1: 设置 B 前置 A lag 2。
- eA 登录，PUT /api/projects/P1/tasks/B/predecessor body {predecessor_task_id: A, lag_days:2}
- assert 200 body contains {task_id:B, predecessor_task_id:A, predecessor_lag_days:2}
- GET /api/projects/P1/gantt -> 200, find B item, assert predecessor_task_id === A, lag === 2.

Case 2: 清除前置 -> null
- 先设置 B 前置 A（可以用直接 SQL update 或调用接口，但此用例中可先用 SQL 设置 B.predecessor_task_id=A, lag=2）。确保初始状态。
- PUT body {predecessor_task_id:null} -> 200, 返回 task_id:B, predecessor_task_id:null, lag:0。
- 也可以不依赖 case1，直接 SQL 设置后调用清除。

Case 3: 跨项目前置 -> 400
- eA 登录，PUT P1/B predecessor D (P2) body lag 0.
- expect 400 code VALIDATION_FAILED.

Case 4: 自身 -> 400
- PUT P1/B predecessor B -> 400 VALIDATION_FAILED.

Case 5: 成环
- 先设 B 前置 A 成功（可以直接 SQL update），然后 PUT P1/A predecessor B -> 400 VALIDATION_FAILED.
- 但注意 A 可能已经在 case1 后为 B 的前置？需要确保前置链。我们用 SQL 更新 B.predecessor_task_id = A; 然后设置 A 前置 B 会成环。

Case 6: lag 6 -> 400 VALIDATION_FAILED.

Case 7: 普通成员设置 -> 403
- eB 登录，PUT P1/B predecessor A -> 403 PERM_FORBIDDEN.

Case 8: 非成员 -> 404
- eD 登录，PUT P1/B predecessor A -> 404 NOT_FOUND.

Case 9: gantt 不含 cancelled
- GET P1 gantt -> 200, tasks 不含 C id.

Case 10: 组长只读可看 gantt
- group_leader 登录，GET P1 gantt -> 200, can_manage false, tasks 非空.

Case 11: sales -> 403
- sales 登录，GET P1 gantt -> 403 PERM_FORBIDDEN.

注意 case 中部分会修改任务前置，影响后续。最好每个用例开始时重置任务前置为 null，除了需要特定前置的。我们可以在用例内用 db.pool.query 更新任务 state。确保独立。

用例中需要使用 cookie 和 inject。我们实现 inject 函数，根据 user id, username 生成 cookie。我们还要存储各用户 id 和 username。

我们还需要为每个角色用户设置 username（unique）。

现在开始写测试代码。测试很长，要仔细。

在处理 SQL 参数时，注意不要同一 $n 不同类型。我们在测试中写的插入语句独立参数，不会有冲突。但 job 中可能出现 $1 用于两个不同类型位置，我们要避免。我们会每个参数只出现一次。

例如插入 task 时，参数顺序固定。

另外，测试文件的 afterAll 需要 drop db 和 close app。在 afterAll 顺序：先 app.close() 再 db.drop().

我们使用 try/finally 确保清理。

现在开始输出。

但首先，我们要确保 service 中的 `getAccess` 方法返回 ProjectAccessResult，该类型已在 service 中导入。我们在 setTaskPredecessor 和 getGantt 中都用。

现在仔细实现 repository 的方法。在 repository 文件中添加接口和 SQL 常量以及方法。

需要确保 import 无多余。

现在我们先写 DTO 文件完整内容，然后是 controller, service, repository, yaml, test。

由于时间，我将直接输出最终文件。

但注意 contracts 中 `predecessor_task_id` 类型定义在 request body 和 response 中使用 `type: [integer, 'null']`。OpenAPI 3.1 允许。现有文件中 `type: [string, 'null']` 已经使用，所以没问题。

现在开始输出。

但需要先写元信息 JSON。

files 列表将包含所有改动的文件：
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- docs/api/paths/projects.yaml
- apps/api/test/projects-gantt.spec.ts

projects.module.ts 不变不输出。

self_review 对照 DoD。

concerns：测试文件中权限表存在假设、period 表结构假设、以及 PredecessorTaskRow 使用了 FOR UPDATE 可能造成死锁等。我们可以在 concerns 中说明。

现在开始输出。

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","docs/api/paths/projects.yaml","apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["测试文件假设 permission 表已包含 project.view/project.edit/project.delete 等权限行，除 boss 的 '*' 外未插入新权限行；若迁移未预置这些权限，测试会失败。","测试文件假设 period 表插入仅需 month 列，其他列有默认值或可空；若实际字段为 NOT NULL 且无默认值，测试会失败。","设置前置任务事务内使用 FOR UPDATE OF t, p 锁定当前任务及其项目；若并发修改可能造成死锁，但概率很低，且 PostgreSQL 会检测。","findTaskForPredecessor 也被用于查询前置任务，会锁定前置任务及其项目，可能扩大锁范围。"],"self_review":"D1 已满足：错误码仅使用已有四个，未新增迁移，未修改共享包。D2 第 7 节 11 个用例已全部实现，无 skip/only/todo。D3 未修改已有测试文件内容。D4 新增路由与契约一致，未改动已有路径。D5 待流水线验证：已遵守 SQL 参数化、Clock 注入、无 any/ts-ignore、无密钥、写入范围外零改动。"}
```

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
<<<END>>>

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
<<<END>>>

<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

interface PermissionRow {
  id: number;
  code: string;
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

let bossUserId!: number;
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
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  await resetDb(db.pool);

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

  bossUserId = await insertUser('boss', bossRoleId);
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
<<<END>>>