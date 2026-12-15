# PRJ-04B 第 0 轮 backend 原始回复（2026-12-15 19:37:42 北京时间）

<details><summary>思考过程</summary>

我需要先阅读任务卡中的现有文件，理解现有代码结构。任务要求：
- 只写允许范围内的文件：
  - apps/api/src/modules/projects/projects.controller.ts
  - apps/api/src/modules/projects/projects.service.ts
  - apps/api/src/modules/projects/projects.repository.ts
  - apps/api/src/modules/projects/projects.dto.ts
  - apps/api/src/modules/projects/projects.module.ts
  - docs/api/paths/projects.yaml
  - apps/api/test/projects-gantt.spec.ts

- 追加两个接口：
  - PUT /projects/:id/tasks/:taskId/predecessor：设置或清除前置任务
  - GET /projects/:id/gantt：返回甘特数据

- 不能修改其他文件。
- 契约不能 $ref 到 '#/paths/...'，只能 $ref 到 '#/components/...'，需要复用的结构直接内联。现有 projects.yaml 使用了 YAML anchors（&project_detail_schema / *project_detail_schema），这是否允许？要求说「禁止用 $ref 指向 '#/paths/...'」，「需要复用的结构直接内联写出」，「只允许 $ref 到 '#/components/...'」。锚点在 YAML 内部，不是 $ref，但可能 openapi-typescript 会正确处理？注意 D4 说 AI 模块 3 个路由缺失是既有问题，不要改。但现有 projects.yaml 已经有锚点，应该保持不动？任务要求追加路径。要小心锚点是否被允许。现有文件已用 anchors，我们不动已有部分。但是审核可能要求不新增 $ref 到 paths。我们在追加路径时，响应 schema 可以直接内联或使用 components 定义？当前 projects.yaml 没有定义 components.schemas，所以不能 $ref 到 components。我们只能内联写，不能用 YAML anchor 到另一个 paths 下的 schema？可以用 YAML anchors 定义在本文件内的 response schema？但任务明确：“需要复用的结构直接内联写出，路径参数在每个 operation 里内联写 parameters。只允许 $ref 到 '#/components/...'。” 这意味着我们不能新增跨路径 $ref；YAML anchor 也许算复用？但为安全，我们对新路径完全内联写响应 schema，不用 anchors，也不引用已有 anchor（已有 anchor 是 project_detail_schema，与新路径无关）。路径参数每个 operation 内联写 parameters。

- 需要实现 repository 的四个方法：findTaskForPredecessor, findPredecessorChain, updateTaskPredecessor, listGanttTasks。
- service 的 setTaskPredecessor, getGantt 方法。需要注入 AuditService 已经注入了，Clock 也注入了，没问题。
- controller 追加两个路由。注意静态路由先于参数路由：当前 controller 中 GET(':id/tasks') 等在前；我们追加的 GET(':id/gantt') 是参数路由，PUT(':id/tasks/:taskId/predecessor') 也是参数路由。静态路由先于参数路由：目前已有 GET('options')、GET('member-options') 在前面。新增的这两个都是参数路由，放在哪里？原则上参数路由在静态之后。现有代码中 GET(':id/status-logs') 后跟 GET(':id')；再后来 POST 等。新路由可以加在合适位置：GET(':id/gantt') 放在 GET(':id/status-logs') 之前或之后？只要不冲突。注意 Nest 路由匹配：`@Get(':id')` 会匹配 /projects/123，但嵌套路径 /projects/123/gantt 不会因为多一个路径段而冲突。所以顺序不是特别关键，但为了静态优先，我们可以在现有的 `@Get(':id/status-logs')` 后增加 `@Get(':id/gantt')`? 但这会匹配。Nest 按声明顺序遍历路由，对于路径段长度不同不冲突。PUT 前置任务路由可以用 `@Put(':id/tasks/:taskId/predecessor')`。

- DTO 追加：
  - SetPredecessorBodySchema: z.object({ predecessor_task_id: z.number().int().positive().nullable(), lag_days: z.number().int().min(0).max(5).optional().default(0) })。注意规格说 predecessor_task_id 必填正整数或 null。z.number() 对 number；null 需要 nullable。前端传 null 时 zod 解析？若直接 z.number().int().positive().nullable() 接受 number|null。但注意前置任务 id 是 bigint，但 JSON number ok。规格要求正整数。
  - PredecessorPathParamsSchema: z.object({ id: z.coerce.number().int().positive(), taskId: z.coerce.number().int().positive() })。

- Service 方法：
  - setTaskPredecessor(actor, projectId, taskId, dto)：先 getAccess，不可见 404，!can_manage 403；然后用 transaction 吗？规格说写操作、审计最好事务。我们使用 db.tx async(q) => { ... }。在事务内：查找项目状态？repository.findProjectForWrite? 现有有 findProjectForWrite 返回 status。用它能锁定项目。但 findProjectForWrite 返回 ProjectForWriteRow，查询 `FOR UPDATE`。可以用。不过它返回的字段没有 deleted_at？项目可见已经通过 getAccess。但为了状态检查需要 project.status。使用 repository.findProjectForWrite(q, projectId)，检查 status != active 则 throw RULE_TASK_STATE_INVALID '项目不是进行中'。但 tasks 需要检查，若 project 不存在其实 getAccess 已经处理。注意 findProjectForWrite 不检查 deleted_at；但 getAccess 已经判断 deleted false? 如果项目软删，getAccess 返回 visible false。好。

  - 查找任务：repository.findTaskForPredecessor(q, projectId, taskId) 返回 task 行（id, status?, project_id, predecessor_task_id, predecessor_lag_days）。规格要求仅需要任务存在且属于 project；可以不需要状态。返回行。若不存在 -> NOT_FOUND '任务不存在'。
  - 处理 dto.predecessor_task_id === null：清除前置，不需要检查前置。更新为 null,0，审计 before 旧值 after 新值，返回 {task_id, predecessor_task_id:null, predecessor_lag_days:0}。
  - 若 predecessor_task_id === taskId -> VALIDATION_FAILED '不能把自己设为前置'。
  - 检查前置任务：repository.findTaskForPredecessor(q, projectId, predecessorId) 复用同一个查询方法，能返回 task 行；若不存在或 project_id 不匹配或 status=cancelled -> 应该区分？我们查询语句要求 id=$1 AND project_id=$2，返回行；若行存在但 status=cancelled 会返回。所以 service:
    - const predecessor = await repository.findTaskForPredecessor(q, projectId, predecessorId);
    - if (!predecessor || predecessor.status === 'cancelled') throw VALIDATION_FAILED '前置任务必须是本项目未取消的任务'。
    但 findTaskForPredecessor 参数顺序要明确：规格要求方法 findTaskForPredecessor 查找任务。可能参数 (q, projectId, taskId)。内部 SQL `SELECT id, status, project_id, predecessor_task_id, predecessor_lag_days FROM task WHERE project_id = $1 AND id = $2`。这样能同时查当前任务和前置任务。注意 status 字段可能为 string。我们需要旧值 predecessor_task_id 和 predecessor_lag_days；从 task 行获取。

  - 成环检查：从新前置任务向上沿 predecessor_task_id 链，检查是否包含当前 taskId。规格推荐 repository.findPredecessorChain 返回 depth 或其他。DoD 要求 repository 中有 findPredecessorChain 方法。我们应该在 repository 中实现成环检查 SQL，返回 boolean 或 rows。规格 6.1 推荐递归 CTE：
    ```
    WITH RECURSIVE chain AS (
      SELECT predecessor_task_id FROM task WHERE id = $1
      UNION ALL
      SELECT t.predecessor_task_id FROM task t JOIN chain c ON t.id = c.predecessor_task_id
      WHERE c.predecessor_task_id IS NOT NULL
    )
    SELECT count(*)::int AS depth FROM chain WHERE predecessor_task_id = $2
    ```
    注意参数 $1 是前置任务 ID？ 规格中 SQL: where id = $1（起点为 predecessorId），然后 count WHERE predecessor_task_id = $2（当前 taskId）。 这样如果当前 taskId 是 chain 中任何节点的 predecessor_task_id，则成环？仔细：从 predecessorId 开始向上走（自己的 predecessor）。chain 行包含每个起始为起点的 predecessor_task_id。`count(*) WHERE predecessor_task_id = $2` 表示链上存在某个节点的前置是当前 taskId。若 predecessorId 的直接前置就是 taskId，则成环。这符合。我们可以这样实现：
    - repository.findPredecessorChain(q, predecessorId, taskId): Promise<number> 返回 depth。
    - 但 DoD 只要求方法存在，没有约束精确签名。也可以返回 boolean。
    - 为了避免递归 CTE 深度超过可能限制，限制用递归 CTE 自身无限？ PostgreSQL 递归 CTE 默认无深度限制但有循环检测实现？Postgres 递归 CTE 会检测递归项是否重复行并停止（默认？实际上 PG 的 WITH RECURSIVE 会抑制重复，但可能循环导致终止？它检测周期：如果递归查询产生已访问过的行，会停止）。但规格建议链长上限 60 防止绕环。为了安全，我们可以在 SQL 中加 depth 到 60。简单：
      ```
      WITH RECURSIVE chain AS (
        SELECT predecessor_task_id, 1 AS depth
          FROM task WHERE id = $1
          AND predecessor_task_id IS NOT NULL
        UNION ALL
        SELECT t.predecessor_task_id, chain.depth + 1
          FROM task t JOIN chain ON t.id = chain.predecessor_task_id
         WHERE chain.predecessor_task_id IS NOT NULL
           AND chain.depth < 60
      )
      SELECT count(*)::int AS depth FROM chain WHERE predecessor_task_id = $2
      ```
      这样若链长超过60不会检查更深；但按规格认为不成环。需要先判断 `predecessorId === taskId` 已经在 service 做，所以传入不会一样。如果 taskId 在链中某位置，count>0。这个方案不返回具体路径，只返回 count。但 PG 递归 CTE 在遇到 cycle 可能会停止？它不会无限，但 count 会检测到吗？数据中若当前 taskId 不是任何链中的 predecessor_task_id，count=0。若成环，因为递归抑制循环，仍会走完有限集。我们可以简单用 count。

      不过注意规格中 SQL 深度限制 60 是「走了 60 步还没到 taskId 也没到链尾 -> 视为不成环（防御性截断）」。所以加 depth < 60（允许最多 60 步）可以。

    - 但考虑 SQL 参数类型：$1 起点 id 是 bigint，$2 current taskId 也是 bigint。Postgres 参数 numeric，一致。没有类型问题。

  - 更新：repository.updateTaskPredecessor(q, taskId, predecessorId, lagDays, now)。SQL UPDATE task SET predecessor_task_id=$2, predecessor_lag_days=$3, updated_at=$4 WHERE id=$1。注意参数 $1=taskId bigint，$2=predecessorId 可能是 null（bigint 或 null），$3=lagDays int，$4=now timestamp。不会用同一个参数在不同类型位置。

  - 审计：写 before / after。
  - 返回 { task_id: taskId, predecessor_task_id: predecessorId, predecessor_lag_days: lagDays }。

  - 清除前置时 lagDays 应为 0，predecessor_task_id null。

  - `getGantt(actor, projectId)`：getAccess 可见即可，不可见抛 NOT_FOUND '项目不存在'。然后需要项目摘要 {id, code, name, status}。repository 需要一个查询项目 header；可以新增方法？规格只要求 listGanttTasks 方法，没有要求 findProjectForGantt。我们可以复用现有 repository.findDetailBase? 但 findDetailBase 需要 userId 和返回很多字段。我们只想要 active 项目基本字段，且不关心删除？getAccess 已经判断可见。但是 findDetailBase 会不会太慢？它会 join 聚合 tasks。为了甘特，我们还需要 tasks。我们可以直接使用 repository.listGanttTasks 返回任务列表，并且获取项目 header。可以调用 repository.findProjectForWrite? 不行，它返回 ProjectForWriteRow，用 FOR UPDATE 不好。可以用 repository.findDetailBase(this.db, projectId, actor.id) 获取 id, code, name, status; 但 findDetailBase 依赖 userId 计算 show_points 等，并 join tasks 聚合，代价可接受。规格说「甘特接口不限制项目状态，任何可见项目都能看」；可见即项目 exists and not deleted，findDetailBase 会返回。但如果 findDetailBase 内部没有过滤 deleted，它会返回软删项目吗？其 SQL 没有 WHERE deleted_at IS NULL，只 WHERE p.id; 软删项目 getAccess 已抛 404，所以不会调用到这里。但保险：如果 getAccess 可见 false 抛，没问题。所以可以复用 findDetailBase 获取 header。但 findDetailBase 的 pm_name/member_count 等我们不需要。可以获取。但要小心 findDetailBase 返回的 task 聚合可能抛错？不会。可是规格要求项目 header 只有 {id, code, name, status}，我们只需提取。用 findDetailBase 会有额外计算，可以接受。

    有没有更轻量的项目查询？现有没有。我们可以使用 repository.findProjectForWrite? 它需要 FOR UPDATE 且返回 ProjectForWriteRow 包含 id, name, status, pm_id, etc; 可以用，但不持有锁会在一个 SELECT 内加锁并保持到事务结束，这里没事务。FOR UPDATE 在事务外自动提交，锁立即释放。但 FOR UPDATE 要求必须在事务块中：PostgreSQL 如果不在事务中，SELECT FOR UPDATE 会报错 “SELECT FOR UPDATE cannot be used outside a transaction” 吗？在 pgb 中，一条查询语句默认是事务块，所以 SELECT FOR UPDATE 单独执行也可以。但 DbService.query 不在显式 BEGIN 中，PG 单语句自动事务可以。不过 findProjectForWrite 查询需要项目 ID，返回 status。可以，但不优雅。为避免加锁意外，我可以使用新 repository 方法? 但 DoD 要求四个方法，但没有禁止新增其它方法。不过任务范围说「追加 findTaskForPredecessor、findPredecessorChain、updateTaskPredecessor、listGanttTasks 四个查询方法」，并没有说只能新增四个。允许范围内 repository 可改。我可以增加一个轻量 `findGanttProject(q, projectId)` 方法，但这会偏离规格？规格没有要求，但如果使用 findDetailBase 就不用新增。更符合「不需要新 repository 方法」，但 findDetailBase 是需要用户 id 的，返回 detail。或许更好的方法是使用 `this.repository.findDetailBase(this.db, projectId, actor.id)`，提取 header 和 task_total 等，再调用 listGanttTasks。这不是大问题。

    检查项目状态：甘特接口不限制，所以只要可见即可。findDetailBase 会返回 status。好。

    但是 findDetailBase 里使用了 LEFT JOIN LATERAL 计算 progress 等，其中 `SUM(t.fixed_points)` 可能返回 numeric，但 task 表 fixed_points 存在。没问题。

    然后获取 tasks = await repository.listGanttTasks(this.db, projectId)。返回 tasks 映射格式：id, task_no, title, owner_id, owner_name, status, progress, start_date, due_date, predecessor_task_id, predecessor_lag_days。不需要 fixed_points, plan_days, category。

    返回 { project: {id, code, name, status}, can_manage, tasks }。

