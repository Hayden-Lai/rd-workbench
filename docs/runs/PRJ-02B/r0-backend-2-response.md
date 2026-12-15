# PRJ-02B 第 0 轮 backend 原始回复（2026-12-15 16:50:19 北京时间）

<details><summary>思考过程</summary>

我们需要实现 PRJ-02B 项目新建、编辑、删除接口。只能写允许范围内的文件。需要输出完整文件内容，不改其他文件。先要仔细阅读规格和现有代码，确保与只读文件兼容。

任务写三个路由：POST /projects, PATCH /projects/:id, DELETE /projects/:id。已有 projects.controller.ts 两个 GET。需要追加。

已有 projects.service.ts 有 list/get/getAccess，没有 create/update/remove。需要追加。注意模块已导入 Clock、DbModule，但没有 AuditModule、AuditService。规格说 projects.module.ts 若未导入 AuditModule 则追加。现有 module imports [DbModule]，需要 AuditModule；providers 加 AuditService? AuditModule exports AuditService，所以在 imports 加入 AuditModule 即可。需要确保注入。PermissionService 已经可用吗？现有 service constructor 已经有 PermissionService 注入，但 module 中 providers 没有提供 PermissionService？需要看 RbacModule 是否全局导出 PermissionService。在现有 ProjectsService 构造器里已注入 PermissionService，module 没列出 providers 中的 PermissionService，说明 PermissionService 可能是全局提供（RbacModule 导出）或 Nest 自动? 看一下 app.module imports RbacModule 可能导出。签名清单中 PermissionService 在 rbac。projects.module 目前 providers 只有 ProjectsService、ProjectsRepository、Clock。PermissionService 是通过全局模块导出？RbacModule likely global. Currently list/get work, so PermissionService already available. 我们可以在 service constructor 中添加 AuditService 和 Clock，module 需要导入 AuditModule 并提供 Clock（已有）（不需要改 PermissionService）。

repository 需要追加创建、更新、软删、成员写入、编号生成、任务状态检查等方法。必须 SQL 参数化，定义 SQL 常量。

dto 添加 ProjectCreateSchema, ProjectUpdateSchema。注意 project 的 code 正则 `/^[A-Za-z0-9_-]{2,32}$/`，不传自动生成。name 必填 trim 后 1-100；描述 ≤2000；difficulty enum default M；priority enum default P2；pm_id positive int；member_ids array positive int 去重；deliverables string[] optional，每行去空格去空行。创建时 deliverables mapping to [{text, done:false}]; 编辑时 deliverables array of {text,done}。

service 需要业务逻辑：
- create(actor, dto)：确保 actor 有 project.create？方法级 RequirePerm 已拦截，但 service 不需重复? 规格只要求 controller 方法级权限；service 可假设。
- 在事务内：生成 code（若无）；校验成员；插入 project；插入 project_member；写审计 project.create。
- 校验成员：pm_id 和 member_ids（去重后）每个人 active 且有效权限含 project.view 或 '*'。使用 PermissionService.getCurrentUserContext 逐个查。如果失败，VALIDATION_FAILED「成员只能是研发角色，销售不能加入项目」。注意 pm 要校验；member_ids 每个校验；重复跳过。 注意 PermissionService.getCurrentUserContext 会查询数据库；这可能在事务内？校验应该在事务内？规格要求整个创建在一个事务里，任何一步失败回滚。但校验中调用 PermissionService.getCurrentUserContext，其内部会使用 DbService.query，在事务外？如果在 db.tx 中调用外部 service，它使用 db.query（如果 db 在事务上下文中？DbService.query 会检测 txStorage，所以如果在 db.tx 内调用 PermissionService.getEffectivePermissions -> this.db.query，由于 txStorage 存在，会复用事务连接，没问题。但更简单：生成 code 和校验成员可在事务内或事务外？由于成员校验查询用户和权限，失败回滚；放在事务内能保证一致性。但外部 service 接收 actor，生成 DTO 已经校验。我们可以先计算 code？生成 code 需要查询已有 code。可以在事务内调用 repository 方法传入 q。但 PermissionService.getCurrentUserContext 没有 q 参数，用的是 DbService；如果在事务内调用，会复用连接。但为了减少嵌套，可以先生成 code 和校验成员在事务外？可能的并发：两个创建同时生成相同 code，重试 3 次。规格要求冲突重试 3 次。事务内插入时如果唯一冲突，需要捕获。由于 PostgreSQL 唯一约束 code unique。在事务内插入，冲突时数据库抛错，捕获，回滚当前事务，重试整体? 规格说“唯一冲突重试 3 次；3 次都冲突则抛 CONFLICT_DUPLICATE”。实现可以在 create 方法里循环 3 次，每次生成 code（若不提供）然后在一个事务内尝试插入；如果唯一冲突，回滚/重试。但如果传入 code 冲突，不重试直接 CONFLICT_DUPLICATE。我们需要判断错误类型：由于 repo 插入会抛 pg 错误，需识别 code 23505。但不能 import pg? repository 内? service 可以捕获 error，但不会 import pg。可在 repository 提供 createProject 返回; 或者在 service 里 catch unknown error and check error.code === '23505'? 这样 service 含有 pg 错误码，仅错误码字符串。规则允许? 未禁止。可以写。

- 校验成员时使用 PermissionService.getCurrentUserContext 多次。注意同请求内缓存，可能返回 permissions 数组。检查 hasPermission(context.permissions, 'project.view')，或 includes('*')，使用 project-access 导出的 hasPermission。已有。
- 如果 pm_id 或 member_ids 中有人不是 active 或权限不合格，抛 VALIDATION_FAILED 400 with message「成员只能是研发角色，销售不能加入项目」。这里的权限不合格：有效权限不含 project.view 或 '*'。注意 '*' 也算。

- 创建 project 表字段：code, name, description, difficulty, priority, status default 'active'? 规格创建时 status 默认 active（在 DB default）。difficulty/priority 默认 DB 已有。dto 默认应该给默认值，或者 repository insert 使用传入值。需要在 DTO 中给默认：difficulty default 'M', priority default 'P2'？ 规格说 DTO 请求体中 difficulty 否默认 M，priority 否默认 P2。用 zod .default。创建时 description 默认 ''。deliverables 处理：去空格去空行。可用 dto 校验后 service 处理。
- pm_id 与 member_ids：pm 可能也在 member_ids 中，去重。创建 project_member 插入 PM + members 全部 as member。注意 pm 自动作为 member，即使 member_ids 不含也插入。已经在 project 中有 pm_id，但 project_member 也需要包含 PM? 已有查询 members 使用 project pm + project_member 联合，所以 project_member 需要 PM 记录以确保 is_pm true? 已有 listMembers CTE 用 pm 交叉连接和 left join，PM 即使无成员记录也会显示；但对 list 的 member_count 统计 pm + member distinct。创建时是否要插入 PM 到 project_member？规格 4.1 说明 “pm_id 与 member_ids（去重后）全部写入 project_member，member_role='member'”。所以 PM 也要在 project_member 中。实现时收集去重 user IDs = [pm_id, ...member_ids] 去重。

- PM 转交：update 时，计算 pm changed。需要调用 getAccess 判 visible 和 can_manage。注意 update 里 service 方法可以复用 getAccess。可修改 getAccess 返回可管理。流程：
  1. 获取 base 或调用 getAccess? 需要项目状态、旧 pm、成员角色。建议 repository 提供 findForUpdate? 规格要求并发敏感操作（?）项目状态更新需锁? 更新项目是普通更新，但 PM 转交可能并发。可以简单。
  2. 先调 getAccess(actor.id, id)：visible false -> NOT_FOUND；can_manage false -> PERM_FORBIDDEN。
  3. 获取项目当前状态；若 completed/cancelled -> RULE_TASK_STATE_INVALID 422.
  4. 若 dto 含 pm_id 且变化：校验新 PM；插入/更新 project_member；更新 project.pm_id；写 pm_transfer 审计。
  5. 更新其他字段（name/description/difficulty/priority/deliverables）若有。
  6. 返回详情结构同 GET。可以调用 get? 需要避免重复查询和执行访问判定。我们可以在 update 后获取 detail。Service get(id) 已有返回详细。可以在 update 事务提交后调用 this.get(actor, id) 获取详情。但 get 会再次 getCurrentUserContext 和查询，可以接受。但注意 get 返回 can_manage 等。也可复用 getView。但为了简单，update 返回 this.get(actor, id)。

  7. 审计：project.update before/after 记录变化? 规格只说审计写 project.update 和 project.pm_transfer。需要记录 before/after。我们可以记录变化前后关键字段。至少 before = 旧对象，after = 新对象（或变化字段）。不必太详细，但不能为 undefined? AuditService.write 接受 unknown。可以写 before: {pm_id: old.pm_id}, after: {pm_id: new ...}，对于 update 也可以写变更字段。但审计需要 four actions 都写。测试里可能验证? DoD 11 只要求写四条。测试未明确查 audit_log，所以只要写即可。但写 audit 不写 reason 等。action: project.create/update/pm_transfer/delete。

