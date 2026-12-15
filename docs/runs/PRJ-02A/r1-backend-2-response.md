# PRJ-02A 第 1 轮 backend 原始回复（2026-12-15 15:43:27 北京时间）

<details><summary>思考过程</summary>

我们需要修改项目以解决上一轮审核意见。主要问题：

1 P0：docs/api/openapi.yaml 缺失 projects 路由。但注意任务说明：docs/api/openapi.yaml 是自动生成，绝对不要输出。审核意见说运行 `node scripts/openapi-merge.mjs` 重新生成，允许流水线更新。我们不应输出该生成文件，但可能需要在脚本运行后生成？然而任务范围可写列表不包括 docs/api/openapi.yaml，并且硬性规则说绝对不要输出该文件。审核意见说需要运行生成，但作为模型我们不能执行命令。我们只需确保 docs/api/paths/projects.yaml 正确（已在写作范围内），生成物由流水线处理。在 concerns 中说明需要运行 merge 脚本。但当前审核意见说检查失败，希望解决。我们无法直接生成 openapi.yaml（禁止输出）。输出格式只允许范围内的文件，docs/api/openapi.yaml 不在允许写入范围，输出会被丢弃并计违规。所以只能在元信息中提到需要流水线生成。

2 P1：列表返回未按 ADR-0006 分页。规格 4.1 响应示例只给了 items，也没有 page/pageSize/total。但审核意见要求补齐分页。同时规格 4.1 没有 page/pageSize/sort 查询参数。但要求里提到分页约定是 ADR-0006，且契约未声明分页字段，应补齐。我们按审核意见修改：DTO 增加 page/pageSize/sort（sort 白名单？规格没提，但审核意见说 sort 白名单。项目列表排序固定 created_at DESC，规格说排序 created_at DESC，可能不需要 sort。审核意见说增加 page/pageSize/sort 参数。但规格 4.1 查询参数表只有 status,keyword。分页是接口约定默认要求。我们需在契约和代码中增加 page 和 pageSize，sort？审核意见说“增加 page（默认 1）、pageSize（默认 20 最大 100）、sort（白名单）参数；repository.list 增加 LIMIT/OFFSET 与 COUNT 查询；service.list 返回完整分页对象。”所以必须做。sort 白名单我们可以允许 created_at 和 -created_at？但项目列表排序规格固定 created_at DESC，可不提供 sort？审核意见明确要求 sort，所以添加 sort 查询参数，白名单默认 created_at 和 -created_at（也许还可以 id?）。为了满足 ADR-0006 的 sort 白名单。我们定义 ProjectListQuerySchema 包含 page/pageSize/sort。sort 枚举 ['created_at','-created_at']？审核意见没具体值。为了兼容规格固定 created_at DESC，默认 '-created_at'。如果有 sort 参数，repository 需要动态排序，但可按白名单映射。规格未提及 sort，为了最小实现，我们可以在契约中加入 sort 可选项，枚举 created_at/-created_at，并在 repository 做白名单映射。但注意规格 4.1 排序：`created_at DESC` 固定。也许不需要 sort 参数，但审核明确要求 sort。我们遵守审核。

3 P1：escapeLike 转义但未使用 ESCAPE。修改 repository 中 LIKE 表达式加 ESCAPE '\'。注意 SQL 中反斜杠字面量：在 PostgreSQL 中 ESCAPE '\' 可能需要写 `ESCAPE E'\\'` 或 `ESCAPE '\\'`？标准 SQL：`LIKE $n ESCAPE '\'` 中反斜杠字符串字面量需要双写？在 PostgreSQL 单引号内，反斜杠是普通字符（除非开启了 standard_conforming_strings，默认 on）。写 `ESCAPE '\'` 表示反斜杠，OK。但为了安全，我们可以写 `ESCAPE '\\'`? 如果是 standard_conforming_strings=on，`'\\'` 是两个反斜杠字符，就不对了。应该是 `ESCAPE '\'`。在 JS 模板字符串中，SQL 文本包含 `ESCAPE '\\'` 最终传给 PG 的是 SQL `ESCAPE '\'`（因为 JS 转义 `\\` 变成单个反斜杠）。实际上在模板字符串里，我们需要输出给 PG 的 SQL 文本包含反斜杠字符，在 JS 源码中需要写 `\\`。所以 `pd.name LIKE $${n} ESCAPE '\\'` 生成 SQL `... ESCAPE '\'`。这是正确的。要注意参数是 `%${escapedKeyword}%`，其中反斜杠也被转义了为 `\\`。PG 收到参数后，`LIKE` 的 ESCAPE 字符是反斜杠，所以参数中的 `\%` 匹配字面 %。OK。

4 测试文件已有，审核说上一轮测试可能已经通过？需根据修改更新测试？由于我们修改了列表返回结构，测试用例中列表返回解析需要更新：之前测试只读 items，现在列表返回多了 page/pageSize/total，但仍然有 items，测试 res.json<{items...}>. 不影响。但列表接口现在需要分页参数默认，测试未传也可。status=active 仍只返回 P1。keyword 测试仍正常。但新增 sort 参数后，如果不传默认 -created_at，对结果没影响。可能也不需要修改测试。检查：测试里面 `GET /api/projects?status=active` 期望只返回 P1，但 manager 全局管理可看到所有未删除项目：P1 active, P2 paused, P4 completed (P4 pm=eA, 但 manager 全局管理也能看到全部未删除)。所以如果 status=active 返回 items 中，只有 P1 active，因为 P4 是 completed 虽然 p4 未软删且在列表里？manager 是全局管理，列表会返回所有未删除项目，包括 P4。但是 status=active 过滤只返回 P1 active。测试期望 ids 等于 [p1]，所以通过。但列表默认分页 pageSize 20，total 可能 3（P1,P2,P4）。OK。

需要仔细修改：