- Repository 实现：

  - findTaskForPredecessor(q, projectId, taskId): Promise<PredecessorTaskRow | null>。行接口包含 id, status, predecessor_task_id, predecessor_lag_days（predecessor_task_id 是 number|null）。SQL:
    ```
    SELECT id, status, predecessor_task_id, predecessor_lag_days
      FROM task
     WHERE id = $1
       AND project_id = $2
    ```
    参数顺序：taskId, projectId。也可 projectId, taskId。自定。

  - findPredecessorChain(q, startTaskId, targetTaskId): Promise<boolean> 或 number。我们返回 boolean。SQL:
    ```
    WITH RECURSIVE chain AS (
      SELECT predecessor_task_id, 1 AS depth
        FROM task
       WHERE id = $1
         AND predecessor_task_id IS NOT NULL
      UNION ALL
      SELECT t.predecessor_task_id, c.depth + 1
        FROM task t
        JOIN chain c ON t.id = c.predecessor_task_id
       WHERE c.predecessor_task_id IS NOT NULL
         AND c.depth < 60
    )
    SELECT count(*)::int AS depth
      FROM chain
     WHERE predecessor_task_id = $2
    ```
    参数 $1 = startTaskId (predecessorId), $2 = targetTaskId (taskId)。注意 `c.depth < 60` 限制递归步数：当 depth 为 59 时，还会递归生成 depth=60 的行？实际条件在递归项外部？ `WHERE c.depth < 60` 在递归项中，因此允许 c.depth 1..59 生成深度 2..60 的行；如果某节点在 depth=60 的前置仍非 null，则停止。符合最多走 60 步。

    但是 PG 递归 CTE 里需要有 `UNION ALL` 和终止条件。我们检查。

    返回 depth > 0。

  - updateTaskPredecessor(q, taskId, predecessorTaskId, lagDays, now): Promise<void>。
    SQL:
    ```
    UPDATE task
       SET predecessor_task_id = $2,
           predecessor_lag_days = $3,
           updated_at = $4
     WHERE id = $1
    ```
    $2 can be null; parameter type未知但 PG 可以将 null 匹配 bigint。

  - listGanttTasks(q, projectId): Promise<GanttTaskRow[]>.
    SQL:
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
    返回字段。date 经过 type parser 是字符串 'YYYY-MM-DD'，不必转换，但要确保如果 null? start_date/due_date not null，所以直接输出。predecessor_task_id 可能 null。progress int，type parser 不会转 number? integer (int4) pg 默认 number，即使没有注册，pg 返回 number，ok。predecessor_lag_days int number。服务层可以映射输出。

- Controller 路由：
  - uses `Put` imported from '@nestjs/common'? 当前 controller imports Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req。没有 Put。需要加 Put。
  - 但 wait: 任务要求追加 PUT。每个 operation 都要有 @RequirePerm? 控制器已有 @RequirePerm('project.view')，已足够；无需加。GET gantt 同级权限。
  - 添加：
    ```
    @Put(':id/tasks/:taskId/predecessor')
    async setTaskPredecessor(
      @Param(new ZodValidationPipe(PredecessorPathParamsSchema)) params: PredecessorPathParams,
      @Body(new ZodValidationPipe(SetPredecessorBodySchema)) body: SetPredecessorBody,
      @Req() request: AuthedRequest,
    ) {
      return this.projectsService.setTaskPredecessor(request.user, params.id, params.taskId, body);
    }
    ```
    返回 200 默认。
  - `@Get(':id/gantt')`:
    ```
    @Get(':id/gantt')
    async gantt(
      @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
      @Req() request: AuthedRequest,
    ) {
      return this.projectsService.getGantt(request.user, id);
    }
    ```

  注意静态路由先于参数路由：`@Get('member-options')` 已在 `@Get(':id/status-logs')` 之前；新路由参数多段，没影响。

- DTO:
  - 现有 ProjectIdParamSchema 已定义。我们可复用。Path params 需要两个。定义 SetPredecessorBodySchema 和 PredecessorPathParamsSchema。
  - 类型导出：
    ```
    export const PredecessorPathParamsSchema = z.object({
      id: z.coerce.number().int().positive(),
      taskId: z.coerce.number().int().positive(),
    });
    export type PredecessorPathParams = z.infer<typeof PredecessorPathParamsSchema>;

    export const SetPredecessorBodySchema = z.object({
      predecessor_task_id: z.number().int().positive().nullable(),
      lag_days: z.number().int().min(0).max(5).optional().default(0),
    });
    export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;
    ```
    但是 `z.number().int().positive().nullable()` 对 null 通过。但注意 z.coerce? body JSON 是 number，不是 string。不需要 coerce。

    规格 DoD 说 SetPredecessorBodySchema "predecessor_task_id 正整数或 null 必填，lag_days 可选 0～5 整数默认 0"。`z.number().int().positive().nullable()` 满足。

    注意 `predecessor_task_id` 如果传负数，positive 拒绝。如果传 null，通过。如果传 0，positive 拒绝。

    是否需要 `.refine` 保证 null 或正整数？不必。

- Service 类型导入：需要 import PredecessorPathParams? 控制器只需类型。Service 方法参数 dto 类型可以使用 interface 或 import SetPredecessorBody。现有 service 已导入 ProjectsDto 中的一些类型。我们加导入。

- projects.module.ts：现有已导入 AuditModule，Service 已注入 AuditService。无需改。但任务文件范围包含 projects.module.ts，我们或许不修改。如果需要，我们输出原文件。文件范围包括它，但「若已导入 AuditModule 则不动」。所以不修改，只需输出当前内容以符合文件块输出要求？输出格式要求“每个文件一个块，整文件内容”。我们需要输出所有允许范围内我们实际写了哪些路径的文件。如果我们不修改 projects.module.ts，那就不输出它。元信息 files 列出我们实际输出的文件。任务允许范围内，但不是说必须输出所有允许文件。我们是补充。不应为了凑文件输出未改文件。

  但审核可能期望模块文件若未改动就不输出。我们应该只输出修改的文件。

- 契约：docs/api/paths/projects.yaml 需要追加两个路径。由于文件很长，我们需要输出完整修改后的 projects.yaml，包含已有内容和新增两个路径。注意不能有 $ref 到 paths。现有内容已有 anchors，我们没有修改它们。新增路径完全内联。

  新增路径位置：可以追加在文件末尾。

  注意 YAML 语法：新增 /projects/{id}/gantt 和 /projects/{id}/tasks/{taskId}/predecessor。注意路径顺序：OpenAPI 中路径可以任意，但为避免歧义，具体路径可以放前。我们追加时直接放末尾。

  路径操作参数必须每个 operation 内联写 parameters。不能使用同级 path 的 parameters。

  Get gantt 响应 schema 内联定义 tasks 数组对象。
  Put predecessor 请求体和响应内联。

  权限：401/403 响应 $ref 到 components/responses。

  错误响应：新增 VALIDATION_FAILED 400、PERM_FORBIDDEN 403、NOT_FOUND 404、RULE_TASK_STATE_INVALID 422。可直接内联错误对象或 $ref components/responses？可以使用 allowed #/components 的 responses，但现有 components/responses 有没有 BadRequest 等。$ref 到 '#/components/responses/...' 是可以的。我们可以对 400 使用 '#/components/responses/BadRequest'；对 401/403 使用现有。对 404 使用 NotFound。对 422 需要内联。目前项目中 422 都内联错误对象。我们遵循。

  注意任务要求：“契约硬性要求：docs/api/paths/projects.yaml 里禁止用 $ref 指向 '#/paths/...'… 需要复用的结构直接内联写出，路径参数在每个 operation 里内联写 parameters。只允许 $ref 到 '#/components/...'。” 因此，我们可以对 401/403/404 使用 $ref '#/components/responses/Unauthorized' 等。已存在。