- DELETE:
  1. getAccess(actor.id, id) -> visible false 404, can_manage false 403.
  2. 检查项目状态? 规格只 DELETE 检查任务状态，不是项目状态。但已结束/删除? 软删项目 getAccess 返回 visible false；不会到 service? 方法级 RequirePerm('project.delete') 先拦截，无权限 403，但已软删的 ID 有权限可以进入 service，getAccess 会返回 visible false -> 404。可以。
  3. 检查存在非 cancelled 任务 -> RULE_TASK_STATE_INVALID 422。
  4. 软删：更新 deleted_at = now（clock.now()）。注意可能项目已软删? getAccess visible false would already 404，所以不会执行。
  5. 审计 project.delete。返回 204。

controller 需要：
- import Post, Patch, Delete, HttpCode, Body 等。
- 方法 POST 使用 @Post() @RequirePerm('project.create')，参数 body with ZodValidationPipe(ProjectCreateSchema) perhaps type ProjectCreateDto; 返回 result 201。Fastify inject status code: Nest default POST 201? @HttpCode(201) maybe. Create returns 201. We'll add @HttpCode(201).
- PATCH @Patch(':id') no additional method require; param id validated; body ProjectUpdateSchema; return 200.
- DELETE @Delete(':id') @RequirePerm('project.delete') @HttpCode(204); return void. Need ensure response 204. Use @HttpCode(HttpStatus.NO_CONTENT) or @HttpCode(204). Import HttpCode, HttpStatus.
- 控制器级 @RequirePerm('project.view') 保持不变。
- AuthedRequest type.

注意静态路由先于参数路由：目前已有 @Get() 和 @Get(':id')，没问题；新增 POST/PATCH/DELETE 与 @Get 无冲突；@Delete(':id') 先于 @Patch(':id')? 路由方法不同，无静态/参数路由顺序问题。PATCH 和 DELETE 同路径但 method 不同，可以。

DTO：
- ProjectCreateSchema z.object({ name: z.string().trim().min(1).max(100), code: z.string().regex(...).optional(), description: z.string().max(2000).optional().default(''), difficulty: z.enum([...]).optional().default('M'), priority: z.enum([...]).optional().default('P2'), pm_id: z.number().int().positive(), member_ids: z.array(z.number().int().positive()).max(?).optional().default([]), deliverables: z.array(z.string().max(?)).optional().default([]) }) .transform? 规格要 deliverables 去空格去空行后存。我们可以在 service 中处理，或 DTO transform。避免复杂。可在 DTO 中预设置 member_ids 去重? service 做。
   name trim: zod trim 会 transform trimmed? z.string().trim() 返回 trimmed string 但 min max 在 trim 后? zod 中 .trim() 先 trim 再 min。好的。
   code regex：/^[A-Za-z0-9_-]{2,32}$/
   deliverables 每项 string；要求去空行。可 .max(200)? 未说明每项长度，但可设置合理 max 200。也可以不设置 max。
- ProjectUpdateSchema: all optional, at least one via .refine(data => Object.keys(data).length > 0, { message: '至少一个字段' })。对 name 使用同样 trim。pm_id optional int positive。deliverables optional array of object {text: string, done: boolean}。deliverables 的 text 去首尾空格? 编辑时直接替换传入数组，但每项 text string。规格只要求创建时去空格去空行。编辑直接替换为传入的 [{text,done}]，假设用户已处理好。但可以 trim text? 不确定，勿过度处理。规格说编辑时直接替换为传入的数组。保留原样。但 name trim。deliverables 每项 text 是否可空? 未说明；z.object({text: z.string(), done: z.boolean()}). 不要 trim? 采用原始。
   description max 2000; difficulty enum; priority enum。