- projects.dto.ts：增加 page/pageSize/sort。定义：
```
export const PROJECT_SORTS = ['created_at','-created_at'] as const;
export const ProjectSortSchema = z.enum(PROJECT_SORTS).default('-created_at');
```
但 query 参数可能是字符串，需要 z.enum([...]).default('-created_at') 会直接默认；如果 query 中未提供 sort，schema 默认为 '-created_at'。但 z.enum().default() 在 query 中，如果值 undefined，会使用默认。OK。

page/pageSize:
`page: z.coerce.number().int().min(1).default(1)`,
`pageSize: z.coerce.number().int().min(1).max(100).default(20)`。

List query 类型包含这三个。

- repository.list 需要增加 limit/offset 和 count。现在 repository.list 返回 ProjectSummaryRow[]，但我们需要返回 total 和 items。可以定义新接口 `ProjectListResult { items: ProjectSummaryRow[]; total: number }`。或者 repository 提供两个方法 list 和 count。审核说“repository.list 增加 LIMIT/OFFSET 与 COUNT 查询”。我们可以让 repository.list 返回 `{ items, total }`，内部先执行 count 查询再执行列表查询。或者提供 `count` 方法。为了最小，扩展 repository.list 返回 `{items,total}`。但现有 service list 使用 `rows`，改成 `result.items`。需要更新类型。

SQL：PROJECT_LIST_SQL 目前是 WITH project_data AS (...) SELECT ... FROM project_data pd。它是一个完整 SELECT，没有 WHERE。我们可以在后面加 WHERE/ORDER/LIMIT/OFFSET。所以可以复用同一基础 SQL 分别执行 count 和 list。COUNT 查询可以 `SELECT COUNT(*) FROM project_data pd WHERE <predicates>`。project_data 是 CTE，可以包装 `WITH project_data AS (...) SELECT COUNT(*)::int AS total FROM project_data pd WHERE ...`。但 base SQL 既有 CTE 又有 SELECT，难以拆分。可改为两个 SQL 常量：`PROJECT_LIST_CTE` 和 `PROJECT_LIST_SELECT`。不过现有 PROJECT_LIST_SQL 已经在代码中，我们可重写 repository 的 list 方法，复用同一个 CTE 文本。但需注意模板字符串中 `PROJECT_LIST_SQL` 已包含 SELECT 列表。我们可以不修改 PROJECT_LIST_SQL，在 count 查询中重新写一个基于 CTE 的 SQL，复制 CTE 部分？容易出错。更清晰：定义 `PROJECT_LIST_CTE_SQL` 作为公共 CTE 字符串，然后 `PROJECT_LIST_SQL` = CTE + SELECT。count 用 CTE + SELECT COUNT。但由于目前未定义 `PROJECT_LIST_CTE_SQL`，需要新增。但注意 `PROJECT_LIST_SQL` 中使用了 $1,$2,$3 参数，count 也需要相同参数（前三个）。过滤条件中后有 $4,$5 及动态参数。我们可以对 count 和 list 都用参数数组，count 的过滤条件中 status/keyword 与 list 相同。所以可以构造动态 predicates 和 params，然后分别执行：

```
const cte = PROJECT_LIST_CTE_SQL; // 公共 CTE
const where = ...;
const countSql = `WITH project_data AS (${cte}) SELECT COUNT(*)::int AS total FROM project_data pd WHERE ${where}`;
const listSql = `${PROJECT_LIST_SQL} WHERE ${where} ORDER BY ${order} LIMIT $n OFFSET $m`;
```

但是 PROJECT_LIST_SQL 目前包含完整 CTE 和 SELECT。我们可以重构：把 CTE 部分提取为 `PROJECT_LIST_CTE_SQL`（不含外层 SELECT），然后 PROJECT_LIST_SQL 使用 cte 加上外层 select。PROJECT_LIST_SQL 可能不再需要参数顺序改变？注意 CTE 中的占位符不变。这样 count 也可以使用 CTE。需要仔细修改。

由于当前 PROJECT_LIST_SQL 是单个字符串，我们可以保留它并同时实现 count 查询时用 `SELECT COUNT(*) FROM (${PROJECT_LIST_SQL} WHERE ...) sub`？但 PROJECT_LIST_SQL 本身已经选择了 pd 字段，我们可以把它作为子查询？这会导致 count 查询执行相同的聚合 LATERAL，性能不佳但简单。但注意 PROJECT_LIST_SQL 内部已含 WHERE？目前没有，我们可在外部包一层：`SELECT COUNT(*)::int AS total FROM (${PROJECT_LIST_SQL} WHERE ...) sub`。但 PROJECT_LIST_SQL 中的参数顺序仍然适用。这样可行。list 查询则直接 `${PROJECT_LIST_SQL} WHERE ... ORDER BY ... LIMIT ... OFFSET ...`。这样 count 和 list 使用同一 SQL 文本和参数。但 count 包装子查询会对每一行计算聚合（LATERAL 会执行吗？子查询会物化，可能仍然执行所有聚合，但项目数量可能不大，测试可接受。审核也要求“repository.list 增加 LIMIT/OFFSET 与 COUNT 查询”，这样满足。但是注意子查询中不能直接带 ORDER BY？如果有 ORDER BY 在子查询，PG 允许但 LIMIT/OFFSET 在子查询中可能不需要。我们 count 子查询不必带 ORDER BY，直接在外部 where 后。

但注意 `PROJECT_LIST_SQL` 已经结束了 `FROM project_data pd`，无 WHERE。我们在它后面追加 WHERE。但 count 包装为 `SELECT COUNT(*)::int AS total FROM (${PROJECT_LIST_SQL} WHERE ${predicates}) sub`。这个子查询需要别名，并且外层不能引用 pd 参数。参数顺序不变：params 是 [userId, groupIds, teamIds, isGlobalManager, maxScope, ...filter]。子查询内部使用 $1..$n，OK。list 查询同样参数。只是 count 查询多一层子查询，没有额外参数。没问题。

但更干净的做法：用 CTE 文本重用。我们选择把 PROJECT_LIST_SQL 改为两个常量：
- `PROJECT_LIST_CTE`：`WITH project_data AS (...)` 结束于 `)`（不包含外层 SELECT）。
- `PROJECT_LIST_SELECT`：外层 SELECT 也可直接放。