- Test 文件：`apps/api/test/projects-gantt.spec.ts`。需要新建。不能修改 helpers。用 Vitest。要参考规范用例表格 11 个。需要构建测试数据库，使用方法：createTestDatabase/resetDb/createTestApp。测试文件路径 `apps/api/test/projects-gantt.spec.ts`。

  需要看现有 test/helpers 文件签名：createTestDatabase, resetDb, createTestApp 已提供。我们还看到 `support-handler-only.spec.ts` 示例。但我们需要进一步了解如何创建角色、权限、用户、项目、任务等，尤其 app_user 外键等。但我们可以按示例。

  需要确保测试能通过。测试中不能用 skip/only/todo。要覆盖 11 个用例。

  但是这里没有给出已有测试项目 seed 逻辑，但我们已参考 support-handler-only.spec.ts 的部分。据该示例，他们直接 SQL 插 role，grant 权限，插 user。我们需要权限码 project.view、project.edit 等，role_permission 从 permission 表 grant。permission 表应该已 seeded。示例中 grant 使用 `INSERT INTO role_permission ... SELECT $1, id FROM permission WHERE code=$2`。这需要 permission 表存在。项目权限码有 project.view/project.create/project.edit/project.delete。我们需要清楚权限 code 是否存在。根据规格，经理有 project.view + project.create + project.edit + project.delete。说明权限表中已有这些 code（项目模块之前任务已建）。我们只 grant。boss 权限 '*' 应在 shared 解析中特殊？数据库角色 permission 可能没有 '*' 这个 permission code。`resolveEffectivePermissions` 对角色 perms 包含 `'*'` 会视为？project-access.ts hasPermission 视为。但角色权限在数据库里需要存 '*' 字符串。role_permission 的 permission_id 关联 permission 表，permission 表中可能没有 '*' code？规格 5 行中 boss 权限 '*'，表示 direct roles 中有 `'*'`，但实际系统的 BOSS 角色可能特殊。spec 测试数据说 “boss：权限 '*'，数据范围 all”。如何赋予角色 '*'？或许权限表中已有 code='*'？因 resolveEffectivePermissions 基于 role.permissions 数组来自 role_permission join permission p。若 permission 表有 code='*' 则可以 grant。但我们不确定是否已存在。如果不存在，不能 insert 新 permission 行（任务说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant”）。这意味着可能之前测试或 seeds 有 '*' 行？或者我们可以手动 insert？规格说“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。”这句话可理解为：boss 的 `'*'` 权限可以往 permission 表插新行？由于测试需要 boss 拥有 '*'，而 permission 表可能没有 '*'，我们需要插入一行 code='*'。但任务 DOD 和规格第 7 节措辞：“除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant。” 这暗示我们确实需要给 boss 的 '*' 插入 permission row（或者已存在）。如果要插，我们在测试文件里 SQL INSERT INTO permission (code, name, description) 并捕获 id 再 grant。需要知道 permission 表结构和约束。我们没有签名清单里 permission 表结构，但 migrations 应该定义了。我们可以合理假设 permission 表有 id, code, name, description 等，并且 code unique。测试中可以直接插入。我们需要检查是否已有 code='*'，避免冲突。可以：
      ```
      INSERT INTO permission (code, name, description)
      SELECT '$*', '全部权限', '全部权限'
      WHERE NOT EXISTS (SELECT 1 FROM permission WHERE code = '*')
      RETURNING id
      ```
      然后 grant 给 boss 角色。这样安全。
    但 boss 数据权限 all，role.data_scope='all' 即可。

    另一个思路：可能 `resolveEffectivePermissions` 会处理 BOSS 角色？但不太可能。所以测试中插 '*' 是对的。

  需要更多测试细节：
    - Field `insertUser` 需要 roleId，创建 user 并 user_role。
    - Project member 插入：`project_member` 表主键 project_id,user_id。项目需要 created_by，PM 需要 app_user id。任务需要 owner_id, period_id, work_type_code 等，必须满足 NOT NULL。示例 task 表结构有许多 NOT NULL 字段。测试中插 task 需要准备 work_type_code、work_type_snapshot、dod_snapshot、fixed_points、priority、status、start_date、due_date、plan_days、created_by、period_id。还有 category。我们要构造 SQL。注意 project_id 可空。我们需要 period 行，因为 task.period_id not null。要插入 period 行。需要知道 period 表结构。规格 3.2 说 period_id 外键 references period(id)，需要插入 period。我们没有 period 表结构，但可以合理假设：period(id bigint generated always as identity, month text unique not null, ...)。但需要确保插入的字段满足非空。最稳妥是查看已有 migrations。虽然任务没给出 period 表结构，但我们可以在迁移中看到？没有贴出 000x period。但我们可以从测试示例猜测？看 support-handler-only 例子中没有插 task。我们没有现存 projects 测试（不可读）。我们需要了解 `period` 表结构以写测试。没有签名清单，但测试文件我们可以用 SQL 查询 information_schema？不行。但我们应该需要知道字段以便插入。我们可以根据常识和之前的任务（已有 projects-read/write tests）推测。由于这些测试文件是只读，我们不能读，但我们作为模型看不到。我们只能依赖任务卡给出的信息。任务卡没有给出 period 表结构。但为了插入 task，需要 period 行。或许可以避免直接插 task？不行，测试必须插任务。

    我们可以使用「测试 SQL 同一个 $n 不要用在不同类型位置」的提醒。我们需要知道 period 表可能有哪些 NOT NULL 列。我们看 migrations 是否列出？任务卡没有贴全 migrations，只贴了 0021_project.sql 和相关 task 创建。但 task 表来自 0005_plan_task.sql？其中引用了 period(id) 外键，说明 period 表已存在。通常 period 表结构可能在 0004。我们不知道。可以合理设计插入 minimal columns:
      `INSERT INTO period (month, status, ... ) VALUES ($1, ...) RETURNING id`。没有把握。
    这会导致测试无法可靠编写。这可能是 NEEDS_CONTEXT 吗？但任务要求很高，且我们应完成。但作为专家，我们应该尽量用提供的上下文。也许测试中可以通过查询 `period` 现有 seeds 或使用已有 helper? 没有。

    再检查任务卡内容：在「现有代码签名清单」中提到了 `findPeriod` 方法，但没有表结构。在测试帮助文件里没有插 period 的示例。这个任务 PRJ-04B 是前后接续，前面已存在 projects-read.spec.ts 等测试，它们必然插入了 task。虽然我们不能读那些文件，但审核可能运行我们的测试和已有测试。如果我们的测试 SQL 与 schema 不匹配，会失败。

    我们是否可以从 migration 名称推测？通常项目有 `0004_period.sql` 之类。我们不能读。但作为 model，可合理猜测：`period` 表常见列：`id bigint generated always as identity primary key, month char(7) not null unique, status text not null default 'draft', ...`。但插入时未指定其它非空列可能报错，尤其若有 check/default 就可以。我们的插入只需满足非空约束，无关列可以省略（如有默认）或者列可空。若有非空且无默认，我们必须提供。所以必须知道 NOT NULL 列。

    进一步检查系统：task 创建需要 period_id 外键，但也许可以在插入 task 时不填 period_id? 不行，NOT NULL。因此必须创建 period。我们可以用 `INSERT INTO period (id, month) VALUES (DEFAULT, $1) RETURNING id`。若 period 表还有非空列无默认（如 status），会失败。但大多数项目 period 表可能有 `month text not null unique`，以及 `status text not null default 'draft'`，也许正好。

    我们看已有 `acceptance.repository.ts` 里 `findPeriod` 返回 `{id, month}`，说明 period 至少有 id, month。`period-ensure.handler` 确保 period 行存在，可能只需月份。所以插入 `INSERT INTO period (month) VALUES ($1) RETURNING id` 很可能足够。若还有其他非空列无默认，handler 也会插入时提供默认。我们试一下。

    还有 `task.work_type_code` 需要引用 work_type 表吗？task 表 work_type_code 只是 text not null，没有外键？结构：`work_type_code text not null`，还有 `work_type_snapshot jsonb not null`。不要求外键。可以填 `'DEV'` 等任意字符串。`category` 可 'A'。`dod_snapshot` 可 '[]'::jsonb。`fixed_points` numeric。`priority` 'P2'。`status` 可随意。`start_date`/`due_date` date。`plan_days` numeric 0.5。`progress` integer。`is_cross_month` false default, is_sampled false default, source_type null, source_id null。`created_by` app_user id。`period_id` 需要。`task_no` unique。

    所以插入 task 需要这些字段。我们可以写 helper `insertTask(...)`。

    Period 表结构未知，但我们可以通过 `INSERT INTO period (month) VALUES ($1)` 来试。若 period 有其他非空列，我们会失败。为增加可靠性，可以查询 period 表列信息？不能依赖动态执行？测试可以在 beforeAll 中先查询 information_schema 来获取列？不，测试应该稳定。我们无法在测试运行时动态构造列（可能会写复杂代码）。或者我们使用 `INSERT INTO period (month) SELECT $1 WHERE ...` 不能忽略非空。

    或许在已有 migrations 中，period 表所有其他列有默认或可空。我们可以相信这一点。因为 `period-ensure.handler` 只按月份创建 period，不可能需要额外必填字段，否则 handler 需提供。合理。

  还有权限表结构，permission 表可能 `id bigint identity`, `code text unique`, `name text not null default ''`, `description text not null default ''`, `is_active boolean default true`。插入 code 即可。

  app_user 插入时示例只需要 username, display_name, password_hash, status, primary_role_id, token_version。其他可空或默认。没问题。

  org_unit 相关：组长数据范围 group 要看组内含 eA、eB。我们需要设置 org_unit 来让 group scope 包含 eA eB? 规格说组长 group 内含 eA、eB。但 getAccess 可见性依赖 data scope 的 `inScope` 判断。对于组长 group scope，项目 P1 pm=eA，成员 eB。若组长 org_unit 的组是 eA、eB 所在 org_unit 的父？需让 `isProjectInScope` true。我们测试用例 10 组长只读可看 gantt，需要组长能通过 group scope 看到 P1。规格矩阵说组长 group，组内含 eA eB。需要正确组织 org_unit。

  我们需要了解 org_unit 表结构。spec 没有给出，但 repository 的 GROUP_SCOPE SQL 使用了 `app_user.org_unit_id` 和 `org_unit(id, parent_id)`。我们可以构造：
    - 创建 org_unit 根节点（parent_id null）: group? 需要 org_unit 表有 id,parent_id,name?,created_at。
    - eA, eB, group_leader 的 org_unit_id 都指向一个 org_unit。
    - 组长 group scope 的 scopes? 数据范围 group 不是看 org_unit 树上自己组内的上下级？SQL：`direct_units AS (SELECT org_unit_id FROM me UNION SELECT child.id FROM org_unit child JOIN me ON child.parent_id = me.org_unit_id)` 所以组长所在 org_unit 及其子 org_unit 才属于 group。如果 eA/eB/组长都在同一个 org_unit，组长 me.org_unit_id 等于该 unit；direct_units 只包含该 unit（不含自己? 它包含 me 的 org_unit 和子节点，但没有包含兄弟）。这样 scope_users 包括组长自己、以及同 org_unit 的所有用户，因为 `scope_users` join `direct_units du ON u.org_unit_id = du.id`，而 direct_units 包含 me.org_unit_id。因此同 unit 的用户都可见，eA/eB 同 unit 即可。这点 ok。
    - 对于团队 scope 不相关。
    所以只需创建一个 org_unit 行并让 eA,eB,group_leader 的 org_unit_id 指向它。项目 P1 pm=eA, member=eB。eD 不在此 org_unit，并且不是成员，所以 group_leader 看不到 eD 相关项目。

    项目 P2: pm=其他用户（比如 manager 或单独工程师），用于跨项目前置。可简单将 pm=manager 用户，成员? 不需要 put 测试用户 eA 要能看到 P2 吗？用例 3 eA 登录，任务 B(P1), D(P2) 存在，PUT P1 任务 B 前置 D 应返回 400 跨项目。eA 需要能访问 P1（自己 PM）和 P2？不需要访问 P2，只需要任务 D 存在且 project_id=P2。setTaskPredecessor 中 eA 操作的是 P1，getAccess(P1) 通过。前置任务查询 `findTaskForPredecessor(q, P1, D)` 查不到（因为 D.project_id=P2）所以返回 400 跨项目。无需访问 P2。因此 P2 的 pm 可以是 manager 或 eD，未要求。

    任务插入：每个 task 必须有 task_no 唯一。我们可以使用简单编号。

  需要准备 app 和 cookie。fastify.jwt.sign 需要 secret？示例 `cookie(userId,username)` 使用 `fastify.jwt.sign({ sub: userId, username, tv: 0 })`。fastify instance from app.getHttpAdapter().getInstance()。与 support-handler-only 一样。

  测试用例顺序：beforeAll 建库建角色用户项目任务。但有些用例需要修改任务状态等。由于每个用例尽量自建所需任务，避免顺序影响。我们可以在每个用例内用 SQL 直接插入新任务，或者重置任务 predecessor。为了独立性，尽量每个用例自建任务。但项目 P1、P2、用户等可以 beforeAll 创建。任务 A/B/C/D 等在 beforeAll 创建。用例 1 设置 B 前 A 可能影响用例 2/5 等。为避免顺序依赖，我们可以使用独立项目/任务？但用例列表已经按顺序，且要求每个用例尽量自建所需任务。我们可以在 beforeAll 中创建初始 A,B,C,D；用例 1 后 B 有前置 A；用例 2 清除 B 前置；用例 5 需要 A 和 B，用例 1 给 B 前置 A，然后尝试 A 前置 B 成环。但这依赖用例 1。规格说用例尽量自建；不一定必须完全独立，但不要顺序相互影响。为避免问题，我们可以在用例 1 中自建独立任务 E/F？但用例描述写 A/B。不过我们可以按用例顺序：beforeAll 创建 A,B,C,D；用例 1 设置 B 前置 A 成功；用例 2 清除 B 前置；用例 5 再设置 B 前置 A 然后设置 A 前置 B 成环。这个顺序可以。但用例 3,4,6 可能改变 B 吗？用例 4 自身设 B 前置 B 应该不会成功，不会改变。用例 3 跨项目设置 B 前置 D 失败，不改变。用例 6 lag 6 失败不改变。用例 7/8/9/10/11 只读。所以顺序上只有用例 1 改变 B，用例 2 清除 B，用例 5 再次设置 B 前置 A 并尝试 A 前置 B。我们可以按描述顺序执行。

  但用例 2 标题是「清除前置 → null」，前置要求 B 已有前置 A。测试列表顺序在前：case 1 设置成功，case 2 清除。我们按顺序。之后 case 5 再设置 B 前置 A，并 A 前置 B 成环。这要求 B 无前置开始，case 2 已清空，OK。

  不过用例 10 组长只读 gantt 检查 tasks 非空并含 A、B? 在前面的用例后，B 前置关系可能被 case 5 修改为仍 B 前置 A。没问题。gantt 不返回前置关系? 它返回，但组长看 tasks 非空即可。

  我们在测试中要注意重置 B 前置。good.

  我们需要知道 `fastify.jwt.sign` 的前置是否要求 `tv` 字段。从示例使用 `tv:0`。app 的 AuthService 验证 payload 时查找 token version。我们创建的 app_user 有 token_version=0。所以 `tv:0`。OK。

  权限体系：AuthGuard attachPermissions 会调用 permissionService.runInRequestContext。测试中 app 全局 guard 应该会处理。

  但问题：`createTestApp` 在 database 中插入 system_setting init.completed。resetDb 也插入。我们在 beforeAll 中 build app 前先 createTestDatabase，然后 resetDb(pool)（其实新建库已经是空的，resetDb 清空并插入 init.completed），再 createTestApp({databaseUrl: db.url})。这会不会重复插入 init.completed? resetDb 清空所有业务表并插入 init.completed；createTestApp 也会插入 init.completed，没问题。

  根据 helper 示例，support-handler-only 可能先 createTestDatabase，然后 resetDb，然后 createTestApp。我们可以这样。

  测试必须处理未配置数据库时明确报告未运行；helpers 会抛 TestDatabaseUnavailableError，Vitest 会失败？要求“未配置数据库时集成测试必须明确报告未运行，不得静默通过”。helpers 已经做。我们不要吞错误。

  现在考虑 service 中 `setTaskPredecessor` 使用 db.tx。在事务中，用 repository.findTaskForPredecessor 不使用 FOR UPDATE，但更新前置关系应该检查并发？任务未要求并发锁定。可以做（但项目状态用 findProjectForWrite FOR UPDATE）。我们使用 findProjectForWrite 锁项目行确保状态不可变，且使用 UPDATE task 条件更新。但 UPDATE 不检查影响行数，不过我们已查到任务。OK。

  需要确认 findProjectForWrite 使用 FOR UPDATE 会锁项目。service 内先 getAccess 后，事务里 findProjectForWrite 检查 status active。若项目状态在 getAccess 后改变，锁会等待，之后读取最新 status 判断，安全。返回 ProjectForWriteRow 含 status。注意 getAccess 判断后，如果项目完成后才获取锁，会 fail active check，正确。

  如果项目被软删，findProjectForWrite 可能找不到？findProjectForWrite SQL `SELECT ... FROM project WHERE id=$1 FOR UPDATE` 不排除 deleted_at，仍返回行。那仍然活跃？如果我们 after findProjectForWrite 再判断 if current.status。getAccess 已确保可见，事务中获得锁会看到最新状态。软删项目仍可见吗？getAccess 是在事务外，若软删发生在 getAccess 后、事务前，事务中仍然可以找到但项目可能 deleted；findProjectForWrite 不检查 deleted_at，所以仍可能更新。但这是边缘并发。若要安全最好检查，但任务不必。我们可以选择使用 findProjectForWrite，忽略。但此时即使 deleted_at 已不为 null，status 可能 active，写入会成功。这是否重要？ spec 没有要求处理这种并发。但项目已软删但 visible false 时，事务开始后 getAccess 已过。我们可以接受。

  但 findProjectForWrite 需要事务 q。在 service 里 start db.tx，在其中调用 findProjectForWrite。不过 getAccess 是在事务外调用（会执行多次 query）。这个没问题。

  事务里调用 `this.repository.findProjectForWrite(q, projectId)`，如果项目不存在，返回 null -> NOT_FOUND '项目不存在'（虽然 getAccess 已确认可见）。OK。

  还需要检查项目 status: 如果 status !== 'active' -> throw RULE_TASK_STATE_INVALID '项目不是进行中'。

  注意 `AppError` 构造函数第四个参数 httpStatus 可覆盖。规格中 RULE_TASK_STATE_INVALID 默认 422? 错误码表显示 RULE_TASK_STATE_INVALID 422。我们不需要传 httpStatus；默认应该已经映射为 422。使用 `new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中')`。

  权限错误用 `PERM_FORBIDDEN` 默认 403。

  对于 `VALIDATION_FAILED` 默认 400。不用传 httpStatus。

- Service 返回类型：可以推断。不需要显式。

- Repository 新增方法应放在 ProjectsRepository 类内，方法靠近相关任务查询。我们需要添加 SQL 常量。放文件顶部。

- `findPredecessorChain` 返回 boolean 或 number。考虑用 `Promise<boolean>`。

- 在 repository 里需要新增接口类型，例如 PredecessorTaskRow, GanttTaskRow。可加在现有接口区域。