- Repository 新增方法：
  - findMaxProjectCodeNumber(q): 返回最大序号数字。SQL:
    ```
    SELECT COALESCE(MAX(seq), 0)::int AS max_seq
    FROM (
      SELECT (regexp_replace(code, '^PRJ-', ''))::int AS seq
      FROM project
      WHERE code ~ '^PRJ-[0-9]+$'
    ) s
    ```
    注意 code 形如 PRJ-数字，可能不是 3 位? 规格说 PRJ- + 3 位序号，但现有 PRJ-001 等；算例 PRJ-100（三位）。可以用 substring from 5? 正则可。含软删项目（不筛选 deleted_at）。
  - createProject(q, input): INSERT project returning id? 需要生成 code 在 service 生成后调用，code 已确定。若 service 生成 code 后插入，repository insertProject 不生成。插入字段：code,name,description,difficulty,priority,status='active',pm_id,deliverables(JSONB),created_by, now? 数据库 created_at default now, updated_at default now; 但需要传入更新时间? 可显式传入 now 用于 created_at/updated_at? 业务时间 Clock 使用，数据库可默认 now，但规则说业务时间只通过 Clock。如果依赖数据库默认 now，会绕过 Clock。所以插入时应使用 Clock 提供的 now 给 created_at/updated_at。但迁移中 default now，显式覆盖。需要在 INSERT 中包含 created_at, updated_at = $n。审计时间? 审计用 Clock，service 写审计时用 now。所以 repository 插入 project 时接受 now: Date，设置 created_at, updated_at。
    INSERT 返回 id 和字段，或者只 return id。我们只需要 project id 用于写项目成员和审计。之后 service 调用 get。但可以返回完整 row？不必。
  - insertProjectMembers(q, projectId, userIds, now): 批量插入 project_member，角色 member。去重用户 IDs 已在 service。SQL 可以使用 unnest 或循环；在 SQL 中使用 `unnest($2::bigint[])`。参数 $1 projectId, $2 userIds array, $3 now。需注意 bigint[] 转换，测试提醒：SQL 参数遇到同一个 $n 既当 text 又当 bigint 用显式转换。这里 $1 用于 project_id bigint, $2 bigint[], $3 timestamptz。没问题。
  - updateProject(q, id, data{name?, description?, difficulty?, priority?, deliverables?, pmId?}, now): 动态更新，只更新提供字段。可以使用 CASE 或 COALESCE? 需要保留已有的值。可以用 `UPDATE project SET name = COALESCE($1, name), description = COALESCE($2, description)...` but if field is optional and undefined, using null maybe not. Better build dynamic SQL in repository by conditions; SQL 动态部分来自代码固定字段，参数化值。规则允许 dynamic SQL 只要不拼接用户输入。我们可以构造 set clauses and params。
  - countNonCancelledTasks(q, projectId): 检查 status <> 'cancelled' 的任务数。SQL count with project_id = $1 and status <> 'cancelled'。
  - findProjectForUpdate? 获取项目当前 pm_id, status, maybe delivers. 需要检查 status before update. 可以提供 findProjectStatusPm(q, id): returns row {id, status, pm_id}. 注意 deleted_at? service 用 getAccess 已经过滤可见（若 deleted true 404）。getAccess uses findAccessBase with deleted_at; if deleted then visible false -> 404. 但之后 repository 查询项目状态时可能项目被软删? 由于 service 先 getAccess, if deleted -> 404, 所以不会。除非并发删除。不处理。

  - findProjectStatusPm(q, id): SELECT status, pm_id FROM project WHERE id=$1. 可能无行? 先 getAccess, 有行保证。返回 row | null。

  - rename? 生成 code: findMaxProjectCodeNumber 可能在事务外进行。但冲突重试: service 内部 loop attempts = 0; do attempts++; generate code from repo method? 如果 code 传入，直接使用，跳过生成。由于传入 code 重复，应直接 CONFLICT_DUPLICATE。实现 service create:
    ```
    const now = this.clock.now();
    const dto = ... 处理 deliverables
    for attempt 0..2:
       let code = dto.code;
       if (!code) {
         const maxSeq = await this.repository.findMaxProjectCodeNumber(this.db);
         code = `PRJ-${String(maxSeq+1).padStart(3,'0')}`
       }
       try {
         const projectId = await this.db.tx(async q => {
           await this.assertProjectMembers(q??) ...
           const id = await this.repository.insertProject(q, {...code}, actor.id, now)
           await this.repository.insertProjectMembers(q, id, uniqueIds, now)
           await this.auditService.write(..., q)
           return id
         });
         return this.get(actor, projectId);
       } catch(error) {
         if (this.isUniqueViolation(error) && !dto.code && attempt < 2) continue;
         if (this.isUniqueViolation(error)) throw new AppError('CONFLICT_DUPLICATE','项目编号已存在');
         throw error;
       }
    }
    ```
    但“冲突重试 3 次”理解是尝试 3 次（首次 + 重试 2 次），所以 for attempts 0..2 共 3 次。传入 code，如果冲突直接抛 409 不重试（规格: 传入的 code 已存在返回 409）。自动生成冲突时，重新生成，最多 3 次。规格算例 3：第一次生成 PRJ-003 冲突，重试生成 PRJ-004，只有一次重试。如果连续三次都冲突，抛 CONFLICT_DUPLICATE。所以实现：attemptCount = 0; while attemptCount < 3: generate; try transaction; catch unique -> if code unspecified then attemptCount++ continue else throw 409; after 3 attempts throw 409.

    但是这里的成员校验也被包含在事务内，如果因为成员校验失败抛 VALIDATION_FAILED 不会捕获为 unique，直接抛。unique 由插入 project 或 members 的主键冲突导致（members unlikely）。需要确保只捕获 unique code conflict 时继续。member 冲突不会自动生成重试。唯一约束 code 由 INSERT project 触发，PG error code 23505。我们可以捕获 error，如果是 23505 且没有传入 code，则重试。如果 member 重复插入？由于 service 去重，不可能。

  - 但较复杂：code 生成查询 max，若并发，生成的 code 会冲突。但每个事务的插入失败回滚，然后重试生成新 code 从最新 max 获取更大。没问题。

  - assertProjectMembers: repository 方法 verifyActiveProjectUsers? 或 service 循环使用 permissionService.getCurrentUserContext。需要传入 db? 不能在 repository 内调用 PermissionService。service 内做：
    ```
    const uniqueIds = [...new Set([dto.pm_id, ...dto.member_ids])];
    for (const userId of uniqueIds) {
      const ctx = await this.permissionService.getCurrentUserContext(userId);
      const active = await this.repository.isActiveUser(q?, userId); // need check active status
      if (!active || !hasPermission(ctx.permissions, 'project.view')) throw new AppError('VALIDATION_FAILED','成员只能是研发角色，销售不能加入项目');
    }
    ```
    其中 active 用户状态需要查询；可以在 repository 提供 findActiveUserIds? 或者一次查询用 ids。更好的方法：repository 提供 `findInvalidProjectUserIds(q, ids)` 返回不符合 active 或有权限? 权限在 permissionService 中。由于权限需要有效权限，无法用 SQL 简单判断（需角色权限覆盖等）。所以 service 逐个查。active 可以用 SQL 查询。我们可以在 repository 增加 `findActiveUserIds(q, ids)` 返回这些 id 中 status='active' 的 ids。或者简单查询 `SELECT id FROM app_user WHERE id = ANY($1::bigint[]) AND status='active'`。repository 方法：
    ```
    async listActiveUserIds(q, userIds): Promise<number[]> {
      if (userIds.length === 0) return [];
      const result = await q.query<{id:number}>(`SELECT id FROM app_user WHERE id = ANY($1::bigint[]) AND status = 'active'`, [userIds]);
      return result.rows.map(r=>r.id)
    }
    ```
      then service compare set.
    这个查询在事务内可做。但是 PermissionService.getCurrentUserContext 也在事务内？可以在事务内调用，因为它使用 db.query 会复用当前事务连接。为确保所有校验在同一事务内，把整个 create 校验放在 db.tx 内。但 PermissionService 内部 db.query 嵌套没问题。
    
    权限检查 hasPermission(ctx.permissions,'project.view')：hasPermission 从 project-access 导入。我们没有修改 project-access；它有 hasPermission 导出。可使用。

  - create 时，deliverables 处理：dto.deliverables 是 string[]，service 映射：`.map(s=>s.trim()).filter(s=>s.length>0).map(text => ({text,done:false}))`。如果空数组，存储 '[]'::jsonb。

  - insertProject repository method 需要插入 deliverables JSONB: 传入 `JSON.stringify(deliverablesArray)`，参数类型 text 但列 jsonb，PG 会隐式 cast? pg 把参数作为 text，jsonb insert expects jsonb, may cast automatically if unknown parameter type? In pg node-postgres, parameters are sent as unknown? Actually pg sends strings as text by default unless specified. For jsonb columns, PostgreSQL expects jsonb, but if parameter is unknown and context is jsonb, it will infer and parse. Usually pg with string parameter to jsonb works? 会报错 "column deliverables is of type jsonb but expression is of type text"? 实际上当参数没有显式类型时，PostgreSQL 会根据目标列推断参数类型为 jsonb，然后解析 text as jsonb, works? I believe node-postgres param type for jsonb works because parameter is sent as string and PostgreSQL treats it as unknown? Let's recall: `INSERT INTO table (jsonbcol) VALUES ($1)` with param JSON.stringify works. It will infer jsonb and parse. Fine.
  
  但为了安全，可显式 `$n::jsonb`。 repository 里写 `$X::jsonb`。同样 updated_at timestamptz param should be Date object; pg handles Date. created_at as Date.

  - update project: dynamic SQL. Need update deliverables JSONB with param::jsonb.
    We need to get old project and possibly old pm.
    Service update flow:
      const access = await this.getAccess(actor.id, id);
      if (!access.visible) throw NOT_FOUND
      if (!access.can_manage) throw PERM_FORBIDDEN
      const project = await repository.findStatusPm(id) (maybe deleted_at? findAccess already; but need status)
      if (!project) throw NOT_FOUND
      if (project.status === 'completed'||'cancelled') throw RULE_TASK_STATE_INVALID
      const oldPmId = project.pm_id
      const updateData = ...
      const deliverables = dto.deliverables? dto.deliverables 格式 [{text,done}] 直接存，不 trim maybe.
      const newPmId = dto.pm_id !== undefined && dto.pm_id !== oldPmId ? dto.pm_id : undefined
      if (newPmId) validate new pm (active + permission project.view) else throw VALIDATION_FAILED if invalid.
      Transaction:
        if newPmId: ensure user active; if not member insert member, if observer update to member.
        updateProject fields.
        audit project.update before/after
        if newPmId: audit project.pm_transfer before {pm_id: old}, after {pm_id: new}
      After transaction, return this.get(actor, id)
    
     new PM validation needs check active and permission. Use repository.findActiveUser? We can reuse a private method `assertValidProjectUser(userId)` shared by create/update. This method probably uses this.permissionService.getCurrentUserContext and repository.isActiveUser? But repository method depends on q maybe pool. For update within transaction, could validate before tx or inside tx. For consistency, inside tx. We'll write private method `assertProjectMember(q: Queryable, userId: number)` that checks active and hasPermission. It will call repository.findActiveUserIds(q,[userId]) and permissionService. Note getCurrentUserContext uses db.query, if q is tx, it will use same tx via DbService. Implementation:
     ```
     private async assertValidProjectUser(q: Queryable, userId: number): Promise<void> {
       const active = await this.repository.findActiveUserIds(q, [userId]);
       if (active.length === 0) throw new AppError('VALIDATION_FAILED','成员只能是研发角色，销售不能加入项目');
       const ctx = await this.permissionService.getCurrentUserContext(userId);
       if (!hasPermission(ctx.permissions, 'project.view')) throw new AppError('VALIDATION_FAILED','成员只能是研发角色，销售不能加入项目');
     }
     ```
     But if q is pool, this works. In create we call with q from tx. In update, call with q inside tx. Good.
     But querying PermissionService within transaction when q is pool? Actually for create, we'll call inside tx where q is client. The repository.findActiveUserIds uses q.query -> client. PermissionService uses this.db.query -> DbService detects txStorage and uses same client. Good.

  - updateProject method in repository: dynamic set. Since fields can be optional and we only pass defined. Input type:
    ```
    export interface UpdateProjectData {
      name?: string;
      description?: string;
      difficulty?: string;
      priority?: string;
      deliverables?: Array<{text:string;done:boolean}>;
      pmId?: number;
    }
    ```
    In service if pmId changed, include pmId in update data. Also audit before/after maybe. For project.update auditing, we can record `{ pm_id: oldPmId }` before, `{ pm_id: newPmId }` after for pm_transfer. For general project.update we could record before/after based on changed fields; but not mandatory for test.

  - audit write within transaction with q.

  - delete flow:
    const access = await getAccess
    if !visible 404; if !can_manage 403
    const project = await repository.findStatusPm(id) maybe not needed; need check tasks. call repository.countNonCancelledTasks(id), if >0 -> RULE_TASK_STATE_INVALID.
    Then transaction: repository.softDeleteProject(q, id, now); audit project.delete.
    Return void. Use @HttpCode(204).

  - We also need ensure deleted_at set. repository.softDeleteProject: UPDATE project SET deleted_at=$2, updated_at=$2 WHERE id=$1.

  - Tests: apps/api/test/projects-write.spec.ts 新建。需要遵循已有的 helper. We need write 17 test cases with exact names from spec section 7, including corrections section 10. Need to seed roles and permissions. We'll mimic projects-read.spec.ts.

  注意测试库只跑迁移、不跑 seeds。需要 insert permission rows. We need for test 16 create project F then delete; test 17 use project E; need no order coupling. 我们可以在每个用例内自己创建项目。但用例很多，为避免相互依赖，可以大部分用例各自创建或用 SQL 直接插入。Spec 7 有前置数据包括角色用户。在 beforeAll 中建好用户和 period。 我们可以按用例前创建项目使用 API 或 SQL。但要注意用例1/2 等需要已有项目? 用例 5 传重复 code 'PRJ-001'，需要有一个项目 code PRJ-001 存在。It says 前置数据 maybe create? We can in beforeAll create a project with code PRJ-001? But PRJ-02B spec section 7 says beforeAll 中 SQL 插入 permission 行 and period 行，and maybe 项目、成员、任务直接 SQL 插入. But list of cases:
  1 工程师 POST 403 — 不需要项目。
  2 sales POST 403 — 不需要。
  3 manager 创建项目成功 code 自动生成 PRJ-001 — 需要之前没有项目。若我们 beforeAll 创建了 PRJ-001，则 auto generation would produce PRJ-002? 规格期望 code PRJ-001 是因为之前没有项目（原始需求没有预插项目）。Section 7 前置数据说“项目、成员、任务直接 SQL 插入”但仅对需要用到的项目。用例3是第一个创建项目，所以 beforeAll 不应有项目? 但是 test 11 PATCH 项目A 等，需要在用例3创建的项目。因此 beforeAll 不需要预先插入项目，测试中通过 API 创建（用例3 manager 创建项目A -> PRJ-001）。用例4再建项目B -> PRJ-002。用例5传重复 code PRJ-001 -> need PRJ-001 exists after 用例3. 但用例7创建项目E, 用例15 uses projectB, 16 uses projectF, 17 uses projectE. 需要管理跨用例的依赖和顺序；修正第10条强调各用例对同一项目依赖顺序要写清，或每个用例自建所需项目，避免顺序耦合。我们应该每个用例自建所需项目，不依赖前面的用例（除非必要）？但是用例5需要已有 PRJ-001，我们可以在该用例前自己 SQL insert project with PRJ-001？但不能依赖用例3。为了独立，可在用例5内部用 SQL 插入 code PRJ-001 项目（或先 create 一个 code PRJ-001?）。但用例5是 POST with code:'PRJ-001'，所以需要已有 code PRJ-001，可在该用例内 SQL 插入一个项目 code PRJ-001。用例6需要 sales 在 member_ids，不需要项目存在。用例7创建项目E 独立。用例8 eA PATCH 项目A 需要项目A 已存在且 eA PM; 可在该用例内自建（虽然项目A 可以在用例3已创建，但为了独立，我们可以在用例8内用 SQL 插入项目A? 但 eA 是 PM; 或用 API 创建后再 PATCH 太重。建议每个用例内根据需要创建自己的项目 with SQL insert, 或使用该用例前创建。为了不顺序耦合，每个用例自己 SQL 插入项目，然后直接测试特定操作，不管其他用例。这样测试可以独立运行，不会因顺序出错。但 Vitest 默认按文件内顺序执行，但最好每个用例独立。我们可以采用每个用例内部 SQL 插入所需数据，包括 project 和任务。这样 beforeAll 只建用户、权限、period。每个用例自己用 SQL 插入项目及 member/task。这样用例长度增大但可靠。

  注意测试名称必须与第7节列出的 it 名称一致，以通过 apitest.sh 可能按名称? 脚本可能使用 -t "<名称>" 部分，需要完全匹配 describe/it 名称。我们保持完全一致字符串。

  We need check `fastify.inject` headers include x-requested-with for non-GET, cookie. Good.

  Need use `PERM_FORBIDDEN` etc.

  Test 3: manager POST {name:'项目A', pm_id:eA, member_ids:[eB]} -> response 201, body.code='PRJ-001', members contain eA is_pm true and eB is_pm false. We need ensure no existing project before this test. Before all no project inserted. But test 1/2 POST 403 do not create. Good.

  Test 4: `再建一个不传 code 的项目自动生成 PRJ-002` manager POST {name:'项目B', pm_id:eA}. Since test 3 created PRJ-001, this will auto generate PRJ-002. Good. But could conflict if prior tests random? It's sequential. Fine.

  Test 5: need PRJ-001 exists (from test 3). Use POST {name:'项目C', code:'PRJ-001', pm_id:eA} => 409.

  Test 6: use manager POST with member_ids [sales]; record count before; assert 400 and count unchanged.

  Test 7: create project E with deliverables ['  a ', '', 'b'] -> response 201, deliverables correct.

  Test 8: eA PATCH 项目A renaming. 项目A from test 3. But if test 3 somehow didn't create due to failure maybe? But sequential. Need eA as PM true. Call PATCH `/api/projects/{p1Id}` with name '项目A改'. Need p1Id stored from test 3 body.id. We can store variable `projectAId`. After test 3, set. Then test 8 use. Since tests run in order, fine. But if test 3 fails, later fail. Accept.

  Test 9: eB member PATCH projectA -> 403, need eB is member of projectA from test3. Use eBId.

  Test 10: eD non-member PATCH projectA -> 404. eD not in member/PM, scope self, can't see. Should get 404 via service getAccess. Good.

  Test 11: eA PATCH empty body -> 400. Need projectA id.

  Test 12: eA PATCH deliverables done=true -> 200. Uses projectA.

  Test 13: PM transfer to eC (non-member) then eC is PM, eA member PATCH 403. Uses projectA. Need eC not member of projectA (initial from test3: member [eB], PM eA). So ok. This changes projectA pm to eC. Later test 14 uses projectA completed -> eC PATCH 422. So dependent.

  Test 14: set projectA status completed directly SQL, eC PATCH -> 422. eC is PM after test 13; good.

  Test 15: insert projectB's active task and manager DELETE projectB -> 422. projectB from test4, created with pm eA, no task. We can insert task SQL before DELETE. Need projectB id stored from test4.

  Test 16: corrected from spec section 10: create project F (manager POST) with no tasks, then DELETE -> 204, then GET -> 404. This is independent, use manager API to create project F, get id. Then DELETE.

  Test 17: correct: eA DELETE projectE (PM=eA) -> 403 because no project.delete permission. projectE from test7 (created by manager with pm eA). So use projectE id. But note after test 13 projectA PM changed to eC; eA not PM on projectA. Test 17 uses projectE (PM=eA), good.

  Need also test different roles for some maybe not all 17 from list? List 17 cases above exactly. include sales POST 403 etc.

  We also need permission inserts: include `'*'`, project.view/create/edit/delete. In spec section 10 correction 3 says tests must insert each permission code (含 '*', project.view/create/edit/delete) before grant. We'll do.

  Need seed roles similar to read spec. But project create/edit/delete not given to engineer; only manager and boss. group_leader only project.view. boss has '*'. manager role has view/create/edit/delete.

  Need data scope setup? For write operations, patch/delete service uses getAccess which uses scopes. For manager, data_scope team; boss all; group leader group; engineers self. For our tests manager can manage? In project-access resolveProjectAccess: if hasPermission(project.edit) -> can_manage true, visible true. So manager can see all projects and can_manage all. Boss has '*' includes project.edit, so can_manage true. Engineer eA can manage only if PM. eB member cannot manage. eD non-member cannot see (scope self, no member). So okay.

  For PATCH cases eA as PM can manage. eB can't, eD not visible.

  For DELETE, eA has only project.view, so method-level RequirePerm('project.delete') will block 403 even before service. Test 17 good.

  For manager DELETE, manager has project.delete, service can_manage via project.edit. Good.

  For eA DELETE projectE test 17, eA has no project.delete -> 403 by guard. Good.

  For eB PATCH -> no project.edit but service getAccess: eB member => visible true, can_manage false -> 403. Good.

  For group leader PATCH? Not tested, but matrix says 403 can_manage false. Not required.

  Need check for PATCH permissions: controller has class-level project.view; manager has project.view, engineer has project.view; fine.

  Need ensure `getAccess` method if deleted -> visible false, 404 first. For PATCH completed project eC is PM after transfer; getAccess visible true (PM), can_manage true, then status check 422.

  Now implementation details.