但为了减少风险，且当前已有实现，我采用包装方式。需要保证 SQL 语法正确。当前 PROJECT_LIST_SQL 结尾是 `FROM project_data pd`。在 `repository.list` 中：
```
const base = PROJECT_LIST_SQL; // 已有
const where = predicates.join(' AND ');
const countSql = `SELECT COUNT(*)::int AS total FROM (${base} WHERE ${where}) count_sub`;
const listSql = `${base} WHERE ${where} ORDER BY ${order} LIMIT $${limitParam} OFFSET $${offsetParam}`;
```
注意 base 内部没有分号。OK。

但 base 里有参数 $1..$5 等。当在 count 子查询中，这些参数仍有效，因为子查询在同一个查询文本中。没问题。

参数列表计算：
- 初始 params = [userId, groupIds, teamIds, isGlobalManager, maxScope]。
- predicates 中使用了 $1,$2,$3,$4,$5。
- 动态 status/keyword 后增加 params 并引用 $n。
- 排序固定？如果 sort 参数提供，用白名单映射。但 sort 参数可能是 'created_at' 或 '-created_at'，我们只支持这两个。默认 '-created_at'。如果用户传入非白名单，Zod 拒绝。在 repository 中我们根据 sort 决定 orderBy。为避免 SQL 拼接排序字段，使用白名单映射：
```
const orderBy = sort === 'created_at' ? 'pd.created_at ASC, pd.id ASC' : 'pd.created_at DESC, pd.id DESC';
```
注意 ID 作为 tie breaker，当前实现有 `pd.id DESC`。这样排序稳定。

- limit/offset 参数：在 params 后 push limit, offset，并使用 $n+1, $n+2。

- count 查询与 list 查询使用相同 params（不含 limit/offset）。因为 count 不包含 limit。

注意：repository.list 中目前每次调用单独查询 group ids 和 team ids。现在 list 和 count 需要分别执行，group/team ids 只查一次。OK。

返回：`return { items: result.rows, total: countRows[0]!.total }`。

需要定义 `ProjectListResult` 接口。

- service.list 更新：
```
const result = await repository.list(...);
return { items: result.items.map(...), page: query.page, pageSize: query.pageSize, total: result.total };
```
注意 query 类型现在有 page/pageSize/sort。传给 repository 的 filter 可包含 sort? 但 sort 已在 input 或 filter 中。审核说 repository.list 增加 LIMIT/OFFSET 与 COUNT，所以让 repository.list 接收 page/pageSize/sort。定义 ProjectListInput 增加 page/pageSize/sort? 或 filter 增加 sort。我们可以在 `ProjectListInput` 中加 `page`,`pageSize`,`sort`。或者用 `ProjectListFilter` 加。清晰：在 `ProjectListInput` 中增加 `page`,`pageSize`,`sort`。或者将分页参数作为独立参数传入 repository.list。

我们定义：
```
export interface ProjectListInput {
  userId: number;
  isGlobalManager: boolean;
  maxScope: string;
  page: number;
  pageSize: number;
  sort: 'created_at' | '-created_at';
}
```
在 service 中构造。filter 仍只 status/keyword。

- 契约 projects.yaml 增加查询参数 page/pageSize/sort（sort 枚举）。响应 schema 增加 page/pageSize/total 必填。按照 ADR-0006。需要修改 docs/api/paths/projects.yaml。

注意：contract path 中 `sort` 枚举值可能为 `created_at` 和 `-created_at`，schema 允许多个值，可选？我们需要定义。
```
- name: sort
  in: query
  required: false
  description: 排序字段，- 前缀降序。
  schema:
    type: string
    enum: ['created_at', '-created_at']
    default: '-created_at'
```
但 OpenAPI enum 中 values 包含 `created_at` 和 `-created_at`。OK。

响应 200 的 properties 增加 page,pageSize,total。required 增加 page,pageSize,total。

- D2 可见性 SQL 过滤完成？目前 repository.list SQL 已经在 WHERE 中实现全局管理者不过滤，否则 pm_id=$me OR is_member OR scope 条件。这是 SQL 完成。OK。

- D3 进度算例已经测试。但注意 repository 中 progress 计算：使用 `ROUND(SUM(...) / NULLIF(SUM(...),0))::int`，PostgreSQL ROUND(numeric) 四舍五入是 round half away from zero，符合. 83.33 -> 83, 71.43 -> 71。OK。

- 注意测试文件中的 helper 插入任务时 status 参数与 fixedPoints 参数顺序：insertTask SQL 参数为 ($1 task_no, $2 title, $3 owner_id, $4 project_id, ..., $5 fixed_points, $6 status, $7 progress, $8 created_by, $9 period_id)。params 数组为 `[taskNo, title, ownerId, projectId, fixedPoints, status, progress, ownerId, periodId]`。但 SQL 中 `$8::bigint` 对应 created_by，使用 ownerId，没问题。`$9::bigint` periodId。OK。

- 潜在问题：manager 数据范围 team，但 SQL 可见性过滤中，当 isGlobalManager=true（有 project.edit），OR $4::boolean 为 true，全局管理员不过滤。BOSS 有 '*'，hasPermission('project.edit') true。OK。

- 注意前一轮 PROJECT_LIST_SQL 的 in_group_scope 使用 `$2::bigint[]` 和 `$3::bigint[]`。当 groupIds 为空数组，ANY(empty array) 没问题；但是绑定参数类型：pg 可能推断 bigint[]，因为显式 ::bigint[]，OK。注意参数传入 JS 数组 number[]，PG 会转为数组。OK。

- 审核第 7 点提到同参数不同位置类型一致性。我们的参数 $1 用于 pm.user_id = $1 (bigint) 和 p.pm_id = ANY($2::bigint[]) 时 $2 是数组，类型 OK。$4::boolean 用 isGlobalManager boolean，$5::text 用 scope 字符串。动态 status 是 text，LIKE 参数也是 text。没有问题。