- 测试文件的导入路径：从 `./helpers/test-app` 和 `./helpers/test-db` 导入。测试路径 `apps/api/test/projects-gantt.spec.ts`，所以 import './helpers/test-app'。与服务相同。

  需要 import pg? 或许使用 db.pool.query。我们从 test-db 返回的 `db.pool` 是 pg.Pool。可以使用。

  测试中需要 `beforeAll`, `afterAll`, `describe`, `expect`, `it` from vitest。

  需要 `FastifyInstance` type from fastify。

  写 helper functions：
    - `cookie(userId, username)`
    - `inject(method,url,userId,username,payload?)` 支持 PUT 和 GET。示例只支持 GET/POST，但我们有 PUT。扩展 method type `'GET'|'POST'|'PUT'|'DELETE'`。
    - `seedRole(code,scope)`: 插入 role。
    - `grant(roleId, code)`: 插入 role_permission 从 permission。若 code='*'，permission 表可能没有，先 ensureWildcardPermission。
    - `ensureWildcardPermission()`: 插入 permission code='*' 若不存在，返回 id。
    - `insertUser(username, roleId, orgUnitId?)`: 插入 app_user，可选 org_unit_id。需要 roleId。同时插入 user_role。
    - `insertProject(code, name, pmId, status?, createdBy)`: 插入 project 需要 created_by，deliverables default '[]'。spec 插入可能需要提供所有无默认非空字段？project 表的 name, pm_id, created_by，还有 code unique。我们提供 code,name,pm_id, created_by,status maybe。description/difficulty/priority/deliverables 有默认。paused_at null。所以 insert `INSERT INTO project (code,name,pm_id,created_by,status) VALUES ($1,$2,$3,$4,$5) RETURNING id`。
    - `insertProjectMember(projectId,userId,role)` 插入。
    - `insertPeriod(month)`: `INSERT INTO period (month) VALUES ($1) RETURNING id`。
    - `insertTask(...)` 插入 task，需要字段。可以写辅助函数，接收 task_no, project_id, owner_id, period_id, status, start_date, due_date，还需要 created_by。为其默认 category 'A', work_type_code 'DEV', work_type_snapshot '{}', fixed_points 0, priority 'P2', plan_days 1, progress 0, dod_snapshot '[]', is_cross_month false, is_sampled false。由于 status enum，我们给具体值。
      SQL:
      ```
      INSERT INTO task
        (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
         fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot,
         is_cross_month, is_sampled, created_by, period_id, predecessor_task_id, predecessor_lag_days)
      VALUES
        ($1,$2,$3,$4,'A','DEV','{}'::jsonb,0,'P2',$5,$6,$7,1,0,'[]'::jsonb,false,false,$8,$9,
         COALESCE($10::bigint, NULL?...
      ```
    这样 $10 类型问题？需要仔细避免同一 $n 用在不同类型。我们会为 predecessor_task_id 显式 `$10::bigint`。但 SQL 中 `$10::bigint` 只出现一次，可以。如果传 JS null，cast 也是 bigint 允许 null。
    但为了简单，可省略 predecessor columns，让默认 null,0。SQL 更短。插入时不需要设置前置，除非测试特定。可在每个用例需要前置时用 UPDATE。所以 insertTask 不设置前置。

    这样 task SQL:
    ```
    INSERT INTO task
      (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
       fixed_points, priority, status, start_date, due_date, plan_days, progress, dod_snapshot,
       is_cross_month, is_sampled, created_by, period_id)
    VALUES
      ($1,$2,$3,$4,'A','DEV','{}'::jsonb,0,'P2',$5,$6,$7,1,0,'[]'::jsonb,false,false,$8,$9)
    RETURNING id
    ```
    注意 `$5` status text, `$6` start_date date, `$7` due_date date, `$8` created_by bigint, `$9` period_id bigint. 无重复类型问题。由于 `$4` project_id 可能 null（bigint）。参数列表传 null 时 PG 根据列类型推断。Postgres 对 `$4` 单次使用可推断。没问题。
    - 默认 `fixed_points` numeric literal 0? `0` OK.
    - `plan_days` numeric literal 1 OK.
    - `progress` int 0 OK.
    - `is_cross_month` boolean false OK.
    - `is_sampled` boolean false OK.

    注意 `status` 参数值：task 状态包括 'draft','todo','active','blocked','pending','accepted','rejected','cancelled','closed'。我们可用。

  - `insertOrgUnit(name?)` return id。

  测试中多个 SQL 执行可用 db.pool.query。

  beforeAll 中：
   - db = await createTestDatabase();
   - await resetDb(db.pool);
   - app = await createTestApp({ databaseUrl: db.url });
   - fastify = app.app.getHttpAdapter().getInstance();
   - 建角色/权限/用户...
   - 插入 period。
   - 插入项目 P1/P2。
   - 插入任务 A/B/C/D。
   - 保存 ids。

   afterAll 中：await app.close(); await db.drop(); 以及 stopTestDatabaseServer? helper 没有说明必须，但 test-db 导出 stopTestDatabaseServer。可选调用。示例可能不调用? 我们看 helper 有 stopTestDatabaseServer 导出。可以调用。但 TestDatabase.drop 会不会也停服务器？看 test-db: drop 只 drop database，不回退 fallback server，需要 stopTestDatabaseServer。我们在 afterAll 中 await db.drop(); await stopTestDatabaseServer().catch(()=>{})。但谨慎：其他测试文件也可能共用一个 fallback server? 每个文件 createTestDatabase 可能启动 server global promise。stopTestDatabaseServer 会停止 global server，可能影响并行其他文件。测试运行器可能串行？不确定。在 Vitest 中不同测试文件多线程/子进程？每个测试文件独立进程？没必要调用。我们只在当前文件调用可能影响其他文件。最好不调用 stopTestDatabaseServer，让测试进程退出时结束服务器。现有测试示例未显示。为了安全，不调用 stopTestDatabaseServer。只用 db.drop() 清理数据库。fallback server 由 helper 管理。这个决定没问题。

  需要注意 resetDb 使用 db.pool 传 pg.Pool。可以。

  关于权限：经理角色需要 project.view/project.create/project.edit/project.delete。但我们测试中并没有经理登录（用例矩阵中没有经理用例，但角色存在可不需要）。我们可以按规格建立所有角色，但用例只使用 eA/eB/eD/sales/boss/group_leader。经理可能未用，但建立无妨。最小化可只建所需角色：boss, manager? 不用，但规格测试数据定义 manager，可建。但我们任务保证已有测试 projects-read 等可能依赖这些？我们的测试独立，不会共享。所以可以建足够。

  Role data_scope 列名？示例 seedRole 用 `data_scope` 自 scope。role 表可能存在 data_scope 类型 text with check? 我们的 fine。
  user_role 需插入 `user_id, role_id, is_primary`。示例。

  app_user 的 primary_role_id 设置 roleId？示例 insertUser 在 app_user 里插入 primary_role_id=roleId，又插入 user_role。我们跟随。但没有 primary_role_id 指向 role 且 role 存在。good。

   `org_unit_id` 插入 app_user 需要提供？可空。我们可以 null，然后 group_leader group scope eA/eB 需要在同一 org_unit。所以设置 all three 相同 org_unit。Sales/eD 其他 unit or null。

  关于 boss 权限 '*' 需要 grant。可如下：
    ```
    async function ensureWildcardPermissionId(): Promise<number> {
      const existing = await db.pool.query<{id:number}>(
        `SELECT id FROM permission WHERE code = '*'`
      );
      if (existing.rows[0]) return existing.rows[0].id;
      const inserted = await db.pool.query<{id:number}>(
        `INSERT INTO permission (code, name, description) VALUES ('*', '全部权限', '全部权限') RETURNING id`
      );
      return inserted.rows[0]!.id;
    }
    ```
    然后 grant role_permission。boss role data_scope all，并 grant project.view? '*' 在 hasPermission 中包含所有，但 AuthGuard 检查 @RequirePerm('project.view') 时，它可能使用 `permissions.includes('*')` 吗？需要看 AuthGuard 的 attachPermissions 和 canActivate 逻辑。我们没看到 AuthGuard 内部，但根规则说“BOSS 恒拥有全部权限（有效权限为通配符 '*'）和全部数据范围；凡是直接用 permissions.includes('某个权限码') 判断的地方，都要把 '*' 视为拥有该权限。” 所以 AuthGuard 如果直接 includes 或许会？但也许 @RequirePerm 的 AuthGuard 会特殊处理 *。不管，Boss 应该可以通过。但若 permission 表没有 '*'，resolveEffectivePermissions 返回 permissions 包括 '*'? 仅当 role_permission join permission 包含 '*'，所以需要插入 permission row。如果 shared 的 resolveEffectivePermissions 对 'boss' 有特殊处理？未知。但插入 '*' 保证。

    不过还要检查 role_scope 是 all。OK。

   Need to ensure granted project.view for roles:
     eA/eB/eD/group_leader need project.view. What about manager? if not used. We may not create manager.
     We'll create roles:
       boss: data_scope all, grant '*' after adding wildcard.
       leader: data_scope group, grant project.view (maybe project.view only).
       engineer: data_scope self, grant project.view.
       sales: data_scope self? related? spec says sales no project permission. We can data_scope 'related' or 'self'; no project perms.
     Then users:
       eA, eB, eD, group_leader, sales, boss? We may not need boss login except maybe not. We'll create boss user but no case uses boss? 用例 11 sales; 没有 boss 用例。我们可以不创建 boss user，但角色 boss for permission matrix not used. We can skip boss to save; but spec says roles with boss. However test matrix includes no BOSS case. Not necessary. But maybe D2 says第7节用例全部存在；第7节用例列表没有Boss用例。So we can skip boss. But DoD and spec list boss in roles. To be safe, we can create and maybe use in some extra? Not needed. We can create boss role/user anyway.

     But keep manageable.

   Task A/B/C/D 具体创建：
      P1 pm = eA, P2 pm = manager or eD? We'll create a separate user `other_pm` with project.view maybe self and project.create? Actually P2 just needs pm. It can be eD. We'll use eD as pm for P2, but eD not in P1 and not group leader. That's fine. Then P2 pm=eD. eD has project.view self; P2 visible to eD; not relevant. But P2 project needs created_by etc. P2 pm=eD. For test 8 eD non-member P1 -> 404. fine.
      For task D (P2, owner_id maybe eD or other), insert.
      Task A, B, C (P1). Owner can be eA or eB. Use eA owner. Task C status cancelled.

      Period one row month '2025-01'. All tasks period_id same.

      For task insert, project_id for P1/P2.

   User orgUnits: create one org_unit and set eA/eB/group_leader org_unit_id to it. eD/sales null or different.

   Need `app_user` insert has `username` unique. Use usernames like 'ea','eb','ed','leader','sales','boss'. display_name same.

   `cookie(userId, username)` uses fastify jwt sign tv=0. But app_user token_version default 0 since insert includes 0. Good.

   Inject method should include 'x-requested-with':'rdw' for PUT (write). Our GET doesn't need. For PUT, include.

   Response JSON parse with `response.json<any>()`? Avoid `any` in code? Test code can use `response.json<{...}>`. We can define interfaces.

   But TypeScript strict: avoid any. Use `response.body` and JSON.parse with typed? Helper provides `json<T>()`. Use it.

   Our tests will need to read JSON. Example support uses `res.json<...>()`. We'll follow.

   TypeScript type for `db.pool.query<IdRow>` etc. We need import type { QueryResultRow }? Not necessary.

   `fastify.jwt.sign` requires type augmentation? The support example didn't. We can cast? We'll use `fastify.jwt.sign({ sub: userId, username, tv: 0 })` as in example.

   Ensure no `any` type. Use interfaces for response shapes.

   Potential issue: `fastify` instance type from `app.app.getHttpAdapter().getInstance()` may be `unknown` typed as FastifyInstance. The helper's `createTestApp` returns `TestApp` where `app` is NestFastifyApplication. We can do:
     const fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
   Need import type { FastifyInstance } from 'fastify'.

   `cookie` function:
     const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
     return `rdw_session=${token}`;
   But AuthService verifyPayload may check token version; tv maybe 0. Fine.

   `inject` function perhaps method 'PUT' support. We'll type method union.

   Need when payload includes null in JSON (predecessor_task_id: null), `JSON.stringify({ predecessor_task_id: null })` okay.

   For GET gantt responses, expected body.

   Test assert:
    case 1: 
      let res = await inject('PUT', `/api/projects/${P1}/tasks/${B}/predecessor`, eA, 'ea', { predecessor_task_id: A, lag_days: 2 });
      expect(res.statusCode).toBe(200); body = res.json<{task_id:number;predecessor_task_id:number|null;predecessor_lag_days:number}>();
      expect(body).toEqual({...});
      then GET gantt as eA, tasks.find(t=>t.id===B) => predecessor_task_id=A, lag=2.
    Case 2:
      beforeEach? Since case1 already set B pred=A; case2 then clear. We can rely. We'll put case2 after case1; clear.
    Case 5:
      Before case5, we need B pred=A again (case2 cleared). In case5, first PUT B with pred A (success), then PUT A with pred B expect 400 and code VALIDATION_FAILED. But after case5, A pred B fails so B still pred A. fine.
    Case 3 cross project: current B may have pred A maybe from case1/5; but setting to D fails; body returns 400. Will it matter that B already has pred A? It should still query predecessor D and fail before update. Good.
    Case 4 self: B may have pred A but setting B pred B fails before update; no change.
    Case 6 lag 6: B may have pred A; body lag 6 invalid DTO; controller ZodValidationPipe may reject before service, returning 400 VALIDATION_FAILED. Need ensure body passes schema? SetPredecessorBodySchema with lag_days z.number().int().min(0).max(5); `lag_days:6` fails, producing ZodError. The global filter might map to VALIDATION_FAILED 400? Need ensure AppError? Existing ZodValidationPipe throws? There is HttpExceptionFilter likely maps ZodError to VALIDATION_FAILED. We can expect 400 VALIDATION_FAILED. Good.
    Case 7 eB member: DTO valid, service getAccess visible true can_manage false -> 403 PERM_FORBIDDEN.
    Case 8 eD non-member: getAccess visible false -> 404 NOT_FOUND.
    Case 9 gantt excludes C: GET as eA, tasks ids should not include C.
    Case 10 leader read-only: leader group scope. We must ensure leader can see P1. P1 pm=eA, P1 member=eB; leader same org_unit as eA/eB? In group scope, leader's org_unit is same, so inScope true. resolveProjectAccess: leader user id != pm, member_role null, maxDataScope group, inScope true -> visible, can_manage false, show_points false. GET returns can_manage false, tasks non-empty. Good.
    Case 11 sales: GET gantt -> AuthGuard 403 PERM_FORBIDDEN.

  Need to ensure leader's group scope SQL works: group scope `direct_units` uses `COALESCE(org_unit_id, -1)`. If leader org_unit_id set to our unit, and eA/eB same unit, yes. We'll set leader org_unit_id = unit. eD perhaps another unit or null; P1 not visible to leader? eD not member. good.

  Integration detail: `period` table insert. Need maybe period month unique. Only one row.

  Need to know if `role` table has columns name maybe not null. Example insert `name` same as code, `description` empty, `data_scope`, `is_default`, `is_immutable`, `is_active`. So our seedRole use same example.

  `grant` inserts permission_id. We need ensure permission exists for project.view. Should. If not, insert? We won't insert except wildcard.

  Insert user with `app_user` columns. Example includes only username, display_name, password_hash, status, primary_role_id, token_version. Also org_unit_id maybe add. We'll make insertUser accept orgUnitId: number | null and include. SQL:
    ```
    INSERT INTO app_user
      (username, display_name, email, phone, password_hash, status, primary_role_id, kpi_role_id,
       org_unit_id, wecom_userid, token_version, failed_login_count, locked_until, must_change_password, assess_adjust, created_at, updated_at)
    VALUES ($1,$2,NULL,NULL,'hash','active',$3,NULL,$4,NULL,0,0,NULL,false,NULL,now(),now())
    RETURNING id
    ```
    Many fields can be omitted; use minimal like example:
    `INSERT INTO app_user (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version) VALUES ($1,$2,'hash','active',$3,$4,0) RETURNING id`
    This should satisfy NOT NULL columns? app_user has email/phone nullable, kpi_role_id nullable, wecom_userid nullable, failed_login_count default 0, locked_until nullable, must_change_password default false, assess_adjust nullable, created_at/updated_at default now. primary_role_id is nullable? In structure shown `primary_role_id bigint references role(id) on delete restrict` maybe nullable (no NOT NULL). But user_role insert also adds role. We set primary_role_id = roleId. fine. password_hash not null, we provide.
    Good.

  `project_member` insert: `INSERT INTO project_member (project_id,user_id,member_role,joined_at) VALUES ($1,$2,$3,now())`.

  `project` insert: `INSERT INTO project (code,name,description,difficulty,priority,status,pm_id,deliverables,paused_at,created_by,created_at,updated_at) VALUES ($1,$2,'','M','P2',$3,$4,'[]'::jsonb,NULL,$5,now(),now()) RETURNING id`; we pass status, pm_id, created_by. code unique.

  `task` insert with period_id. Need title non-empty. Use task_no as title.

  Helper `insertTask` takes projectId, taskNo, ownerId, periodId, status, startDate, dueDate, createdBy. Return id.

  For B pred A update in tests, we will directly use API not SQL; ok.

  But some cases need B already pred A before case2 and case5. We'll set via API in case1 and case5. Case2 then clear. Fine.

  We need `response.json<...>()` method exists on TestInjectionResponse. Good.

  Need import { afterAll, beforeAll, describe, expect, it } from 'vitest'; 
  import type { FastifyInstance } from 'fastify';
  import { createTestApp, type TestApp } from './helpers/test-app';
  import { createTestDatabase, type TestDatabase } from './helpers/test-db';
  Type imports.

  For SQL queries, we might use `db.pool.query<{ id: number }>`; fine.

  Should we use `describe('projects gantt', () => { ... })`. yes.

  Test case names must exactly as spec table? DoD says 11 cases exist and pass. Use exact names from 表. We'll match.

  One issue: case 1 name includes Chinese and punctuation, we'll use same. case names can contain Chinese. Use `it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {...})`. OK.

  Ensure no `expect(true)`. none.

  Now the controller and service compile. Let's think about imports.

  Controller currently imports `Put`? Need to add. The import list includes `Patch, Post, Query, Req`. Add `Put`. Final:
    ```
    import {
      Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req,
    } from '@nestjs/common';
    ```

  DTO exports types imported in controller: currently import types from './projects.dto' list. Add `PredecessorPathParams`, `SetPredecessorBody`. Need schema imports too: `SetPredecessorBodySchema`, `PredecessorPathParamsSchema`.

  Now implement controller methods. Where to place? Could place `@Put(':id/tasks/:taskId/predecessor')` near `@Get(':id/tasks')` or before? No matter. We can add after `@Get(':id/tasks')` perhaps. Route GET ':id/tasks' and PUT ':id/tasks/:taskId/predecessor'; both are tasks subroutes. Fine.

  Add after `projectTasks` and before class closing.

  Service: add methods before private helpers maybe after listStatusLogs or after create/update. Let's add near listProjectTasks or before private methods. Current service methods order: list, get, getAccess, listMemberOptions, listProjectOptions, addMember, removeMember, listProjectTasks, complete, reopen, pause, resume, cancel, listStatusLogs, create, update, remove, then private helpers. We can insert setTaskPredecessor and getGantt after listProjectTasks or after listStatusLogs. We'll insert after listProjectTasks because task-related. Then getGantt after setTaskPredecessor. OK.

  Service imports need types `SetPredecessorBody` maybe `PredecessorPathParams` not needed. Current import block from './projects.dto' includes types. Add `SetPredecessorBody`. Add import to type.

  Service method:
    ```
    async setTaskPredecessor(
      actor: Actor,
      projectId: number,
      taskId: number,
      dto: SetPredecessorBody,
    ) {
      const access = await this.getAccess(actor.id, projectId);
      if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
      if (!access.can_manage) throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');

      const predecessorId = dto.predecessor_task_id;
      if (predecessorId === taskId) {
        throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
      }

      const now = this.clock.now();
      await this.db.tx(async (q) => {
        const project = await this.repository.findProjectForWrite(q, projectId);
        if (!project) throw new AppError('NOT_FOUND', '项目不存在');
        if (project.status !== 'active') {
          throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
        }

        const task = await this.repository.findTaskForPredecessor(q, taskId, projectId);
        if (!task) throw new AppError('NOT_FOUND', '任务不存在');

        const before = {
          predecessor_task_id: task.predecessor_task_id,
          predecessor_lag_days: task.predecessor_lag_days,
        };

        if (predecessorId === null) {
          await this.repository.updateTaskPredecessor(q, taskId, null, 0, now);
          await this.auditService.write({
            actorId: actor.id,
            action: 'project.task_predecessor',
            targetType: 'task',
            targetId: String(taskId),
            before,
            after: { predecessor_task_id: null, predecessor_lag_days: 0 },
          }, q);
          return;
        }

        const predecessor = await this.repository.findTaskForPredecessor(q, predecessorId, projectId);
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError('VALIDATION_FAILED', '前置任务必须是本项目未取消的任务');
        }

        const chain = await this.repository.findPredecessorChain(q, predecessorId, taskId);
        if (chain) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        await this.repository.updateTaskPredecessor(q, taskId, predecessorId, dto.lag_days, now);
        await this.auditService.write({...}, q);
      });

      return {
        task_id: taskId,
        predecessor_task_id: predecessorId,
        predecessor_lag_days: predecessorId === null ? 0 : dto.lag_days,
      };
    }
    ```
    Note if predecessorId === null, dto.lag_days could be 6? DTO default and validation would already reject? Zod schema `lag_days` optional, even when predecessor_task_id null, lag_days may be 6? Should we reject? 规格 6.3: 传 null 时清除前置，lag_days 忽略（置 0）。但 zod 会校验 lag_days 如果在 body 出现 6 会失败。即使清除前置传 lag_days 6，规格可能认为 400。我们保持 DTO 校验，任何 lag_days 不在 0-5 都会 400，符合“lag_days 不在 0～5 整数 -> 400”。所以清除时 lag_days 也会校验。这没问题。

  But we do early check `predecessorId === taskId` before `now` and outside transaction. That's fine. Note if predecessorId === taskId and taskId not found, we return validation before 404; spec ordered self check after task exists? 业务规则: 1 access, 2 project active, 3 task not found, 4 null clear, 5 self, etc. We currently do access, then self before checking project active and task exists. That violates order: DoD step says 先 access 不可见 404、可见但 can_manage=false 403；项目非 active 422；任务不属于项目 404；predecessor null clear；等于自身 400。我们当前在 access 后立即 self check，若项目非 active 或任务不存在却 self 返回 400，而非优先 422/404。这可能不符合测试？测试用例可能不会覆盖这种交叉情况。但 D1 审阅会检查业务规则顺序。我们应该按顺序：access -> project active -> task exists -> null clear -> self -> predecessor validation -> cycle -> update. 所以 self 检查应放在 task 存在之后。我们需要在事务内做：查 project -> task -> if null clear -> if self -> validate. 但 null clear 不需要检查 self，如果 predecessorId null 且 taskId=null 不可能 taskId null。按顺序，self check 在 null 之后。

    修改：在事务内：
      - findProjectForWrite, check active.
      - findTask, check.
      - read before.
      - if predecessorId === null: clear, audit, return.
      - if predecessorId === taskId: throw VALIDATION_FAILED '不能把自己设为前置'.
      - find predecessor, check.
      - cycle.
      - update, audit.

    这样顺序正确。返回时需要在事务外返回。我们可以让事务返回一个对象，事务后返回。如:
      ```
      await this.db.tx(async (q) => { ... });
      return {...};
      ```
    若清除时返回。

    更方便：
      ```
      await this.db.tx(async (q) => {
        ...
        if (predecessorId === null) {
          ...
          return;
        }
        ...
      });
      return { ... };
      ```
    但 need computed result. Ok.

    But `predecessorId === taskId` check in service before transaction? can after task check. Fine.

    Need `now` defined inside tx or before? We can define now = this.clock.now() before tx. But if transaction retries? no retry. Good. Or inside tx. We'll define inside tx after findProject. Use `const now = this.clock.now();` inside.

    We'll code as:
      ```
      async setTaskPredecessor(...) {
        const access = await this.getAccess(actor.id, projectId);
        ...
        await this.db.tx(async (q) => {
          const project = await this.repository.findProjectForWrite(q, projectId);
          ...
          const task = await this.repository.findTaskForPredecessor(q, taskId, projectId);
          ...
          const before = { ... };
          const now = this.clock.now();

          if (dto.predecessor_task_id === null) {
            await this.repository.updateTaskPredecessor(q, taskId, null, 0, now);
            await this.auditService.write({...}, q);
            return;
          }

          const predecessorId = dto.predecessor_task_id;
          if (predecessorId === taskId) { throw ... }
          const predecessor = await this.repository.findTaskForPredecessor(q, predecessorId, projectId);
          ...
          const cycle = await this.repository.findPredecessorChain(q, predecessorId, taskId);
          ...
          await this.repository.updateTaskPredecessor(q, taskId, predecessorId, dto.lag_days, now);
          await audit.
        });

        return { task_id: taskId, predecessor_task_id: dto.predecessor_task_id, predecessor_lag_days: dto.predecessor_task_id === null ? 0 : dto.lag_days };
      }
      ```
    `predecessorId` used in return; we can compute before tx:
      ```
      const predecessorId = dto.predecessor_task_id;
      const resultLagDays = predecessorId === null ? 0 : dto.lag_days;
      ```
    Good.

  But we want self check after null but inside transaction. fine.

  Now getGantt:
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
        tasks: tasks.map((task) => ({
          id: Number(task.id),
          task_no: task.task_no,
          title: task.title,
          owner_id: Number(task.owner_id),
          owner_name: task.owner_name,
          status: task.status,
          progress: Number(task.progress),
          start_date: this.formatDate(task.start_date),
          due_date: this.formatDate(task.due_date),
          predecessor_task_id: task.predecessor_task_id === null ? null : Number(task.predecessor_task_id),
          predecessor_lag_days: Number(task.predecessor_lag_days),
        })),
      };
    }
    ```
    Note listGanttTasks returns rows with dates as string via type parser. Use this.formatDate? service currently has no formatDate helper, but repository has private formatDate. service has beijingDate but not formatDate. We can avoid extra mapping and rely on repository returning formatted dates. But repository row type `start_date` typed string. In `listGanttTasks` we can map in repository akin `listProjectTasks` does `this.formatDate(row.start_date)`. So service can use values directly. We'll implement repository listGanttTasks to return already formatted strings and numeric fields. Then service map simpler.

  So repository `listGanttTasks`:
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
    But we type `GanttTaskRow` for raw DB row and also output? We can define two interface: `GanttTaskRow` raw and output? Existing listProjectTasks returns `ProjectTaskRow[]` typed with formatted dates/numbers. They query as ProjectTaskRow despite raw date maybe already string; type parser returns string. For bigint maybe number. So `GanttTaskRow` can reflect output fields, and SQL query result is compatible enough; we map. For row.id from SQL bigint, pg type parser converts bigint to number (as per type parsers). Good. `row` from query typed `GanttTaskRow` but raw maybe fine. We can define `GanttTaskRow` as output interface and use `q.query<GanttTaskRow>`; TypeScript may not know but pg's QueryResultRow generic can be anything; no compile issue.

  Service getGantt can then:
    ```
    tasks: tasks.map((task) => ({ ...task }))
    ```
    but to avoid excess fields maybe we return exactly. Since GanttTaskRow has only required fields, we can return tasks directly. Use `tasks: tasks as ...` maybe no need.

  But we must ensure no `fixed_points`, plan_days, category in output. Our SQL select doesn't include them. Good.

  `ProjectDetailBaseRow` from findDetailBase has many fields; use base.

  However `findDetailBase` may return `status` as string. Good.

  Repository new methods and constants placement.

  Let's design SQL constants for new methods:

  ```
  const FIND_TASK_FOR_PREDECESSOR_SQL = `
    SELECT id, status, predecessor_task_id, predecessor_lag_days
      FROM task
     WHERE id = $1
       AND project_id = $2
  `;

  const FIND_PREDECESSOR_CHAIN_SQL = `
    WITH RECURSIVE chain AS (
      SELECT predecessor_task_id, 1 AS depth
        FROM task
       WHERE id = $1
         AND predecessor_task_id IS NOT NULL
      UNION ALL
      SELECT t.predecessor_task_id, c.depth + 1
        FROM task t
        JOIN chain c ON t.id = c.predecessor_task_id
       WHERE c.predecessor_task_id IS NOT NULL
         AND c.depth < 60
    )
    SELECT count(*)::int AS depth
      FROM chain
     WHERE predecessor_task_id = $2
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
  ```

  Notice FIND_PREDECESSOR_CHAIN_SQL: in recursive term, column names ambiguous? `SELECT t.predecessor_task_id, c.depth + 1` no alias for depth; CTE chain has depth column. Recursive term must have same number of columns, and can be `SELECT t.predecessor_task_id, c.depth + 1 AS depth`. We'll alias.

  `count(*)::int` could return bigint? int4. pg type parser for int4 returns number. Good.

  `findPredecessorChain(q, startTaskId, targetTaskId): Promise<boolean>`:
    ```
    const result = await q.query<{ depth: number }>(FIND_PREDECESSOR_CHAIN_SQL, [startTaskId, targetTaskId]);
    return (result.rows[0]?.depth ?? 0) > 0;
    ```

  `findTaskForPredecessor(q, taskId, projectId): Promise<PredecessorTaskRow | null>` SQL params order: taskId, projectId. But service uses `findTaskForPredecessor(q, taskId, projectId)`. ok.

  `updateTaskPredecessor(q, taskId, predecessorTaskId, lagDays, now)` SQL param order.

  `listGanttTasks(q, projectId)`.

  We need add these methods in class near listProjectTasks.