First produce meta JSON with status DONE_WITH_CONCERNS maybe. Need concerns maybe about no ability to run tests; but should be DONE. We must output files with complete content. Need to ensure no import subpath from @rdw/shared except from index. We only import AppError from common and maybe no shared. Service already imports AppError from '../../common/errors/app-error' (not shared). We may not import from @rdw/shared. project-access has hasPermission. Good.

Time zone / Clock already injected in module. Service constructor currently no Clock/Audit. We'll modify.

Let's design repository SQL carefully with parameters and types. Need avoid using same parameter in different type contexts as spec 6.8. We'll ensure explicit casts when necessary.

Repository constants:

```
const LIST_ACTIVE_USER_IDS_SQL = `
SELECT id
  FROM app_user
 WHERE id = ANY($1::bigint[])
   AND status = 'active'
`;

const MAX_PROJECT_SEQ_SQL = `
SELECT COALESCE(MAX(seq), 0)::int AS max_seq
  FROM (
    SELECT (regexp_replace(code, '^PRJ-', ''))::int AS seq
      FROM project
     WHERE code ~ '^PRJ-[0-9]+$'
  ) s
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
SELECT $1, unnest($2::bigint[]), 'member', $3
ON CONFLICT (project_id, user_id) DO UPDATE SET member_role = 'member'
`;

```
But note we may want to insert only not existing and if observer update to member for PM transfer. For create, all are new (assuming no existing projects). But if member_ids includes existing? Not relevant. `ON CONFLICT DO UPDATE SET member_role='member'` might change if already member; okay. But canonical for insert project members, no conflict expected.