- 修改 escapeLike：在 SQL 中 LIKE 之后添加 `ESCAPE '\\'`。由于 JS 模板字符串，写 `ESCAPE '\\'` 生成 SQL `ESCAPE '\'`. OK。

具体修改：

1. `projects.dto.ts`：增加 page/pageSize/sort。
2. `projects.repository.ts`：修改 list 返回类型与实现，增加 count、分页、排序；LIKE 加 ESCAPE。
3. `projects.service.ts`：list 返回新增分页字段。
4. `docs/api/paths/projects.yaml`：增加分页参数和响应字段。
5. 测试文件无需修改？也许需增加对分页字段的断言？规格第 7 节没有明确要求分页测试。审核意见要求 list 返回完整分页对象，现有测试只检查 items，不会失败。不需要改测试。
6. app.module.ts 不变。
7. project-access.ts 不变。

还要关注 `apps/api/src/modules/projects/projects.repository.ts` 中 count 查询使用同参数时，因为参数 $n 在子查询中，`${base} WHERE ...` 被子查询包裹，但 base 中 $1..$5 等内容，PG 应该没问题。

但需注意 count 查询子查询别名：`SELECT COUNT(*)::int AS total FROM (${base} WHERE ${where}) count_sub`，而 base 内部有 `WITH project_data AS (...) SELECT ... FROM project_data pd`。子查询语法 OK。

list 查询 `${base} WHERE ${where} ORDER BY ${order} LIMIT $${limitParam} OFFSET $${offsetParam}`。注意 base 中 SELECT 列表没有给 pd 别名，但引用了 pd.status 等，在 WHERE 中可以引用 pd。OK。

我们要在 params 数组中 push limit、offset 后引用序号。注意 base 中的参数是 1..5；动态 status/keyword 可能为 6,7。limit 参数编号是 params.length+1。假设初始 5 个，filter status -> 6，keyword -> 7，那么 limit=8, offset=9。代码中用 `params.push(pageSize); const limitParam = params.length; params.push(offset); const offsetParam = params.length;` 但必须保证 push 顺序先 limit 后 offset，因为 LIMIT $limitParam OFFSET $offsetParam。这样可行。但 count 查询和 list 查询共享 params 数组前 n 个，不需要 limit/offset。所以我们先构建基础 params（无分页），执行 count，然后 push limit/offset 构建 list 查询。或者先 count 用基础 params，然后生成 list 参数。实现：
```
const params: unknown[] = [...];
// build predicates, push filter params
const where = predicates.join(' AND ');
const countResult = await q.query<{total:number}>(`SELECT COUNT(*)::int AS total FROM (${base} WHERE ${where}) count_sub`, params);
const orderBy = ...;
params.push(pageSize);
const limitIndex = params.length;
params.push(offset);
const offsetIndex = params.length;
const listSql = `${base} WHERE ${where} ORDER BY ${orderBy} LIMIT $${limitIndex} OFFSET $${offsetIndex}`;
```
注意 count 查询与 list 查询共享同一 params 但 count 使用 params 前 n，list 使用完整。没问题，因为两个 query 调用分别传入 params 数组快照？JS 数组引用修改会影响之前的 query？之前 count 查询已经执行且把 params 引用传递，但 q.query 内部会复制 params 吗？pg 的 query(text, params) 同步处理参数，在 await 时可能 params 后续已经被 push？如果 count 查询执行后，代码继续 push，但 count 查询可能尚未完成，如果参数数组被修改，会影响正在执行的查询吗？Promise 异步：`await q.query(countSql, params)` 会等到查询完成才继续，所以 push 发生在 count 完成后，无害。不过为了安全，我们可以先执行 list 查询再 count？或分开参数数组。建议 count 使用 `[...params]` 拷贝，list 使用新建数组。简单：

```
const baseParams = [...params];
const countResult = await q.query(countSql, baseParams);
const listParams = [...baseParams, pageSize, offset];
const listResult = await q.query(listSql, listParams);
```
这样清晰。

但注意 baseParams 中 first params 包含 groupIds、teamIds 数组等，扩展没问题。

- count 查询中，如果 status keyword 过滤，where 字符串引用 $6,$7 等，baseParams 长度一致。OK。

- 修复 escapeLike 和 ESCAPE。在 predicates 中拼接 `pd.name LIKE $${len} ESCAPE '\\' OR pd.code LIKE $${len} ESCAPE '\\'`。注意两个 LIKE 使用同一个参数 `%escaped%`，可重复使用。OK。

- 在 PROJECT_LIST_SQL 中原来没有 ESCAPE，我们保持不变，仅在动态 where 处加。因为只有 keyword 循环中加。OK。

- 注意契约 projects.yaml 中 list 200 schema 需要与代码一致：items 元素 required 包括 can_manage 等。已存在，只需增加 page/pageSize/total。

- 更新 `ProjectListQuery` 类型在 controller 中传入 service，无需修改 controller。

- 更新 service.list:
```
const result = await this.repository.list(this.db, {userId: actorId, isGlobalManager, maxScope: scope, page: query.page, pageSize: query.pageSize, sort: query.sort}, {status: query.status, keyword: query.keyword});
return {
  items: result.items.map(...),
  page: query.page,
  pageSize: query.pageSize,
  total: result.total,
};
```
注意 `query.sort` 类型是 `'created_at' | '-created_at'`。DTO 默认值。

- repository 中 `ProjectListInput` 增加 `page`,`pageSize`,`sort`。

- sort 参数类型：在 DTO 中定义 `ProjectSort`。repository 导入 `ProjectListQuery`? 不，我们可以在 repository 中直接使用字符串联合类型，避免循环导入。定义 `export type ProjectSort = 'created_at' | '-created_at';` 在 repository 或 dto。具体放 DTO 中。repository 导入类型 `ProjectSort` from './projects.dto'。但 repository 已导入 `ProjectStatus`。可以导入 `ProjectSort`。OK。

DTO 中：
```
export const PROJECT_SORTS = ['created_at','-created_at'] as const;
export const ProjectSortSchema = z.enum(PROJECT_SORTS).default('-created_at');
export type ProjectSort = z.infer<typeof ProjectSortSchema>;
```
注意 z.enum(array).default() 类型为 ZodDefault<ZodEnum<...>>，推断结果类型为 union。OK。