- DTO file modifications: append schemas and types.

- Contract modifications: Need write full projects.yaml. This is large. We must be careful to preserve existing anchors and not break YAML. We'll append two new paths at the end. Because existing file uses `*project_detail_schema` inherited from first get path under `/projects/{id}` via anchor. If we add new paths after existing ones, no issue.

  New path for `/projects/{id}/gantt`:
    ```
    /projects/{id}/gantt:
      get:
        operationId: getProjectGantt
        tags:
          - projects
        summary: 项目甘特图数据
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

  New path `/projects/{id}/tasks/{taskId}/predecessor`:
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
                    nullable: true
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
            description: 项目不是进行中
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
  Note YAML type `[integer, 'null']` allowed and existing file uses it. Good.

- Potential issue with OpenAPI 3.1 `nullable: true` and type array? We can omit `nullable` and use type array. Existing examples use `type: [number, 'null']`. So use `type: [integer, 'null']`.

- Now the projects.module.ts: no change. But maybe because task says projects.module.ts is in allowed writable, but if no change, no output. fine.

- Check if service currently imports `Queryable` type. It does: `import type { Queryable } from '../../db/types';` used in private assertEligibleMembers. We keep.

- Do we need to import SetPredecessorBody type in service? Yes. It currently imports types from './projects.dto':
  ```
  import type {
    AddProjectMemberBody,
    ProjectCreate,
    ProjectListQuery,
    ProjectUpdate,
  } from './projects.dto';
  ```
  add `SetPredecessorBody`.

- Do we need to import null? no.

- Controller imports types: add `SetPredecessorBody`, `PredecessorPathParams`. And schema names. Fine.

- Test file: Need to avoid importing `ZodValidationPipe` etc. only HTTP.

Let's write tests carefully.

Pseudo test file structure:

```ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow { id: number; }
interface GanttTaskRow { id: number; ... }
interface GanttResponse { project: {...}; can_manage: boolean; tasks: GanttTaskRow[]; }
interface PredecessorResponse { task_id: number; predecessor_task_id: number | null; predecessor_lag_days: number; }
interface ErrorBody { code: string; message: string; }

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let p1: number;
let p2: number;
let taskA: number;
let taskB: number;
let taskC: number;
let taskD: number;