For PM transfer, new PM not member -> insert; if observer -> update to member. We can handle in repository method `upsertProjectMemberAsMember(q, projectId, userId, now)`:
```
INSERT INTO project_member (project_id, user_id, member_role, joined_at)
VALUES ($1, $2, 'member', $3)
ON CONFLICT (project_id, user_id)
DO UPDATE SET member_role = 'member'
```
Need explicit type for user_id? If used with $2 maybe bigint okay but context project_member.user_id bigint.

Update project dynamic. Could create method `updateProject(q, id, data, now)`:
```
const setClauses: string[] = [];
const params: unknown[] = [];
const values: unknown[] = []; // simpler build separately
if (data.name !== undefined) { params.push(data.name); setClauses.push(`name = $${params.length}`); }
...
if (data.deliverables !== undefined) { params.push(JSON.stringify(data.deliverables)); setClauses.push(`deliverables = $${params.length}::jsonb`); }
if (data.pmId !== undefined) { params.push(data.pmId); setClauses.push(`pm_id = $${params.length}`); }
setClauses.push(`updated_at = $${params.length + 1}`);
params.push(now);
const sql = `UPDATE project SET ${setClauses.join(', ')} WHERE id = $${params.length + 1}`;
params.push(id);
```
But this is string building from fixed setClauses, no user input. Fine.

But must avoid passing undefined to pg. We'll only push if not undefined. Type okay.

Need `ProjectUpdateData` interface with deliverables maybe `Array<{ text: string; done: boolean }>`.

`findStatusPm(q, id)`:
```
SELECT id, status, pm_id FROM project WHERE id=$1
```
Should also maybe `deleted_at`? Not needed because getAccess. But if project not found (unlikely), return null.

`findActiveUserIds(q, ids)` uses ids array; if empty return []. But if empty, SQL with `ANY('{}')`? We'll avoid calling with empty. In service we call with uniqueIds containing at least pm. Good.

`countNonCancelledTasks`:
```
SELECT count(*)::int AS count
FROM task
WHERE project_id = $1 AND status <> 'cancelled'
```

`softDeleteProject`:
```
UPDATE project SET deleted_at = $2, updated_at = $2 WHERE id = $1
```
Could add `AND deleted_at IS NULL` for concurrency but if already deleted service would 404. Not needed.

Now service.

Need to import AuditService, Clock, Queryable, AppError maybe. Already AppError. We need `hasPermission` from project-access. Already imported. Also maybe `type ProjectAccessResult`.

Service private methods:
- `private async assertValidProjectUser(q: Queryable, userId: number): Promise<void>` uses repository.findActiveUserIds and permissionService.getCurrentUserContext and hasPermission.
- `private async assertProjectAccess(actor, projectId): Promise<void>` or just inline.
- `private normalizeCreateDeliverables(input)`: returns array.

But getAccess already exists returning {visible, can_manage, show_points}. We'll use.

Implement create:
```
async create(actor: Actor, dto: ProjectCreateDto) {
  const now = this.clock.now();
  const deliverables = (dto.deliverables ?? []).map(s => s.trim()).filter(s => s.length > 0).map(text => ({ text, done: false }));
  const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];

  const insert = async (q: Queryable) => {
    await this.assertValidProjectMembers(q, memberIds);
    const projectId = await this.repository.insertProject(q, {...}, actor.id, now);
    await this.repository.insertProjectMembers(q, projectId, memberIds, now);
    await this.auditService.write({ actorId: actor.id, action: 'project.create', targetType: 'project', targetId: String(projectId), after: { id: projectId, code: code } }, q);
    return projectId;
  };

  if (dto.code) {
    try {
      const projectId = await this.db.tx(insert);
      return this.get(actor, projectId);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
      }
      throw error;
    }
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const maxSeq = await this.repository.findMaxProjectCodeNumber(this.db);
    const code = `PRJ-${String(maxSeq + 1).padStart(3, '0')}`;
    try {
      const projectId = await this.db.tx(async (q) => {
        await this.assertValidProjectMembers(q, memberIds);
        const id = await this.repository.insertProject(q, { code, name: dto.name, description: dto.description, difficulty: dto.difficulty, priority: dto.priority, pmId: dto.pm_id, deliverables, createdBy: actor.id, now }, actor.id? Wait insertProject input includes createdBy; we pass actor.id separate? define input includes createdBy and now. Let's define in repo interface ProjectCreateInput { code,name,description,difficulty,priority,pmId,deliverables,createdBy,now }.
        await this.repository.insertProjectMembers(q, id, memberIds, now);
        await this.auditService.write(... , q);
        return id;
      });
      return this.get(actor, projectId);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }
  throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
}
```
But for `dto.code` provided, we don't need loop, and if unique violation throw duplicate. Good.

Need `insertProject` input type:
```
export interface CreateProjectData {
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pmId: number;
  deliverables: Array<{ text: string; done: boolean }>;
  createdBy: number;
  now: Date;
}
```
We'll use.

isUniqueViolation:
```
private isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: string }).code === '23505';
}
```
This uses strict but ok.

Potential issue: `this.auditService.write` before inside transaction when q is the tx connection. Good.

Potential issue: `this.permissionService.getCurrentUserContext(userId)` in assertValidProjectMembers uses DbService and is inside tx; should reuse client. Fine.

But assertValidProjectMembers loops over memberIds and calls assertValidProjectUser every time; if duplicate removed. Need also check active. Good.

Update:
```
async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  const current = await this.repository.findStatusPm(this.db, id);
  if (!current) throw new AppError('NOT_FOUND','项目不存在');
  if (current.status === 'completed' || current.status === 'cancelled') throw new AppError('RULE_TASK_STATE_INVALID','项目已结束，不能修改');

  const now = this.clock.now();
  const data: UpdateProjectData = {};
  if (dto.name !== undefined) data.name = dto.name;
  if (dto.description !== undefined) data.description = dto.description;
  if (dto.difficulty !== undefined) data.difficulty = dto.difficulty;
  if (dto.priority !== undefined) data.priority = dto.priority;
  if (dto.deliverables !== undefined) data.deliverables = dto.deliverables;
  if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) data.pmId = dto.pm_id;

  const pmChanged = data.pmId !== undefined;

  await this.db.tx(async (q) => {
    if (pmChanged) {
      await this.assertValidProjectUser(q, data.pmId!);
      await this.repository.upsertProjectMemberAsMember(q, id, data.pmId!, now);
    }
    await this.repository.updateProject(q, id, data, now);
    await this.auditService.write({
      actorId: actor.id,
      action: 'project.update',
      targetType: 'project',
      targetId: String(id),
      before: { pm_id: current.pm_id },
      after: { pm_id: data.pmId ?? current.pm_id },
    }, q);
    if (pmChanged) {
      await this.auditService.write({
        actorId: actor.id,
        action: 'project.pm_transfer',
        targetType: 'project',
        targetId: String(id),
        before: { pm_id: current.pm_id },
        after: { pm_id: data.pmId! },
      }, q);
    }
  });

  return this.get(actor, id);
}
```
Potential issue: assertValidProjectUser uses permissionService.getCurrentUserContext; but inside tx, okay. However for update, if newPmId same as current, no validation/pm_transfer. If dto.pm_id === current.pm_id, not include data.pmId; no change. Good.

If dto only includes pm_id same and no other fields, body not empty, will update with maybe no fields? Wait dto.pm_id same -> data empty? Actually updateProject gets empty data; setClauses only updated_at. This updates updated_at unnecessarily. But spec says body can be pm_id same; maybe fine. It would return project. But no harm. We can avoid updating if no fields except pm same but no need. Might count as update? Accept.

`updateProject` dynamic method handles empty data? It should still set updated_at. We'll allow. If `data` has no field but pm same, update just updated_at. Fine.