但注意类型在 query object 中：`z.object({ status: ..., keyword: ..., page: ..., pageSize: ..., sort: ProjectSortSchema })`。zod 版本 3.25，支持 default on enum? z.enum().default(value) 是的。但默认值需要是 tuple 的某个。'created_at' 或 '-created_at'。default('-created_at')。OK。

- 契约：sort 参数可枚举 [created_at, -created_at]，default -created_at。page/pageSize 使用组件参数？路径文件可引用 `#/components/parameters/Page` 和 PageSize（如 work-types.yaml）。但需要看 components 中是否存在 Page/PageSize。work-types.yaml 引用了，说明存在。我们可以在 projects.yaml 中使用 `- $ref: '#/components/parameters/Page'` 和 `- $ref: '#/components/parameters/PageSize'`，但还需添加 sort 参数。为了保持一致性，可以像 work-types 那样引用。但注意目前我们写的 projects.yaml 中参数列表直接定义 status/keyword，没有 page/pageSize/sort。我们应添加。
 
但也要注意 openapi merge 可能合并不好？但我们只写 paths 文件，不生成最终。

- 测试用例：无需修改。

现在写最终文件内容。需要输出元信息和文件块。文件列表：修改的 4 个文件：projects.dto.ts, projects.repository.ts, projects.service.ts, docs/api/paths/projects.yaml。可能还需确认 app.module 不变？我们可以输出 app.module.ts 以确保不改？但任务要求输出每个“写了哪些路径”的文件，如果未修改不应输出。不过为了保持整体，已存在文件但未修改不应输出。输出格式要求每个文件一个块整文件内容。我们只写修改的文件。注意 app.module 上一轮已经存在且正确，无需输出。测试文件也无需修改，不输出。

但我们还要在 concerns 中说明 openapi.yaml 生成物需要流水线生成，不能输出。并说明因审核意见要求 openapi.yaml 但规则禁止输出，我们保持 docs/api/paths/projects.yaml 正确，流水线会重新生成。

检查类型：repository count 返回 `{ total: number }` 使用 `countResult.rows[0]!.total`。count SQL 返回 `total` 为 int。OK。

实现 repository 修改：

```ts
export interface ProjectListResult {
  items: ProjectSummaryRow[];
  total: number;
}
```

list 方法：

```ts
async list(q, input, filter): Promise<ProjectListResult> {
  const groupIds = await this.listGroupMemberIds(q, input.userId);
  const teamIds = await this.listTeamMemberIds(q, input.userId);

  const baseParams: unknown[] = [
    input.userId,
    groupIds,
    teamIds,
    input.isGlobalManager,
    input.maxScope,
  ];

  const predicates = [...];
  if (...) { ... }
  if (...) { ... }

  const where = predicates.join(' AND ');
  const countSql = `SELECT COUNT(*)::int AS total FROM (${PROJECT_LIST_SQL} WHERE ${where}) count_sub`;
  const countResult = await q.query<{ total: number }>(countSql, baseParams);
  const total = countResult.rows[0]?.total ?? 0;

  const orderBy = input.sort === 'created_at' ? 'pd.created_at ASC, pd.id ASC' : 'pd.created_at DESC, pd.id DESC';
  const offset = (input.page - 1) * input.pageSize;
  const listParams = [...baseParams, input.pageSize, offset];
  const limitParam = baseParams.length + 1; // because baseParams length before we add? we can compute after constructing listParams:
  const listSql = `${PROJECT_LIST_SQL} WHERE ${where} ORDER BY ${orderBy} LIMIT $${baseParams.length + 1} OFFSET $${baseParams.length + 2}`;
  const result = await q.query<ProjectSummaryRow>(listSql, listParams);

  return { items: result.rows, total };
}
```

但注意 baseParams.length 在 listParams 之前是 5 + filter params。我们计算：
```
const filterParamsCount = baseParams.length;
const listParams = [...baseParams, input.pageSize, offset];
const limitSqlParam = filterParamsCount + 1;
const offsetSqlParam = filterParamsCount + 2;
```
这样。

- 排序：input.sort 类型 'created_at' | '-created_at'。'created_at' 升序加 pd.id asc；'-created_at' 降序加 pd.id desc。原固定 created_at DESC, id DESC。与默认 '-created_at' 一致。OK。

- 计数查询：由于在子查询里使用 WHERE 过滤，没问题。但 base PROJECT_LIST_SQL 结尾 `FROM project_data pd`；在子查询中 `(${PROJECT_LIST_SQL} WHERE ${where}) count_sub`，外层 SELECT COUNT。合法。

- 注意 base 中的 LATERAL 子查询使用 pd 字段，子查询内部同样可用。

- escapeLike 和 predicates 中 `pd.name LIKE $${filterParams.length} ESCAPE '\\' OR pd.code LIKE $${filterParams.length} ESCAPE '\\'`。注意当 operator 是 OR 时，如果 name LIKE 或 code LIKE，OK。

可能 SQL 需要括号：`(pd.name LIKE $n ESCAPE '\' OR pd.code LIKE $n ESCAPE '\')`。原来 predicates.push 里面没有括号，只有 `(pd.name LIKE $n OR pd.code LIKE $n)`。现在我们可以写 `(pd.name LIKE $n ESCAPE '\\' OR pd.code LIKE $n ESCAPE '\\')`。注意 `ESCAPE '\\'` 在 JS 字符串生成 SQL `ESCAPE '\'`，正确。

- 关于 `ESC` 参数：PostgreSQL 中 `ESCAPE '\'` 合法。注意字符串字面值 `'\'` 在 SQL 中是一个反斜杠，因为标准确认字符串开启，不会转义。OK。

- service 修改。

- DTO 修改。

- docs/api/paths/projects.yaml：响应 200 schema 添加 page/pageSize/total required，并在参数列表添加 page/pageSize/sort。注意 Page/PageSize components 可能在全局。我们可以引用。