let userBoss: number;
let userManager: number;
let userLeader: number;
let userEA: number;
let userEB: number;
let userED: number;
let userSales: number;

function cookie(userId: number, username: string): string { ... }

async function inject(method: 'GET' | 'POST' | 'PUT', url: string, userId: number, username: string, payload?: unknown) { ... }

async function queryOne<T>(sql: string, params: unknown[]): Promise<T> { ... }

async function seedRole(code: string, scope: string): Promise<number> { ... }
async function grant(roleId: number, code: string): Promise<void> { ... }
async function ensureWildcardPermissionId(): Promise<number> { ... }
async function insertUser(username: string, roleId: number, orgUnitId: number | null = null): Promise<number> { ... }
async function insertOrgUnit(name: string): Promise<number> { ... }
async function insertProject(code: string, name: string, pmId: number, createdBy: number, status = 'active'): Promise<number> { ... }
async function insertProjectMember(projectId: number, userId: number, role: 'member' | 'observer'): Promise<void> { ... }
async function insertPeriod(month: string): Promise<number> { ... }
async function insertTask(input: { taskNo: string; projectId: number; ownerId: number; periodId: number; status: string; startDate: string; dueDate: string; createdBy: number }): Promise<number> { ... }
```

Should we create boss user? We'll create for completeness, but not needed. We'll create org unit for leader/eA/eB.

BeforeAll:

```
beforeAll(async () => {
  db = await createTestDatabase();
  await resetDb(db.pool);
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  const orgUnitId = await insertOrgUnit('研发一组');

  const bossRoleId = await seedRole('boss', 'all');
  const managerRoleId = await seedRole('manager', 'team');
  const leaderRoleId = await seedRole('group_leader', 'group');
  const engineerRoleId = await seedRole('engineer', 'self');
  const salesRoleId = await seedRole('sales', 'related');

  await grant(await ensureWildcardPermissionId(), '*'); // hmm need boss role grant.
```

Actually seedRole returns role id. Need grant boss role wildcard permission. We need:
```
  const wildcardId = await ensureWildcardPermissionId();
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
    [bossRoleId, wildcardId],
  );
```
But our helper grant(roleId, code) could handle '*' by if code==='*' then use wildcard id. Better implement `grant` to resolve permission id by code:
```
async function grant(roleId: number, code: string): Promise<void> {
  const permissionResult = await db.pool.query<{ id: number }>(
    `SELECT id FROM permission WHERE code = $1`,
    [code],
  );
  if (!permissionResult.rows[0]) {
    if (code === '*') {
      // insert
    } else {
      throw new Error(`permission code missing: ${code}`);
    }
  }
  ...
}
```
Simpler:
```
async function ensurePermission(code: string): Promise<number> {
  const found = await db.pool.query<{ id: number }>(`SELECT id FROM permission WHERE code = $1`, [code]);
  if (found.rows[0]) return found.rows[0].id;
  if (code === '*') {
    const inserted = await db.pool.query<{ id: number }>(`INSERT INTO permission (code, name, description) VALUES ('*', '全部权限', '全部权限') RETURNING id`);
    return inserted.rows[0]!.id;
  }
  throw new Error(`permission code missing: ${code}`);
}
async function grant(roleId: number, code: string): Promise<void> {
  const permissionId = await ensurePermission(code);
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
    [roleId, permissionId],
  );
}
```
This handles boss '*' and project codes. The instruction "除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant" is satisfied because we only insert for '*'.

Manager role: grant project.view, project.create, project.edit, project.delete. But not used; could grant to be faithful. But we don't use manager maybe no need. Might create manager user but no test. We'll grant to manager role for completeness:
```
await grant(managerRoleId, 'project.view');
await grant(managerRoleId, 'project.create');
await grant(managerRoleId, 'project.edit');
await grant(managerRoleId, 'project.delete');
```
Engineer role: project.view.
```
await grant(engineerRoleId, 'project.view');
```
Leader role: project.view.
```
await grant(leaderRoleId, 'project.view');
```
Boss role: '*' via grant.
Sales: none.

Users:
```
userBoss = await insertUser('boss', bossRoleId, orgUnitId); // maybe boss orgUnit
userManager = await insertUser('manager', managerRoleId, orgUnitId);
userLeader = await insertUser('leader', leaderRoleId, orgUnitId);
userEA = await insertUser('ea', engineerRoleId, orgUnitId);
userEB = await insertUser('eb', engineerRoleId, orgUnitId);
userED = await insertUser('ed', engineerRoleId, null); // not in group, not member
userSales = await insertUser('sales', salesRoleId, null);
```
Wait group leader group scope: leader in same orgUnit as eA/eB. eD null not same. okay. Boss orgUnit same maybe fine.

P2 pm should be userED (not member of P1). P2 created by userED. But does eA need P2? no. We'll create P2 with pm userED. However userED has project.view and is project PM for P2, so visible to self. Good.

Period:
```
const periodId = await insertPeriod('2025-01');
```

Projects:
```
p1 = await insertProject('PRJ-101', '项目 P1', userEA, userEA, 'active');
p2 = await insertProject('PRJ-102', '项目 P2', userED, userED, 'active');
await insertProjectMember(p1, userEB, 'member');
```
P1 pm eA, no need member for eA. P1 project_member includes eB. Good.

Tasks:
```
taskA = await insertTask({ taskNo: 'T-A', projectId: p1, ownerId: userEA, periodId, status:'active', startDate:'2025-01-01', dueDate:'2025-01-10', createdBy:userEA });
taskB = await insertTask({ taskNo: 'T-B', projectId: p1, ownerId: userEB, periodId, status:'todo', startDate:'2025-01-11', dueDate:'2025-01-20', createdBy:userEA });
taskC = await insertTask({ taskNo: 'T-C', projectId: p1, ownerId: userEA, periodId, status:'cancelled', startDate:'2025-01-21', dueDate:'2025-01-25', createdBy:userEA });
taskD = await insertTask({ taskNo: 'T-D', projectId: p2, ownerId: userED, periodId, status:'active', startDate:'2025-02-01', dueDate:'2025-02-10', createdBy:userED });
```

Need task_no unique and maybe task_no pattern? no.

Now tests.

Helper `inject`:
```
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
```
We don't need POST but included. Fine.

Case 1:
```
it('设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2', async () => {
  const res = await inject('PUT', `/api/projects/${p1}/tasks/${taskB}/predecessor`, userEA, 'ea', { predecessor_task_id: taskA, lag_days: 2 });
  expect(res.statusCode).toBe(200);
  const body = res.json<PredecessorResponse>();
  expect(body).toEqual({ task_id: taskB, predecessor_task_id: taskA, predecessor_lag_days: 2 });

  const gantt = await inject('GET', `/api/projects/${p1}/gantt`, userEA, 'ea');
  expect(gantt.statusCode).toBe(200);
  const ganttBody = gantt.json<GanttResponse>();
  const task = ganttBody.tasks.find((item) => item.id === taskB);
  expect(task).toBeDefined();
  expect(task!.predecessor_task_id).toBe(taskA);
  expect(task!.predecessor_lag_days).toBe(2);
});
```

Case 2:
```
it('清除前置 → null', async () => {
  const res = await inject('PUT', `/api/projects/${p1}/tasks/${taskB}/predecessor`, userEA, 'ea', { predecessor_task_id: null });
  expect(res.statusCode).toBe(200);
  const body = res.json<PredecessorResponse>();
  expect(body).toEqual({ task_id: taskB, predecessor_task_id: null, predecessor_lag_days: 0 });
});
```

Case 3 cross:
```
it('跨项目前置 → 400', async () => {
  const res = await inject('PUT', `/api/projects/${p1}/tasks/${taskB}/predecessor`, userEA, 'ea', { predecessor_task_id: taskD });
  expect(res.statusCode).toBe(400);
  expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
});
```

Case 4 self:
```
it('自身 → 400', async () => {
  const res = await inject('PUT', `/api/projects/${p1}/tasks/${taskB}/predecessor`, userEA, 'ea', { predecessor_task_id: taskB });
  expect(res.statusCode).toBe(400);
  expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
});
```

Case 5 cycle: Need set B.predecessor=A first:
```
it('A→B 后再设 B→A 成环 → 400', async () => {
  const setB = await inject('PUT', ..., userEA, 'ea', { predecessor_task_id: taskA, lag_days: 0 });
  expect(setB.statusCode).toBe(200);

  const res = await inject('PUT', `/api/projects/${p1}/tasks/${taskA}/predecessor`, userEA, 'ea', { predecessor_task_id: taskB });
  expect(res.statusCode).toBe(400);
  expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
});
```
This sets B -> A. Then A -> B should cycle.
Note after this, B pred A remains for later? fine.

Case 6 lag 6:
```
it('lag 6 → 400', async () => {
  const res = await inject('PUT', ..., { predecessor_task_id: taskA, lag_days: 6 });
  expect(res.statusCode).toBe(400);
  expect(res.json<ErrorBody>().code).toBe('VALIDATION_FAILED');
});
```
This does not change B (because DTO fails before service). B still pred A from case5. Fine.

Case 7 member:
```
it('普通成员设置 → 403', async () => {
  const res = await inject('PUT', ..., userEB, 'eb', { predecessor_task_id: taskA });
  expect(res.statusCode).toBe(403);
  expect(res.json<ErrorBody>().code).toBe('PERM_FORBIDDEN');
});
```

Case 8 non-member:
```
it('非成员 → 404', async () => {
  const res = await inject('PUT', ..., userED, 'ed', { predecessor_task_id: taskA });
  expect(res.statusCode).toBe(404);
  expect(res.json<ErrorBody>().code).toBe('NOT_FOUND');
});
```
But eD is PM of P2, not P1. getAccess P1: userED org_unit null, maxDataScope self; pmId userEA, memberRole null; scope self => visible false. 404. good.

Case 9 gantt excludes C:
```
it('gantt 不含 cancelled 任务', async () => {
  const res = await inject('GET', `/api/projects/${p1}/gantt`, userEA, 'ea');
  expect(res.statusCode).toBe(200);
  const body = res.json<GanttResponse>();
  expect(body.tasks.some((item) => item.id === taskC)).toBe(false);
});
```

Case 10 leader:
```
it('组长只读可看 gantt', async () => {
  const res = await inject('GET', `/api/projects/${p1}/gantt`, userLeader, 'leader');
  expect(res.statusCode).toBe(200);
  const body = res.json<GanttResponse>();
  expect(body.can_manage).toBe(false);
  expect(body.tasks.length).toBeGreaterThan(0);
});
```

Case 11 sales 403:
```
it('sales → 403', async () => {
  const res = await inject('GET', `/api/projects/${p1}/gantt`, userSales, 'sales');
  expect(res.statusCode).toBe(403);
  expect(res.json<ErrorBody>().code).toBe('PERM_FORBIDDEN');
});
```

Sale redirect? No.

  Important: In case 7, eB is P1 member with member role. getAccess resolveProjectAccess: userEB memberRole 'member' -> visible true, can_manage false. So goes service and then 403. Good.

  Case 10 leader group scope: leader org_unit same unit. But `project-access.resolveProjectAccess` with pm=eA, memberRole null, maxDataScope 'group', inScope=true -> visible true. Good.

  The `inScope` calculation in ProjectsService.getAccess uses repository.isProjectInScope which for group scope uses SQL. We created orgUnit and set eA/leader/eB org_unit_id = orgUnit. leader's group SQL `direct_units` will include orgUnit; scope_users includes all users in orgUnit, so project P1 (pm eA in scope) true. Good.

  Now test case 9 after case5/6 B pred A works.

  One potential issue: In beforeAll seed order, we create eD after leader, but leader group scope sees eD? not relevant. P1 pm eA and member eB in scope, okay.

  Need to ensure role table `is_default`/`is_immutable` values. Example uses true/false. We follow: `is_default=true,is_immutable=false,is_active=true`.

  Role `data_scope` must be one of allowed values. We'll use 'self','group','team','related','all'.

  `insertOrgUnit` table: We need to know org_unit table structure. We can guess: `org_unit (id bigint generated always as identity primary key, parent_id bigint references org_unit(id), name text not null check..., created_at timestamptz default now(), updated_at timestamptz default now())`. We can insert `INSERT INTO org_unit (name) VALUES ($1) RETURNING id`. Might fail if name column not exist? But there is org_unit table with `parent_id` used. Likely has name. We can name it '研发一组'. If no name column? There must be display name. Could be `unit_name`. Hmm. We need know schema. The repository SQL uses `org_unit child` and `org_unit.id, parent_id` but not name. We don't actually need name. Could insert only `INSERT INTO org_unit (id) VALUES (DEFAULT)`? That may fail if columns not null. Maybe can omit name if name has default? Unknown. We can use `INSERT INTO org_unit DEFAULT VALUES RETURNING id` if table has at least one non-null required? No, INSERT DEFAULT only works if all columns have defaults or are generated; likely not. Since org_unit has name required? Unknown. But task spec didn't provide org_unit structure. To avoid adding non-required columns, we may need minimal insert.

  Let's inspect given migrations? Not present. We could avoid creating org_unit by setting `org_unit_id` to null for all users, but group leader group scope then `COALESCE(org_unit_id, -1)` and direct_units as `me` unit -1; direct_units only -1; `scope_users` includes any user with org_unit_id = -1 (none), so leader sees no one through group. Our case 10 would fail because leader cannot see P1. So need group scope. We need org_unit rows.

  Could maybe use existing org_unit seeded rows? In test DB after migrations/seeds? resetDb truncates all business tables but doesn't seed. So empty.

  We need org_unit schema. We can infer from SQL in repository: `org_unit child ON child.parent_id = me.org_unit_id`. So table has at least `id, parent_id`. It must have `name` or similar. Could be:
    `create table org_unit (id bigint generated always as identity primary key, parent_id bigint references org_unit(id) on delete restrict, name text not null, ... )`.
  So to insert, provide name. That's fine. Use column `name`. If actual column is `display_name` or `unit_name`, our test fails. But based on app_user table uses `display_name`, org_unit might use `name`? Need check migration naming convention: role, permission, org_unit. In SQL `app_user.display_name`; `project.name`; `work_types` maybe. Org_unit likely has `name` or `display_name`. Hmm.

  We may avoid relying on column name by selecting a more robust method: Use `INSERT INTO org_unit (parent_id) VALUES (NULL) RETURNING id` if parent_id is the only nullable and name has default. But if name is not null no default, fail. If name has default? unknown.

  What if there is no name, just `org_unit (id, parent_id, path)`? The repository only uses id,parent_id. But app should have a name for display. Not clue.

  We can look at `dashboard.repository.ts` listVisibleUsers? `org_unit` perhaps joins. None.

  There is no provided org_unit DDL. We need decide. Given naming convention in Chinese migration probably:
  ```
  create table org_unit (
    id bigint generated always as identity primary key,
    parent_id bigint references org_unit(id) on delete restrict,
    name text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  ```
  So `INSERT INTO org_unit (name) VALUES ($1)` likely works.
  Use that.

  If it's wrong, tests will fail in this task's test. Since we cannot verify, we note in concerns maybe. But we need to commit. Could maybe add `INSERT INTO org_unit (id) VALUES (DEFAULT)` to avoid name? no.

  Maybe better: query `information_schema.columns` in test and dynamically insert based on columns? That is overkill and test code becomes non-deterministic. Not ideal.

  Let's see if task helpers or previous tests would have inserted org_unit; we can't see. But likely schema has `name`. We'll use.

  Insert user with org_unit_id maybe `orgUnitId` parameter. For eD/sales null.

  `insertOrgUnit` SQL: `INSERT INTO org_unit (name) VALUES ($1) RETURNING id`. Good.

  Period table: similar uncertainty. We'll use `INSERT INTO period (month) VALUES ($1) RETURNING id`. Likely period has other columns with defaults or null. We'll assume.

  Need `work_type_code` maybe must exist? task.work_type_code no FK but maybe CHECK? no. We use 'DEV' not referencing work_type table. fine.

  `task_no` unique; our T-A etc unique.

  `project.member` insert with `P1.member eB`; also P1 project createdBy eA. Good.

  Task owner_id references app_user; created_by references app_user. We use valid ids.

  Now potential issue: `task.status = 'cancelled'` for task C is allowed; gantt excludes. Fine.

  `project P2` pm = eD. However eD not a member of P1 but has project.view. case 8 eD uses P1, visible false due to self scope and not member. But eD is PM of P2. We don't test eD can see P2? no.

  Now, contract YAML: We need to be careful with YAML `&project_detail_schema` anchors. They are defined under `/projects/{id}` get. In the new `/projects/{id}/gantt` path, we must not use `*project_detail_schema`. We don't.

  Since we are outputting entire projects.yaml, ensure we include the existing `*project_detail_schema` references exactly as provided. We'll copy original file and append new paths. Must ensure no missing newline.

  Let's write full yaml in output block. It's long, but we can.

- Now let's think about D4 openapi check. There is script check-openapi-routes.mjs that matches Nest routes to OpenAPI. New routes operationIds: getProjectGantt, setProjectTaskPredecessor? The script may check operationId existence or paths. We need ensure operationId unique. Use names as above.

- API types generation: OpenAPI types could be generated, but we don't produce. All good.

- One thing: In controller, for `@Put(':id/tasks/:taskId/predecessor')`, because `@Param(new ZodValidationPipe(PredecessorPathParamsSchema))` will parse raw params. In Fastify/Nest, path params are strings. Our schema uses `z.coerce.number()` to coerce. Good.

- For response of `setTaskPredecessor`, if service returns object, Nest serializes.

- Need to ensure service `setTaskPredecessor` returns object even inside db.tx not executed? We await db.tx then return. Good.

- In service `setTaskPredecessor` we currently define `const now = this.clock.now();` inside tx after findProject and task, so it uses clock. fine.

- If `dto.predecessor_task_id` is null, `dto.lag_days` might be present 6 but DTO already rejects; we don't need.

- The repository `findTaskForPredecessor` SQL params order: taskId then projectId. In service we call `findTaskForPredecessor(q, taskId, projectId)` and then `findTaskForPredecessor(q, predecessorId, projectId)`. Good.

- Do we need to handle `predecessor.status === 'cancelled'`: row.status is string. yes.

- Do we need to ensure `predecessorId` positive? DTO ensures positive.

- Do we need to check `taskId` existence before self? According to order, we check task existence then self. Good.

- Do we need to check project status before task existence? yes. Order spec says project status then task. We do.

- Do we need project status check for clear predecessor? spec says project仍需 active, 任务仍需属于 project. We do both before clear. Good.

- getGantt: `findDetailBase` may query `task t` lateral and use fixed_points; if no tasks, okay. No issue.

- However `findDetailBase` returns `progress` number, `task_total` etc. We only use id, code, name, status. Fine.

- Could we instead use `repository.findDetailBase` which internally joins app_user and project_member, no issue with deleted? It doesn't filter deleted_at. But visible ensures not deleted. If getAccess says visible and then project is soft deleted concurrently, findDetailBase still returns and getGantt returns data. Edge rare. acceptable.

- `getGantt` should not return project deleted. visible check covers.

- In `listGanttTasks` we join app_user; if owner user deleted? user status disabled still join. owner_name still display. fine.

- In repository `listGanttTasks` typed raw row and mapping. Add `ProjectGanttTaskRow` maybe.

Let's compose repository modifications:

Add constant SQL after existing list tasks SQL but before maybe. We'll add after `LIST_PROJECT_TASKS_SQL` constant or near other consts. Order not important.

Add interfaces:
```
export interface PredecessorTaskRow {
  id: number;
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
```
Maybe `PredecessorTaskRow` also `project_id`? Not needed. But for findTaskForPredecessor maybe we include project_id? Not needed because query filters. For debug maybe not. We'll not.

Add methods in class after listProjectTasks or before. We'll add after listProjectTasks before countUnacceptedTasks.

Implement carefully with `q.query`.

`findTaskForPredecessor`:
```
  async findTaskForPredecessor(
    q: Queryable,
    taskId: number,
    projectId: number,
  ): Promise<PredecessorTaskRow | null> {
    const result = await q.query<PredecessorTaskRow>(
      FIND_TASK_FOR_PREDECESSOR_SQL,
      [taskId, projectId],
    );
    return result.rows[0] ?? null;
  }
```

`findPredecessorChain`:
```
  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    targetTaskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ depth: number }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, targetTaskId],
    );
    return (result.rows[0]?.depth ?? 0) > 0;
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
        row.predecessor_task_id === null
          ? null
          : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }
```
`this.formatDate` exists private, can be used. Good.

Should raw SQL result `GanttTaskRow` with `start_date` as string? yes.

- In service getGantt, after repository listGanttTasks returns already formatted, can return tasks directly, but we might map to avoid extra? Type has all required fields, so direct is fine. But `tasks.map(task => task)` maybe redundant.

Let's write service getGantt:
```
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
No issue.

- `base.id` bigint parsed number, ok.

Now controller: add imported `SetPredecessorBodySchema`, `PredecessorPathParamsSchema` and types.

Let's formulate full controller file.

Potential issue: `Put` import from '@nestjs/common'. Add.

- DTO file: currently has ProjectListQuery etc. We append after ProjectStatusReasonSchema.

- Module: no change.

Now, test file TypeScript compile details.

`queryOne` helper not necessarily needed. We can directly use db.pool.query.

We'll not use queryOne to avoid generics complexity.

Test helper functions. Need import `QueryResultRow`? not. generic.

```
async function insertOrgUnit(name: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (name) VALUES ($1) RETURNING id`,
    [name],
  );
  return result.rows[0]!.id;
}
```

`insertPeriod`:
```
async function insertPeriod(month: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO period (month) VALUES ($1) RETURNING id`,
    [month],
  );
  return result.rows[0]!.id;
}
```

`insertProjectMember`:
```
async function insertProjectMember(projectId: number, userId: number, role: 'member' | 'observer'): Promise<void> {
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
     VALUES ($1, $2, $3, now())`,
    [projectId, userId, role],
  );
}
```

`insertTask`:
```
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
```
Note `$1` appears for both task_no (text) and title? Wait parameter $1 appears two times in `VALUES ($1, $1, ...)`: both text columns task_no and title, same type text, consistent. No issue. `$1` may be used in multiple positions but same type. Good. But instruction "同一个 $n 不要用在不同类型位置" — task_no text, title text, same. Fine.
`$3` project_id bigint; only once.
`$4` status text; only once.
`$5` start_date date; only once.
`$6` due_date date; only once.
`$7` created_by bigint; only once.
`$8` period_id bigint; only once.
No inconsistent type.

But `title` equals task_no (taskNo) ok.

`fixed_points` literal 0 numeric; plan_days literal 1 numeric; progress 0 integer. Fine.

`insertUser`:
```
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
```
`$1` used for username and display_name, both text same. fine.

`seedRole`:
```
async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}
```
`$1` code text, name text same. good.

`ensurePermission(code)` and `grant`:
```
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
      `INSERT INTO permission (code, name, description) VALUES ('*', '全部权限', '全部权限') RETURNING id`,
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
       SELECT 1 FROM role_permission WHERE role_id = $1 AND permission_id = $2
     )`,
    [roleId, permissionId],
  );
}
```
Wait SQL uses $1/$2 twice; each same type consistent: $1 bigint, $2 bigint. Great. Instead of ON CONFLICT DO NOTHING, this is fine.

But `INSERT INTO role_permission (role_id, permission_id) SELECT $1,$2 WHERE NOT EXISTS...` is valid. Good. PostgreSQL parameters okay.

`insertProject`:
```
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
```
All params unique type.

Potential issue: `project.deliverables` has check jsonb_typeof = array and default but we provide `'[]'::jsonb`, fine.

`insertProjectMember` etc.

Now beforeAll code. Need variable declarations.

```
let p1 = 0;
...
```
But we need `fastify` maybe not assigned? after createTestApp.

```
fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
```
`getInstance()` return type maybe unknown. Use `as FastifyInstance`, not `any`; allowed.

`cookie`:
```
function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}
```
Works if `@fastify/jwt` type augmentations available? In support example they used same without import. FastifyInstance `jwt` property maybe typed via module augmentation in app? We import type { FastifyInstance } from 'fastify'; the jwt augmentation might have been included in app, but test file may not see augmentation because TS build could include `@fastify/jwt` from src? The example uses fastify.jwt.sign without explicit import in support-handler-only.spec.ts, so it compiles for existing tests. We'll follow.