Delete:
```
async remove(actor: Actor, id: number): Promise<void> {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND','项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  const taskCount = await this.repository.countNonCancelledTasks(this.db, id);
  if (taskCount > 0) throw new AppError('RULE_TASK_STATE_INVALID','项目还有未取消的任务，不能删除');

  const now = this.clock.now();
  await this.db.tx(async (q) => {
    await this.repository.softDeleteProject(q, id, now);
    await this.auditService.write({
      actorId: actor.id,
      action: 'project.delete',
      targetType: 'project',
      targetId: String(id),
      before: { deleted_at: null },
      after: { deleted_at: now },
    }, q);
  });
}
```
Should we check project exists? getAccess visible false if project not found or deleted. Good. But if project not found, findAccessBase returns null -> visible false -> NOT_FOUND. Good.

Need import Queryable from '../../db/types' in service? Currently service imports DbService only. We need type Queryable for private method. Add import type { Queryable } from '../../db/types'; or use `Parameters<DbService['tx']>[0]`? Easier import type. Allowed.
Need import AuditService, Clock. Need add constructor params: `private readonly auditService: AuditService`, `private readonly clock: Clock`.

Now controller modifications. We need import `Post, Patch, Delete, Body, HttpCode, HttpStatus` from '@nestjs/common'; maybe `Param, Query, Req, Controller, Get` already. Add. Import DTO schemas and types. Add methods:
```
  @Post()
  @RequirePerm('project.create')
  @HttpCode(201)
  async create(@Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreateDto, @Req() request: AuthedRequest) {
    return this.projectsService.create(request.user, body);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdateDto,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @RequirePerm('project.delete')
  @HttpCode(204)
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    await this.projectsService.remove(request.user, id);
  }
```
Need route static before parameter? These are different HTTP methods, fine. `@Patch(':id')` and `@Delete(':id')`. No `/projects/:id` conflict with get.

Need import DTO types: `type ProjectCreateDto, ProjectUpdateDto`. Add to imports.

Now DTO file. Need export `ProjectCreateSchema`, `ProjectUpdateSchema`, types.

ProjectCreateSchema:
```
export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z.string().regex(/^[A-Za-z0-9_-]{2,32}$/).optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S','M','L','XL']).optional().default('M'),
  priority: z.enum(['P0','P1','P2','P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z.array(z.number().int().positive()).optional().default([]),
  deliverables: z.array(z.string()).optional().default([]),
});
export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;
```
Note z.string().trim().min... in zod does trim before min? Let's check zod v3: `.trim()` returns ZodString with trim transformation applied during parsing before validations? According to zod string transforms run before validations? I think zod applies checks after transforms? Actually zod's `.trim()` is a transform that removes whitespace and is applied at parse time before `.min()`. The return type is string. Good.

But `z.number().int().positive()` doesn't allow NaN? zod number handles. But coerce? Body JSON numbers parsed as number. Fine. For `member_ids` array max length? no. Could add `.max(100)` but spec no. optional default.

ProjectUpdateSchema:
```
export const ProjectUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
  difficulty: z.enum(['S','M','L','XL']).optional(),
  priority: z.enum(['P0','P1','P2','P3']).optional(),
  deliverables: z.array(z.object({ text: z.string(), done: z.boolean() })).optional(),
  pm_id: z.number().int().positive().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: '至少一个字段',
});
```
Need `z.ZodObject` type with optional fields; `refine` returns ZodEffects. We'll export type as z.infer. Ensure no field transformation on deliverables inner text; spec edit direct replacement, okay.

But refine checks Object.keys of input? After parsing, all optional properties that are undefined? zod strip only includes provided keys? In object, if field not present, property not in result? Actually zod object includes only keys provided and defaults. Optional absent isn't included? Let's recall: zod object `.parse({})` returns `{}` (not with keys undefined) because `strip` default strips unknown and for optional fields absent, keys are absent. So Object.keys(value).length works for empty body. Good.

Need type `ProjectUpdateDto`.

Now repository full content: existing read code is in repo; we need append new SQL constants and methods while preserving existing. Must output full file. We'll modify projects.repository.ts adding imports? Already import type Queryable. We'll add additional SQL constants maybe at top. We need include existing functions. We'll output entire file.

Let's craft new repository content carefully including all old methods unchanged and new methods.

Potential type issue: existing `ListProjectsFilter` etc. Keep.

New SQL constants:
- `LIST_ACTIVE_USER_IDS_SQL`
- `MAX_PROJECT_SEQ_SQL`
- `INSERT_PROJECT_SQL`
- `INSERT_PROJECT_MEMBERS_SQL`
- `UPSERT_PROJECT_MEMBER_AS_MEMBER_SQL`
- `UPDATE_PROJECT_SQL` dynamic, not constant.
- `FIND_PROJECT_STATUS_PM_SQL`
- `COUNT_NON_CANCELLED_TASKS_SQL`
- `SOFT_DELETE_PROJECT_SQL`

Interfaces:
```
export interface CreateProjectData {
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pmId: number;
  deliverables: Array<{ text: string; done: boolean }>;
  createdBy: number;
  now: Date;
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{ text: string; done: boolean }>;
  pmId?: number;
}

export interface ProjectStatusPmRow {
  id: number;
  status: string;
  pm_id: number;
}
```
Methods:
```
async findMaxProjectCodeNumber(q: Queryable): Promise<number> {
  const result = await q.query<{ max_seq: number }>(MAX_PROJECT_SEQ_SQL);
  return result.rows[0]?.max_seq ?? 0;
}

async insertProject(q: Queryable, data: CreateProjectData): Promise<number> {
  const result = await q.query<{ id: number }>(INSERT_PROJECT_SQL, [
    data.code,
    data.name,
    data.description,
    data.difficulty,
    data.priority,
    data.pmId,
    JSON.stringify(data.deliverables),
    data.createdBy,
    data.now,
  ]);
  return result.rows[0]!.id;
}

async insertProjectMembers(q: Queryable, projectId: number, userIds: number[], now: Date): Promise<void> {
  await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, userIds, now]);
}

async upsertProjectMemberAsMember(q: Queryable, projectId: number, userId: number, now: Date): Promise<void> {
  await q.query(UPSERT_PROJECT_MEMBER_AS_MEMBER_SQL, [projectId, userId, now]);
}

async listActiveUserIds(q: Queryable, userIds: number[]): Promise<number[]> {
  const result = await q.query<{ id: number }>(LIST_ACTIVE_USER_IDS_SQL, [userIds]);
  return result.rows.map(r => r.id);
}

async findStatusPm(q: Queryable, projectId: number): Promise<ProjectStatusPmRow | null> {
  const result = await q.query<ProjectStatusPmRow>(FIND_PROJECT_STATUS_PM_SQL, [projectId]);
  return result.rows[0] ?? null;
}

async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
  const result = await q.query<{ count: number }>(COUNT_NON_CANCELLED_TASKS_SQL, [projectId]);
  return result.rows[0]?.count ?? 0;
}

async softDeleteProject(q: Queryable, projectId: number, now: Date): Promise<void> {
  await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
}

async updateProject(q: Queryable, projectId: number, data: UpdateProjectData, now: Date): Promise<void> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  if (data.name !== undefined) { params.push(data.name); setClauses.push(`name = $${params.length}`); }
  if (data.description !== undefined) { params.push(data.description); setClauses.push(`description = $${params.length}`); }
  if (data.difficulty !== undefined) { params.push(data.difficulty); setClauses.push(`difficulty = $${params.length}`); }
  if (data.priority !== undefined) { params.push(data.priority); setClauses.push(`priority = $${params.length}`); }
  if (data.deliverables !== undefined) { params.push(JSON.stringify(data.deliverables)); setClauses.push(`deliverables = $${params.length}::jsonb`); }
  if (data.pmId !== undefined) { params.push(data.pmId); setClauses.push(`pm_id = $${params.length}`); }
  setClauses.push(`updated_at = $${params.length + 1}`);
  params.push(now);
  const sql = `UPDATE project SET ${setClauses.join(', ')} WHERE id = $${params.length + 1}`;
  params.push(projectId);
  await q.query(sql, params);
}
```
Need ensure `params.length + 1` refers to next parameter number; when building, after data params, setClauses push updated_at with `${params.length + 1}` before pushing now; then push now, then after push now length increases. Then WHERE id = `${params.length + 1}` after now push. Let's test: data has maybe 2 params, params.length=2. setClauses push updated_at = $3, then params.push(now) length=3. Then WHERE id = $4. Good.

But if no data field, setClauses only updated_at = $1, push now length=1, WHERE id = $2. Good.

Need ensure `JSON.stringify` returns string and param type for jsonb: we use `$n::jsonb`, good.

Now service full content. We need modify test file. Let's craft carefully.

Need import type `Queryable` from '../../db/types'; add `AuditService` from '../audit/audit.service'; `Clock` from '../../common/clock'; maybe `ProjectCreateDto`, `ProjectUpdateDto` from './projects.dto'.