由于当前 projects.yaml 内已有参数列表。修改为：
```
    parameters:
      - name: status ...
      - name: keyword ...
      - name: sort ...
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PageSize'
```
但是引用顺序和显式参数结合：可以混合。work-types.yaml 中有引用在最后。我们沿用。
 
响应 schema:
```
              required: [items, page, pageSize, total]
              properties:
                items: ...
                page:
                  type: integer
                  minimum: 1
                pageSize:
                  type: integer
                  minimum: 1
                  maximum: 100
                total:
                  type: integer
                  minimum: 0
```

需要确保 YAML 缩进。

- 如果 openapi merge 脚本在检查时，我们无法生成，concerns 提及。

现在编写输出。

还有注意：`ProjectListQuerySchema` 中 `sort` 使用 `ProjectSortSchema.default('-created_at')` 但 z.object 中如果 sort 省略，会得到默认。如果 query 传递 sort 非枚举值，会 400。OK。

但 Zod coerce number 在 query 中 page 可能为字符串，z.coerce.number 处理。OK。

检查 TS strict：repository 导入 `ProjectSort` type，不要在运行时导入。

在 `repository.ts` 中 import：
```
import type { ProjectSort, ProjectStatus } from './projects.dto';
```
但当前已有 `import type { ProjectStatus } from './projects.dto';`，改为一行。

在 `projects.service.ts` 中导入类型无需改动，使用 query.sort 即可。不显式导入类型。

输出块要包含完整文件。

开始编写最终答案。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.dto.ts","docs/api/paths/projects.yaml"],"needs":[],"concerns":["docs/api/openapi.yaml 是流水线生成的产物，按硬性规则我不能输出；本任务已修正 docs/api/paths/projects.yaml，需要运行 node scripts/openapi-merge.mjs 重新生成 openapi.yaml 后重跑 openapi_proj_check.sh。","上一轮已生成的 apps/api/test/projects-read.spec.ts 无需修改，列表响应新增 page/pageSize/total 不影响现有断言。"],"self_review":"已按审核意见修复：列表返回完整分页对象；DTO 增加 page/pageSize/sort；repository 增加 LIMIT/OFFSET、COUNT 查询及排序白名单；LIKE 增加 ESCAPE 子句。projects 路由契约在允许的 paths 文件内补齐分页参数与响应字段。D2 列表可见性过滤仍在 SQL 内完成。D3 进度计算逻辑未改。D6 待流水线执行四项检查。"}
```
<<<FILE path="apps/api/src/modules/projects/projects.dto.ts">>>
import { z } from 'zod';

export const PROJECT_STATUSES = [
  'active',
  'paused',
  'completed',
  'cancelled',
] as const;

export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const PROJECT_SORTS = ['created_at', '-created_at'] as const;

export const ProjectSortSchema = z.enum(PROJECT_SORTS).default('-created_at');
export type ProjectSort = z.infer<typeof ProjectSortSchema>;

export const ProjectListQuerySchema = z.object({
  status: ProjectStatusSchema.optional(),
  keyword: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: ProjectSortSchema,
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import type { ProjectMemberRole } from './project-access';
import type { ProjectSort, ProjectStatus } from './projects.dto';

const DIRECT_GROUP_USER_IDS_SQL = `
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
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;

const PROJECT_LIST_SQL = `
WITH project_data AS (
  SELECT
    p.id,
    p.code,
    p.name,
    p.description,
    p.difficulty,
    p.priority,
    p.status,
    p.pm_id,
    pmu.display_name AS pm_name,
    p.created_at,
    p.deleted_at,
    EXISTS (
      SELECT 1
        FROM project_member pm
       WHERE pm.project_id = p.id
         AND pm.user_id = $1
    ) AS is_member,
    (
      SELECT pm2.member_role
        FROM project_member pm2
       WHERE pm2.project_id = p.id
         AND pm2.user_id = $1
    ) AS member_role,
    (
      p.pm_id = ANY($2::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmg
         WHERE pmg.project_id = p.id
           AND pmg.user_id = ANY($2::bigint[])
      )
    ) AS in_group_scope,
    (
      p.pm_id = ANY($3::bigint[])
      OR EXISTS (
        SELECT 1
          FROM project_member pmt
         WHERE pmt.project_id = p.id
           AND pmt.user_id = ANY($3::bigint[])
      )
    ) AS in_team_scope,
    COALESCE(m.member_count, 0)::int AS member_count,
    COALESCE(ts.task_total, 0)::int AS task_total,
    COALESCE(ts.task_accepted, 0)::int AS task_accepted,
    COALESCE(ts.progress, 0)::int AS progress,
    ts.plan_start,
    ts.plan_end
  FROM project p
  JOIN app_user pmu ON pmu.id = p.pm_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT t.user_id)::int AS member_count
      FROM (
        SELECT p.pm_id AS user_id
        UNION
        SELECT pmc.user_id
          FROM project_member pmc
         WHERE pmc.project_id = p.id
      ) t
  ) m ON true
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
      COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
      COALESCE(ROUND(
        SUM(
          (CASE
             WHEN t.status IN ('accepted', 'closed') THEN 100
             WHEN t.status = 'rejected' THEN 0
             ELSE t.progress
           END) * t.fixed_points
        ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
      )::int, 0) AS progress,
      MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
      MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
    FROM task t
   WHERE t.project_id = p.id
  ) ts ON true
)
SELECT
  pd.id,
  pd.code,
  pd.name,
  pd.description,
  pd.difficulty,
  pd.priority,
  pd.status,
  pd.pm_id,
  pd.pm_name,
  pd.member_count,
  pd.task_total,
  pd.task_accepted,
  pd.progress,
  pd.plan_start,
  pd.plan_end,
  pd.created_at,
  pd.deleted_at,
  pd.member_role,
  pd.in_group_scope,
  pd.in_team_scope,
  pd.is_member
FROM project_data pd
`;