`inject` function:
```
async function inject(
  method: 'GET' | 'POST' | 'PUT',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({ ... });
}
```
Return type `Promise<TestInjectionResponse>` perhaps. But we don't import TestInjectionResponse; can infer. No need.

Test afterAll:
```
afterAll(async () => {
  await app.close();
  await db.drop();
});
```
`app.close()` also restores env. Good.

Potential issue: if beforeAll fails midway, variables undefined. Not issue.

Now, concerns: test file uses `describe('projects gantt', ...)`. Good.

Need avoid `any`. We'll use interfaces.

`GanttResponse` interface:
```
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
  project: { id: number; code: string; name: string; status: string };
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
```
Good.

Now service and repository compile with strict? Need ensure no unused imports. We use `SetPredecessorBody` type in service. Good.

Controller import includes `Put`. We add. No unused.

DTO file no unused.

Now let's draft full files. Be careful with formatting and import paths.

Let's start with projects.dto.ts full content.

Current dto file ends with ProjectStatusReasonBody type. We'll append after that.

projects.controller.ts full content.

projects.service.ts full content.

projects.repository.ts full content.

docs/api/paths/projects.yaml full content (append new paths at end).

test file full content.

We should not output projects.module.ts because no change. But is it allowed? We can omit. But if we don't output, does the script think we didn't write? The instruction says allow writable list includes module; but if we don't modify it, okay. The output format says "每个文件一个块，整文件内容" for files you wrote. We didn't write module.

Now, consider potential issue with `@Put(':id/tasks/:taskId/predecessor')` route order vs `@Get(':id/tasks')`. There's no conflict because methods differ. But Fastify route matching for PUT /projects/1/tasks/2/predecessor: declaration order matters for dynamic segments of same length? We only have one matching route. fine.

Now, D4 openapi check may compare routes. It may require operationId in yaml. Added.

- Contract YAML: Need to ensure response for 400 (VALIDATION_FAILED) and 422. For ValidationFailed 400 response is from Zod. But the custom messages for self/cross/cycle are also AppError with code VALIDATION_FAILED and default HTTP 400. Contract 400 uses BadRequest component. That's fine. But some errors have message different; OpenAPI doesn't enumerate all messages. Fine.

- For 422 path in predecessor, we use RULE_TASK_STATE_INVALID. Contract 422 inline error object. Good.

- For gantt 403: Since AuthGuard returns 403 if no project.view. Contract includes 403 with Forbidden component. Good.

- For gantt 400: invalid id path is Zod error; contract has BadRequest. Good.

- Does gantt have 422? no. We don't add.

Now, D1 "规格第 9 节 DoD 全部满足": We did.

Need maybe in service setTaskPredecessor audit before/after fields names. We use before/after as `predecessor_task_id`, `predecessor_lag_days`. Good.

Potential issue: `AuditService.write` redacts sensitive keys; none.

Now, let's think about `findProjectForWrite` in service `setTaskPredecessor`: It uses `FOR UPDATE`. Since it's inside `db.tx`, fine. It locks project row. Good.

But `findProjectForWrite` SQL doesn't filter deleted_at; if project soft deleted after getAccess? discussed. Not critical.

Now, test issue: The project P1 pm=eA, but userEA has `org_unit_id` orgUnit and member eB has same unit. P1 project_member insert eB. Good.

`insertUser` sets `primary_role_id` roleId and user_role. Good.

Now, one thing: `role` table may have column `is_default` as boolean; we set true for all roles. That might conflict with existing unique partial index on is_default? Example support-handler inserted `true` for each role, likely no issue.

Now, final check on `fastify.jwt.sign` payload `tv` field. AuthService verifyPayload expects token_version? It likely reads `tv`. Example uses tv:0. Fine.

Now, output JSON meta. We'll set status DONE, files list.

Before writing final, let's consider if we need to include `projects.module.ts` due to module imports? no change.

Potential compile error in service: we use `access.can_manage` from getAccess. It's field `can_manage`, not `manage`. Good.

Potential compile error: `resolveProjectAccess` returns `show_points` but we don't use.

Potential compile error: `ProjectAccessResult` type imported but maybe not used in service? It currently imports `ProjectAccessResult`? In service, imported:
```
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
```
We use `ProjectAccessResult` for `getAccess` return type. Good.

Potential compile error: in service getGantt returns tasks typed `GanttTaskRow[]`; no explicit type needed.

Now, writing full service file maybe too long but we modify only additions. We'll output entire file.

Let's reconstruct service file with additions.

We'll insert `SetPredecessorBody` in import type:
```
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
  SetPredecessorBody,
} from './projects.dto';
```
Then after listProjectTasks method (line before complete method), insert two methods. Let's ensure we copy existing service body exactly. We can use provided service file and add.

Given the file is long, I'd better produce final with additions interleaved. Since output should be full file, we'll paste.

Same with repository: insert constants and methods, full file.

Let's carefully edit repository by inserting constants after `LIST_PROJECT_TASKS_SQL` constant or after other constants. We'll add after `LIST_PROJECT_TASKS_SQL` block perhaps easier.

We also need to include new interfaces after existing interfaces. We'll add after `ProjectTaskRow` interface maybe.

Let's compose repository file, copying provided with modifications.

I need to be meticulous with escape sequences in template literals. Using template string with backticks. In code, SQL constants use `\` in existing `ESCAPE '\\'` etc. We'll preserve.

For `FIND_PREDECESSOR_CHAIN_SQL`, no backslash. Good.

Now verify `FIND_TASK_FOR_PREDECESSOR_SQL` returns `predecessor_lag_days` integer; type parser number. Good.

Now think about date formatting in `listGanttTasks`. The private `formatDate(value: string | Date | null)` currently:
```
  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }
```
Our `start_date` is string 'YYYY-MM-DD' due type parser. Fine.

Now, there is a subtle TypeScript issue in repository `listGanttTasks`: `result.rows.map((row) => ({ id: Number(row.id), ... }))` where `row` typed `GanttTaskRow` which already has number types for id, so `Number(row.id)` okay. `row.predecessor_task_id === null` okay. `this.toNumber` not needed.

Now, service getGantt might import no new types.

Now test file: we might not need `userBoss`, `userManager` variables if unused but we can keep. We'll declare and assign. TS strict noUnusedLocals? TypeScript strict may include noUnusedLocals? Usually true? Existing tsconfig unknown. To avoid unused, we should use them or not declare unused. We'll only declare variables we use. But boss/manager variables may be unused. To be safe, don't declare `userBoss`/`userManager` at all. We could still create roles but not users. But we may create manager role but not user. We'll create boss role and manager role for neatness but don't need user variables. We'll use `seedRole` for boss/manager to set up roles? Do we need? No. For minimal, only create:
- org unit
- leaderRole, engineerRole, salesRole
- bossRole maybe not needed because no boss login. But spec roles include boss; test cases do not use boss. To satisfy "角色与用户（同 02A）" maybe we should create all users? DoD 2 says tests第7节用例全部存在，not roles. We can create roles for all but only users we need. But no harm.

But if we create manager role and boss role but no users, no unused variables. `seedRole` calls used. We can call without assigning if not needed:
```
await seedRole('boss', 'all');
await seedRole('manager', 'team');
```
But that loses role id for grants. We don't need manager/boss. So skip to reduce SQL.

Actually we need group_leader, engineer, sales roles. Boss not used. Manager not used. We'll skip boss/manager entirely to save and avoid wildcard permission? But spec test data includes boss; D2 says第7节用例，不是数据。fine.

Let's create only:
```
const engineerRoleId = await seedRole('engineer', 'self');
const leaderRoleId = await seedRole('group_leader', 'group');
const salesRoleId = await seedRole('sales', 'related');
await grant(engineerRoleId, 'project.view');
await grant(leaderRoleId, 'project.view');
```
No wildcard permission, no manager. That's fine for cases.

But spec required manager? not used. We'll skip.

User eD is engineer role, same as eA/eB. Good.

Need sales no project perm. We don't grant.

Now group leader scope group, but we need group_leader org_unit same as eA/eB. We set userLeader with orgUnitId.

So beforeAll:
```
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
```
No boss/manager.

`userLeader` scope group sees same unit eA/eB. Good.

Now `grant` function doesn't need wildcard handling anymore because we don't create boss. But we can keep generic. No wildcard needed. However if project.view not found, it throws. It will be found. We could simplify remove wildcard. But we can keep `if (code === '*')`. Not used, but code has branch. That's fine, no unused.

But TypeScript may warn unreachable? no.

Now ensure `insertUser` primary_role_id roleId, org_unit_id maybe null. For sales role primary_role_id set to sales role; user_role too. fine.

Now, the test is shorter.

Now, potential problem: `leader` data scope 'group', `getCurrentUserContext` scopes array will be ['group'] (resolved). `ProjectAccess` resolves group. Good.

Now, test case 10 expects `body.can_manage` false. For leader, `project.edit` not granted, pmId not leader, memberRole null, scope group, inScope true -> visible true can_manage false. good.

Now, test case 8 eD non-member: eD has group? no, org_unit null, self. But eD is not in same unit, not PM/member for P1. visible false. good.

Now, must `insertProject` for P1 use createdBy userEA. P1 pm userEA. Fine.

Now, `insertProjectMember(p1, userEB, 'member')`. Good.

Now, `insertTask` for taskB owner_id userEB. PM eA can manage project but task owner eB. fine.

Now, in controller, `projectTasks` route currently at end. We add `gantt` and predecessor after it? We need to ensure `@Get(':id/gantt')` not shadowed by `@Get(':id')`. In Nest, route with two path segments vs one segment won't conflict. But path order among siblings: If `@Get(':id')` is declared before `@Get(':id/gantt')`, Fastify/Nest will still route based on path segments count? Usually routing works by number of segments; '/projects/1/gantt' won't match '/projects/:id' because there's extra segment. So ok.

We can place new routes after `@Get(':id/tasks')` at end:
```
  @Get(':id/gantt')
  async gantt(...) {...}

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(...) {...}
```
No issue.

Now, OpenAPI path order maybe not matter.

Now, let's consider whether service `getGantt` should return status but maybe project status string includes 'active' etc. We get from base.status.

Now, one potential issue: `repository.findDetailBase` query includes `LEFT JOIN LATERAL ( SELECT ... FROM task t WHERE t.project_id = p.id )` and this lateral produces row even if no tasks. Fine.

Now, `repository.findDetailBase` returns `deleted_at` field but we don't use.

Now, let's produce final code.

Before final output, let's produce meta JSON with files:
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- docs/api/paths/projects.yaml
- apps/api/test/projects-gantt.spec.ts

We don't include projects.module.ts.

Concerns: perhaps org_unit/period table assumption; but we can mention in concerns.

Now, final output must be in exact format. I'll output JSON then file blocks.

Need ensure each `<<<FILE path="...">>>` block contains full file. For YAML file large, copy.

Let's start drafting final.

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","docs/api/paths/projects.yaml","apps/api/test/projects-gantt.spec.ts"],"needs":[],"concerns":["projects-gantt.spec.ts 需要向 org_unit、period 写入测试数据，但任务卡未提供这两张表的完整 DDL；实现按项目惯例假设 org_unit(id,name,parent_id)、period(id,month) 可最小插入，若迁移中列名不同，集成测试会失败并需按实际 schema 调整测试 SQL。","projects.module.ts 未改动：现有文件已导入 AuditModule，符合规格第 3.13/8.14 节。"],"self_review":"规格第 9 节 DoD 逐条自查：新增 2 个路由与 2 个 service 方法；repository 新增 4 个方法；DTO 新增 2 个 schema；设置前置任务按顺序校验访问权限、项目状态、任务归属、清除、自身、前置有效性、成环；成功写审计；甘特接口只要求 visible、不返回分数字段并排除 cancelled；契约追加 2 个路径且未使用跨路径 $ref；测试文件包含规格第 7 节 11 个用例，无 skip/only/todo；未修改禁止文件。SQL 均参数化，无密钥硬编码，未使用 any/@ts-ignore，业务时间使用 Clock 注入。"}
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

    const predecessorId = dto.predecessor_task_id;
    const resultLagDays = predecessorId === null ? 0 : dto.lag_days;

    await this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }
      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const task = await this.repository.findTaskForPredecessor(
        q,
        taskId,
        projectId,
      );
      if (!task) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      const before = {
        predecessor_task_id: task.predecessor_task_id,
        predecessor_lag_days: task.predecessor_lag_days,
      };

      const now = this.clock.now();

      if (predecessorId === null) {
        await this.repository.updateTaskPredecessor(q, taskId, null, 0, now);
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.task_predecessor',
            targetType: 'task',
            targetId: String(taskId),
            before,
            after: { predecessor_task_id: null, predecessor_lag_days: 0 },
          },
          q,
        );
        return;
      }

      if (predecessorId === taskId) {
        throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
      }

      const predecessor = await this.repository.findTaskForPredecessor(
        q,
        predecessorId,
        projectId,
      );
      if (!predecessor || predecessor.status === 'cancelled') {
        throw new AppError(
          'VALIDATION_FAILED',
          '前置任务必须是本项目未取消的任务',
        );
      }

      const createsCycle = await this.repository.findPredecessorChain(
        q,
        predecessorId,
        taskId,
      );
      if (createsCycle) {
        throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
      }

      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorId,
        dto.lag_days,
        now,
      );
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before,
          after: {
            predecessor_task_id: predecessorId,
            predecessor_lag_days: dto.lag_days,
          },
        },
        q,
      );
    });

    return {
      task_id: taskId,
      predecessor_task_id: predecessorId,
      predecessor_lag_days: resultLagDays,
    };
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

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1
     AND project_id = $2
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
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

export interface PredecessorTaskRow {
  id: number;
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
        row.predecessor_task_id === null
          ? null
          : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async findTaskForPredecessor(
    q: Queryable,
    taskId: number,
    projectId: number,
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
    targetTaskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ depth: number }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, targetTaskId],
    );
    return (result.rows[0]?.depth ?? 0) > 0;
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
        row.predecessor_task_id === null
          ? null
          : Number(row.predecessor_task_id),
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

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.number().int().positive().nullable(),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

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

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 项目甘特图数据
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
        description: 项目不是进行中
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

```

<<<END>>>

<<<FILE path="apps/api/test/projects-gantt.spec.ts">>>
```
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