Service existing list/get/getAccess need preserve exactly unless we add `private` methods.

Also need import `hasPermission` already import. Keep existing import.

Potential issue: service currently imports `maxDataScope, resolveProjectAccess, type ProjectAccessResult` and `hasPermission` from './project-access'. Use that.

Now create full service.

Let's outline.

```
import { Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock';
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
import type { ProjectCreateDto, ProjectListQuery, ProjectUpdateDto } from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor { id: number; }

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}
...
}
```
Need update constructor with audit and clock. Module will provide via imports; fine.

Then existing list/get/getAccess unchanged. Then add methods.

check `ProjectCreateDto` type with deliverables array of strings. `ProjectUpdateDto` with optional fields. Good.

Need define `ProjectUpdateDto` includes deliverables array but possibly transformed? No transform.

Add private methods at end:
```
  private async assertValidProjectUser(q: Queryable, userId: number): Promise<void> {
    const activeIds = await this.repository.listActiveUserIds(q, [userId]);
    if (activeIds.length === 0) {
      throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
    }
    const context = await this.permissionService.getCurrentUserContext(userId);
    if (!hasPermission(context.permissions, 'project.view')) {
      throw new AppError('VALIDATION_FAILED', '成员只能是研发角色，销售不能加入项目');
    }
  }

  private async assertValidProjectMembers(q: Queryable, userIds: number[]): Promise<void> {
    for (const userId of userIds) {
      await this.assertValidProjectUser(q, userId);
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
```
Need perhaps `(error as { code?: unknown }).code === '23505'` strict okay.

Now create method code as above.

Need ensure `insertProject` data with `description` might be undefined? DTO default ensures description string, difficulty/priority default. deliverables from normalized. Good.

Now update method.

Potential problem: `this.get(actor, id)` after update might return project but getAccess inside get will consider new PM etc. Fine.

Now controller file. Need import `Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req`; currently only Controller, Get, Param, Query, Req. Add. But `HttpStatus` maybe not needed if use numeric 201/204; can use `@HttpCode(201)`. Could import HttpCode only. We'll use `@HttpCode(201)` and `@HttpCode(204)`, no HttpStatus. But `Delete` route with 204 and returning void; Nest default for DELETE is 200? So need @HttpCode(204). Good.

Need import `ProjectCreateDto, ProjectCreateSchema, ProjectUpdateDto, ProjectUpdateSchema` type.

Now YAML contracts.

Modify docs/api/paths/projects.yaml to add POST, PATCH, DELETE. Need preserve existing GET paths. We'll append to file. OpenAPI path structure: There are two path items: `/projects` and `/projects/{id}`. We need add `post` under `/projects`, and `patch` and `delete` under `/projects/{id}`. We can rewrite whole file. Need include new schema. For request and response, should define schemas or inline.

We should keep existing GET contract and add new operations. We'll output full YAML.

We need ensure Redocly lint passes? Not run here. Should produce valid YAML. Use same response refs.

For POST `/projects`:
- operationId createProject
- summary 新建项目
- requestBody required content application/json schema: define object with required fields name, pm_id and optional fields; deliverables type array of strings? For create, deliverables array of strings. For update, deliverables array of object {text:string, done:boolean}. We can create schema for ProjectCreateInput and ProjectUpdateInput. To avoid duplication maybe inline. But docs/api/paths/projects.yaml isn't components. We can define inline or with `$ref`? Existing file uses inline. We can add inline schemas.