const PROJECT_DETAIL_SQL = `
SELECT
  p.id,
  p.code,
  p.name,
  p.description,
  p.difficulty,
  p.priority,
  p.status,
  p.pm_id,
  pmu.display_name AS pm_name,
  p.deliverables,
  p.paused_at,
  p.created_at,
  p.deleted_at,
  EXISTS (
    SELECT 1
      FROM project_member pm
     WHERE pm.project_id = p.id
       AND pm.user_id = $2
  ) AS is_member,
  (
    SELECT pm2.member_role
      FROM project_member pm2
     WHERE pm2.project_id = p.id
       AND pm2.user_id = $2
  ) AS member_role,
  (
    p.pm_id = ANY($3::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmg
       WHERE pmg.project_id = p.id
         AND pmg.user_id = ANY($3::bigint[])
    )
  ) AS in_group_scope,
  (
    p.pm_id = ANY($4::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmt
       WHERE pmt.project_id = p.id
         AND pmt.user_id = ANY($4::bigint[])
    )
  ) AS in_team_scope,
  COALESCE(m.member_count, 0)::int AS member_count,
  COALESCE(ts.task_total, 0)::int AS task_total,
  COALESCE(ts.task_accepted, 0)::int AS task_accepted,
  COALESCE(ts.progress, 0)::int AS progress,
  ts.plan_start,
  ts.plan_end
FROM project p
JOIN app_user pmu ON pmu.id = p.pm_id
LEFT JOIN LATERAL (
  SELECT COUNT(DISTINCT t.user_id)::int AS member_count
    FROM (
      SELECT p.pm_id AS user_id
      UNION
      SELECT pmc.user_id
        FROM project_member pmc
       WHERE pmc.project_id = p.id
    ) t
) m ON true
LEFT JOIN LATERAL (
  SELECT
    COUNT(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
    COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
    COALESCE(ROUND(
      SUM(
        (CASE
           WHEN t.status IN ('accepted', 'closed') THEN 100
           WHEN t.status = 'rejected' THEN 0
           ELSE t.progress
         END) * t.fixed_points
      ) / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
    )::int, 0) AS progress,
    MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
    MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
  FROM task t
 WHERE t.project_id = p.id
) ts ON true
WHERE p.id = $1
`;

const PROJECT_ACCESS_SQL = `
SELECT
  p.pm_id,
  p.deleted_at IS NOT NULL AS deleted,
  (
    SELECT pm2.member_role
      FROM project_member pm2
     WHERE pm2.project_id = p.id
       AND pm2.user_id = $2
  ) AS member_role,
  (
    p.pm_id = ANY($3::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmg
       WHERE pmg.project_id = p.id
         AND pmg.user_id = ANY($3::bigint[])
    )
  ) AS in_group_scope,
  (
    p.pm_id = ANY($4::bigint[])
    OR EXISTS (
      SELECT 1
        FROM project_member pmt
       WHERE pmt.project_id = p.id
         AND pmt.user_id = ANY($4::bigint[])
    )
  ) AS in_team_scope
FROM project p
WHERE p.id = $1
`;

const PROJECT_MEMBERS_SQL = `
SELECT
  u.id AS user_id,
  u.display_name,
  COALESCE(role.member_role, 'member') AS member_role,
  (p.pm_id = u.id) AS is_pm,
  COUNT(t.id) FILTER (WHERE t.status NOT IN ('cancelled', 'accepted', 'closed'))::int AS open_task_count
FROM (
  SELECT p.pm_id AS user_id
    FROM project p
   WHERE p.id = $1
  UNION
  SELECT pm.user_id
    FROM project_member pm
   WHERE pm.project_id = $1
) users
JOIN app_user u ON u.id = users.user_id
JOIN project p ON p.id = $1
LEFT JOIN project_member role ON role.project_id = p.id AND role.user_id = u.id
LEFT JOIN task t ON t.project_id = p.id AND t.owner_id = u.id
GROUP BY u.id, u.display_name, role.member_role, p.pm_id
ORDER BY u.id
`;

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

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
  created_at: Date;
  deleted_at: Date | null;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
  is_member: boolean;
}

export interface ProjectDetailRow extends ProjectSummaryRow {
  deliverables: ProjectDeliverable[];
  paused_at: Date | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted: boolean;
  member_role: ProjectMemberRole | null;
  in_group_scope: boolean;
  in_team_scope: boolean;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: string;
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectListInput {
  userId: number;
  isGlobalManager: boolean;
  maxScope: string;
  page: number;
  pageSize: number;
  sort: ProjectSort;
}

export interface ProjectListFilter {
  status?: ProjectStatus;
  keyword?: string;
}

export interface ProjectListResult {
  items: ProjectSummaryRow[];
  total: number;
}

@Injectable()
export class ProjectsRepository {
  async list(
    q: Queryable,
    input: ProjectListInput,
    filter: ProjectListFilter,
  ): Promise<ProjectListResult> {
    const groupIds = await this.listGroupMemberIds(q, input.userId);
    const teamIds = await this.listTeamMemberIds(q, input.userId);

    const baseParams: unknown[] = [
      input.userId,
      groupIds,
      teamIds,
      input.isGlobalManager,
      input.maxScope,
    ];

    const predicates = [
      'pd.deleted_at IS NULL',
      `(
        $4::boolean
        OR pd.pm_id = $1
        OR pd.is_member
        OR $5::text = 'all'
        OR ($5::text = 'group' AND pd.in_group_scope)
        OR ($5::text = 'team' AND pd.in_team_scope)
      )`,
    ];

    if (filter.status !== undefined) {
      baseParams.push(filter.status);
      predicates.push(`pd.status = $${baseParams.length}`);
    }

    if (filter.keyword !== undefined && filter.keyword.trim() !== '') {
      const escapedKeyword = this.escapeLike(filter.keyword.trim());
      baseParams.push(`%${escapedKeyword}%`);
      const kwIndex = baseParams.length;
      predicates.push(
        `(pd.name LIKE $${kwIndex} ESCAPE '\\' OR pd.code LIKE $${kwIndex} ESCAPE '\\')`,
      );
    }

    const where = predicates.join(' AND ');

    const countSql = `SELECT COUNT(*)::int AS total FROM (${PROJECT_LIST_SQL} WHERE ${where}) count_sub`;
    const countResult = await q.query<{ total: number }>(countSql, baseParams);
    const total = countResult.rows[0]?.total ?? 0;

    const orderBy =
      input.sort === 'created_at'
        ? 'pd.created_at ASC, pd.id ASC'
        : 'pd.created_at DESC, pd.id DESC';
    const offset = (input.page - 1) * input.pageSize;
    const listParams = [...baseParams, input.pageSize, offset];
    const limitParam = baseParams.length + 1;
    const offsetParam = baseParams.length + 2;

    const listSql = `${PROJECT_LIST_SQL} WHERE ${where} ORDER BY ${orderBy} LIMIT $${limitParam} OFFSET $${offsetParam}`;
    const result = await q.query<ProjectSummaryRow>(listSql, listParams);

    return { items: result.rows, total };
  }

  async findDetail(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailRow | null> {
    const groupIds = await this.listGroupMemberIds(q, userId);
    const teamIds = await this.listTeamMemberIds(q, userId);

    const result = await q.query<ProjectDetailRow>(PROJECT_DETAIL_SQL, [
      projectId,
      userId,
      groupIds,
      teamIds,
    ]);
    return result.rows[0] ?? null;
  }

  async findAccessRow(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const groupIds = await this.listGroupMemberIds(q, userId);
    const teamIds = await this.listTeamMemberIds(q, userId);

    const result = await q.query<ProjectAccessRow>(PROJECT_ACCESS_SQL, [
      projectId,
      userId,
      groupIds,
      teamIds,
    ]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const result = await q.query<ProjectMemberRow>(PROJECT_MEMBERS_SQL, [
      projectId,
    ]);
    return result.rows;
  }

  private async listGroupMemberIds(
    q: Queryable,
    userId: number,
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
      userId,
    ]);
    return result.rows.map((row) => row.id);
  }

  private async listTeamMemberIds(
    q: Queryable,
    userId: number,
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
    return result.rows.map((row) => row.id);
  }

  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (match) => `\\${match}`);
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
import { Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type { ProjectListQuery } from './projects.dto';
import {
  ProjectsRepository,
  type ProjectSummaryRow,
} from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
  ) {}

  async list(actorId: number, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    const isGlobalManager = hasPermission(context.permissions, 'project.edit');
    const scope = maxDataScope(context.scopes);

    const result = await this.repository.list(
      this.db,
      {
        userId: actorId,
        isGlobalManager,
        maxScope: scope,
        page: query.page,
        pageSize: query.pageSize,
        sort: query.sort,
      },
      { status: query.status, keyword: query.keyword },
    );

    return {
      items: result.items.map((row) =>
        this.toSummary(
          row,
          this.accessForRow(actorId, context.permissions, context.scopes, row)
            .can_manage,
        ),
      ),
      page: query.page,
      pageSize: query.pageSize,
      total: result.total,
    };
  }

  async get(actorId: number, projectId: number) {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    const row = await this.repository.findDetail(this.db, projectId, actorId);

    if (row === null) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const access = this.accessForRow(
      actorId,
      context.permissions,
      context.scopes,
      row,
    );

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, projectId);

    return {
      ...this.toSummary(row, access.can_manage),
      deliverables: row.deliverables,
      paused_at: row.paused_at,
      created_at: row.created_at,
      show_points: access.show_points,
      members,
    };
  }

  async getAccess(userId: number, projectId: number): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessRow(this.db, projectId, userId);

    if (row === null) {
      return { visible: false, can_manage: false, show_points: false };
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pm_id: row.pm_id,
      deleted: row.deleted,
      member_role: row.member_role,
      in_group_scope: row.in_group_scope,
      in_team_scope: row.in_team_scope,
    });
  }

  private accessForRow(
    userId: number,
    permissions: string[],
    scopes: string[],
    row: ProjectSummaryRow,
  ): ProjectAccessResult {
    return resolveProjectAccess({
      userId,
      permissions,
      scopes,
      pm_id: row.pm_id,
      deleted: row.deleted_at !== null,
      member_role: row.member_role,
      in_group_scope: row.in_group_scope,
      in_team_scope: row.in_team_scope,
    });
  }

  private toSummary(row: ProjectSummaryRow, canManage: boolean) {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      difficulty: row.difficulty,
      priority: row.priority,
      status: row.status,
      pm_id: row.pm_id,
      pm_name: row.pm_name,
      member_count: row.member_count,
      task_total: row.task_total,
      task_accepted: row.task_accepted,
      progress: row.progress,
      plan_start: row.plan_start,
      plan_end: row.plan_end,
      can_manage: canManage,
    };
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
      - name: sort
        in: query
        required: false
        description: 排序字段，- 前缀降序。
        schema:
          type: string
          enum: [created_at, '-created_at']
          default: '-created_at'
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PageSize'
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items, page, pageSize, total]
              properties:
                items:
                  type: array
                  items:
                    &project_summary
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
                        minimum: 0
                      task_total:
                        type: integer
                        minimum: 0
                      task_accepted:
                        type: integer
                        minimum: 0
                      progress:
                        type: integer
                        minimum: 0
                        maximum: 100
                      plan_start:
                        type: [string, 'null']
                      plan_end:
                        type: [string, 'null']
                      can_manage:
                        type: boolean
                page:
                  type: integer
                  minimum: 1
                pageSize:
                  type: integer
                  minimum: 1
                  maximum: 100
                total:
                  type: integer
                  minimum: 0
      '400':
        $ref: '#/components/responses/BadRequest'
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
    summary: 项目详情
    responses:
      '200':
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
                  minimum: 0
                task_total:
                  type: integer
                  minimum: 0
                task_accepted:
                  type: integer
                  minimum: 0
                progress:
                  type: integer
                  minimum: 0
                  maximum: 100
                plan_start:
                  type: [string, 'null']
                plan_end:
                  type: [string, 'null']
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
                        minimum: 0
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
<<<END>>>