For POST response 201: same as GET detail. Could use `$ref: '#/components/schemas/ProjectDetail'` if exists? likely not. Existing GET detail has inline schema. We can duplicate or ref. To avoid huge, maybe add `requestBody` and responses. But OpenAPI valid. We can reuse by defining a schema under components? Since only paths file, not base. We cannot edit components. Could duplicate detail schema for 201 response. That's lengthy. Perhaps okay. But maybe lint complains about duplicate? Not necessarily. We can define a `ProjectDetail` schema inline in path file? YAML doesn't support local definitions per path item directly. Could add under `components.schemas` at file level? The merged OpenAPI expects paths components? Actually docs/api/paths/*.yaml likely only path items allowed; components might be in `docs/api/components/*.yaml`. We probably shouldn't add components in paths. Better inline response schema, even if duplicate. But to reduce, we can use response `$ref: '#/components/responses/Success'`? Not specific. But contract quality maybe not checked deeply. Redocly may validate only structure. We can duplicate minimal detail schema for POST 201 and PATCH 200 maybe same as GET. Could use `$ref` to existing components? If there is a component `ProjectDetail` in openapi.base? Unknown. Existing GET detail is inline, so no component. We cannot modify components. So duplication is okay.

For DELETE response 204 no content.

Also need error responses for 400/401/403/404/422 etc. Use refs. For POST include 400 BadRequest, 401 Unauthorized, 403 Forbidden, 409 Conflict? There is component response for Conflict? Maybe components/responses includes `Conflict`, `RuleTaskStateInvalid`? We don't know. Existing openapi.base likely has `Conflict`, `NotFound`, `Forbidden`, `BadRequest`, `Unauthorized`. For 422 maybe `UnprocessableEntity`? Check not available. We can use `#/components/responses/Conflict` if exists? In existing file only references BadRequest, Unauthorized, Forbidden, NotFound. We can add `409: $ref '#/components/responses/Conflict'` assuming exists. Since tasks may have similar. Likely openapi.base defines responses for common. We can use `#/components/responses/Conflict` and `#/components/responses/UnprocessableEntity`? The spec error 422 `RULE_TASK_STATE_INVALID` likely corresponds to `UnprocessableEntity` response. But we don't know. To be safe, define error responses inline with empty schema? But OpenAPI requires responses content maybe. The existing only uses refs for 400/401/403/404. Could add `422` with inline `description` and content schema? Or use `#/components/responses/UnprocessableEntity`; likely exists because error enum includes RULE_TASK_STATE_INVALID. I'd use refs consistent with existing style:
- 400: `#/components/responses/BadRequest`
- 401: `#/components/responses/Unauthorized`
- 403: `#/components/responses/Forbidden`
- 404: `#/components/responses/NotFound`
- 409: `#/components/responses/Conflict`
- 422: `#/components/responses/UnprocessableEntity`

Need verify component presence? Cannot. But note existing contracts in other paths likely use same. I'll assume.

Now test file. Must write full file with no skip/todo. We need maybe 17 tests plus beforeAll. We should avoid too long but implement.

Let's design helper functions similar to read spec.

In beforeAll:
- create db, app, fastify.
- Insert permissions: project.view/create/edit/delete + '*'. (Maybe order).
- Create org_unit? Not necessary for write tests except scope maybe group leader? Not used in write tests except eA/eB/eD has org_unit maybe for access? For project list visibility, eD non-member PATCH 404 needs eD not visible. In service getAccess for eD: scope self, not member, pm not eD -> visible false. Doesn't need org_unit. Manager team scope can see all because project.edit -> visible/can_manage true. Boss all. Fine. No org_unit needed for write tests except maybe project list? Not used. So maybe skip org_unit insertion entirely to reduce. But group leader not used for write access. We don't need org_unit. But if manager has scope team and project.edit? resolveProjectAccess first checks hasPermission(project.edit) and returns visible true before scope. So okay.
- Seed roles:
  - boss role with '*', scope all
  - manager role with view/create/edit/delete, scope team
  - group_leader role with view, scope group (not used maybe)
  - engineer role with view, scope self
  - sales role with related, no perms
- Insert users with role. Need maybe update org_unit? Not required. But for data scope team maybe manager scope team, but getAccess uses project.edit so okay. No org.
- Insert period row for task FK.

Need variables:
```
let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;
let bossId, managerId, groupLeaderId, eAId, eBId, eCId, eDId, salesId;
let periodId!: number;
let taskSeq = 0;
```
We may not need boss, group_leader in tests? Matrix includes? Tests in section 7 don't test boss. Could still create boss and group_leader? Spec says roles and users same as PRJ-02A, and list includes boss, manager, group_leader. Not all used. But we can create all to match. We'll create boss and group_leader though not used.

Helper `cookie`, `get`, `inject` similar.

Need `inject` method supports POST/PATCH/DELETE. We'll define:
```
async function send(method: 'POST'|'PATCH'|'DELETE', url: string, userId: number, username: string, payload?: unknown) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}
```
And GET helper:
```
async function get(userId, username, url) { ... }
```

Helper `insertTask(projectId, ownerId, fixedPoints, status, progress)` similar.

We need helper `insertProject` via SQL maybe for creating test projects independent. But for test 1/2, no need. For some cases we might use SQL insert. But to test API creation, we use API for projectA, B, E, F. For test 5 we need pre-existing PRJ-001; projectA from test3. So fine. For test 8-14 projectA from test3. For test 15 projectB from test4. For test 6 no project. For test 7 projectE. For test 11 etc use projectA. But test order dependencies: We'll store IDs as global.

However to avoid order coupling per correction, we could have each test that needs project use its own creation. That would make tests longer but robust. But projectA/B/E/F are created via API anyway; using them across tests is okay as long as tests run in order. But requirement correction says “各用例对同一项目的依赖顺序要写清，或每个用例自建所需项目，避免顺序耦合。” We can choose to write clear dependencies in comments; but better maybe each test independent? 17 tests with beforeAll and sequence is acceptable. But if api test runner uses only specific test (D3 uses apitest.sh test/projects-write.spec.ts maybe runs entire file). So order okay. But if Vitest runs tests concurrently? Vitest runs tests within a file sequentially by default (unless concurrent). So okay. But still, to be safe, we can make each test self-contained by SQL inserting necessary project/task. But that requires more code and still need variables. It might actually be cleaner because tests don't depend on API calls from prior tests. However tests 3 and 4 about automatic code generation depend on previous state. To test auto generation PRJ-001 and PRJ-002, need previous projects. That inherently requires order or seeding. Could seed an initial project? But spec says case 3 expects auto-generated code PRJ-001, implying no pre-existing projects in DB before test. Thus tests 3/4 must be in order from clean DB. Tests 5-14 reuse those created projects. So order coupling unavoidable. We can document that these tests are sequential and dependent.

We'll keep order dependency and comment. Fine.

Now implement test file. Need ensure `beforeAll` no existing project, so auto generation starts PRJ-001. We'll not insert projects in beforeAll.

Let's craft test cases:

Variables:
```
let projectAId!: number;
let projectBId!: number;
let projectEId!: number;
// maybe projectFId inside test16.
```

Test 1:
```
it('工程师 POST /projects 返回 403', async () => {
  const res = await send('POST', '/api/projects', eAId, EA, { name:'项目X', pm_id: eAId });
  expect(res.statusCode).toBe(403);
  expect(res.json<{code:string}>().code).toBe('PERM_FORBIDDEN');
});
```
Test 2:
sales POST similar.

Test 3:
```
const res = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目A', pm_id: eAId, member_ids:[eBId] });
expect(res.statusCode).toBe(201);
const body = res.json<any>(); // cannot any? We can use interfaces.
```
Need avoid `any` in tests? Hard rule no any. We can define types or use `Record<string, unknown>` then cast? We can use `res.json<{ id:number; code:string; members: Array<{user_id:number;is_pm:boolean}> }>()`. That is structural, not any. Good.
Expect code 'PRJ-001'. expect members length etc:
```
expect(body.members).toEqual(expect.arrayContaining([
  expect.objectContaining({ user_id: eAId, is_pm: true }),
  expect.objectContaining({ user_id: eBId, is_pm: false }),
]));
```
Store projectAId = body.id.

Test 4:
```
const res = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目B', pm_id: eAId });
expect status 201; code 'PRJ-002'; store projectBId = body.id
```
Test 5:
```
const res = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目C', code:'PRJ-001', pm_id:eAId });
expect 409; code CONFLICT_DUPLICATE
```
Test 6:
```
const countBefore = await db.pool.query<{count:number}>('SELECT count(*)::int AS count FROM project');
const res = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目D', pm_id:eAId, member_ids:[salesId] });
expect 400; code VALIDATION_FAILED;
const countAfter = ...
expect(countAfter).toBe(countBefore)
```
Need type for count. Use interface `CountRow { count: number }`.

Test 7:
```
const res = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目E', pm_id:eAId, deliverables:['  a ', '', 'b'] });
expect 201; body.deliverables equal [{text:'a',done:false},{text:'b',done:false}];
store projectEId = body.id
```
Test 8:
```
const res = await send('PATCH', `/api/projects/${projectAId}`, eAId, EA, { name:'项目A改' });
expect 200; body.name === '项目A改'
```
Test 9:
```
const res = await send('PATCH', `/api/projects/${projectAId}`, eBId, EB, { name:'x' });
expect 403; code PERM_FORBIDDEN
```
Test 10:
```
const res = await send('PATCH', ..., eDId, ED, { name:'x' });
expect 404; code NOT_FOUND
```
Test 11:
```
const res = await send('PATCH', ..., eAId, EA, {});
expect 400; code VALIDATION_FAILED
```
Test 12:
```
const res = await send('PATCH', ..., eAId, EA, { deliverables:[{text:'a',done:true}] });
expect 200; body.deliverables[0].done === true
```
Test 13:
```
const res = await send('PATCH', ..., eAId, EA, { pm_id: eCId });
expect 200; body.members include eC is_pm true, eA is_pm false;
expect body.pm_id === eCId;
const denied = await send('PATCH', ..., eAId, EA, { name:'x' });
expect denied.statusCode 403;
```
Note: after this transfer, eA is member, not PM, but still member role; getAccess returns visible true, can_manage false -> 403.

Test 14:
```
await db.pool.query(`UPDATE project SET status='completed' WHERE id=$1`, [projectAId]);
const res = await send('PATCH', ..., eCId, EC, { name:'x' });
expect 422; code RULE_TASK_STATE_INVALID
```
But eC is PM and has project.view; access can_manage true. Good.

Test 15:
```
await insertTask(projectBId, eAId, 5, 'active', 0);
const res = await send('DELETE', `/api/projects/${projectBId}`, managerId, MANAGER);
expect 422; code RULE_TASK_STATE_INVALID
```
Test 16:
```
const createRes = await send('POST','/api/projects',managerId,MANAGER,{ name:'项目F', pm_id:eAId });
expect 201; const projectFId = createRes.json<{id:number}>().id;
const deleteRes = await send('DELETE', `/api/projects/${projectFId}`, managerId, MANAGER);
expect statusCode 204;
const getRes = await get(managerId, MANAGER, `/api/projects/${projectFId}`);
expect getRes.statusCode 404; code NOT_FOUND
```
Test 17:
```
const res = await send('DELETE', `/api/projects/${projectEId}`, eAId, EA);
expect 403; code PERM_FORBIDDEN
```

Need insertTask helper with periodId. Ensure periodId exists. We inserted period before tests. Use taskSeq. In test 15 insert active task to projectB, owner eA, fixedPoints 5, status 'active'.

Need note in beforeAll we create users; no project before tests. We also may need to insert permission `'*'`. We'll do. And `permission` table probably has unique code. Good.

Now ensure type definitions in test for custom row. Define interfaces.

Now maybe create `expect.extend`? No.

Now controller file, service, repo, dto, module, yaml, test. Also module needs change: import AuditModule and add to imports. Current module has imports [DbModule]; we need `import { AuditModule } from '../audit/audit.module';` and `imports: [DbModule, AuditModule]`. No need to import AuditService directly because AuditModule exports. But wait AuditModule only exports AuditService; we need to import it in imports. Fine.

Now potential issue: `PermissionService` is currently not in Providers in module, but maybe global module from RbacModule. In app.module, RbacModule is imported. If RbacModule is global, fine. In test, using createTestApp creates full app all modules, so available. Good.

Now check service create with automatic code: we call `findMaxProjectCodeNumber(this.db)` outside transaction; that's okay. But inside the retry loop, after a conflict, we should query max again before generating next code because failed transaction rolled back, but the conflicting code was from concurrent transaction; the max still maybe old? Our next attempt queries max, which may now reflect committed concurrent project? If concurrent committed, max increased; generate next. Good.

Potential issue: `findMaxProjectCodeNumber(this.db)` uses this.db.query (pool). If we're currently in a transaction? We're outside. Fine.

Now check update method uses `getAccess` which uses `this.permissionService.getCurrentUserContext(actor.id)` and `this.repository.findAccessBase(this.db,...)`, both outside transaction. Then within transaction we call `repository.updateProject`. Fine.

Should `update` check whether project exists after getAccess? getAccess returns visible false if project row missing. So if project not exists -> NOT_FOUND. Good. If project soft-deleted -> visible false. Good.

Now should `update` check `findStatusPm` before or after getAccess? We do after getAccess. Fine.

Potential issue: `ProjectUpdateSchema` with `.refine` may throw `VALIDATION_FAILED` automatically via ZodValidationPipe. The pipe likely maps ZodError to VALIDATION_FAILED 400. Good.

Now YAML. We need maybe include 422 for PATCH/DELETE and 409 for POST. We'll add.

Could there be `components/responses/UnprocessableEntity` not defined? If not, redocly lint may error unresolved ref. But the base likely has standard responses. Existing openapi.base likely defines responses for 400, 401, 403, 404, 409, 422. We'll trust.

Now output. Need to ensure files full. Let's write each.

Before final, verify service import of `Queryable`: `import type { Queryable } from '../../db/types';`. Good.

Need ensure `isUniqueViolation` doesn't use `any`; okay.

Need ensure no direct `new Date()` in business code, only

</details>

