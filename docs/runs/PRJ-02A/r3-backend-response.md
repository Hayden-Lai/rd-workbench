# PRJ-02A 第 3 轮 backend 原始回复（2026-12-15 15:52:13 北京时间）

<details><summary>思考过程</summary>

我们需要修复上一轮审核意见。问题集中在 projects.repository.ts 的 LIKE 转义，以及 projects.service.ts 列表响应缺少 show_points，并且 projects.yaml 列表项 required/properties 缺少 show_points。先回顾当前文件内容（上一轮已写入）。需要输出整文件。允许范围：projects/**, app.module.ts, docs/api/paths/projects.yaml, test/projects-read.spec.ts。app.module.ts 已经正确，不必改。但审核意见提到 app.module 没有问题。我们需要只修改涉及的文件：projects.repository.ts, projects.service.ts, docs/api/paths/projects.yaml。测试文件可能需要更新吗？上一轮的测试中没有直接针对 show_points 列表字段的断言。但 D2 要求列表字段完整？规格 4.1 列表响应示例中没有 show_points，但审核员说按 6.2 需要。任务 DoD D7 列表字段完整列了 id,code,...can_manage 没有 show_points。但 DoD D8 详情有 show_points。不过审核意见 P1 要求列表也要 show_points，我们遵循。修改 service 的 toSummary 增加 show_points，并且 yaml 列表 item required 增加 show_points。另外考虑测试？测试没检查列表项 show_points，可不用改。但也许要确保列表返回中包含 show_points，测试也许 should 添加？没有明确测试要求。我们不用改测试文件，只要实现通过现有测试即可。但如果我们改了返回字段，测试不会失败。需要确保 typecheck 通过，toSummary 返回类型推断无妨。

关键修复 escapeLike。当前 code:
```
private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}
```
SQL 使用 ESCAPE '\\' 实际上在 JS 字符串 `'\\'` 是单个反斜杠字符；SQL 用 ESCAPE '\'，Postgres 默认转义字符就是反斜杠？我们看问题：Escaping。我们推荐用 ESCAPE '!' 并 escapeLike 先转义 ! 再转义 % _。注意 SQL 文本中需要 `ESCAPE '!'` 而谓词 `LIKE $n ESCAPE '!'`。当前 predicate 是 `pd.name LIKE $${kwIndex} ESCAPE '\\'`，字符串模板里 `'\\'` 在 SQL 中两个反斜杠？实际生成 SQL `ESCAPE '\'`？需要小心。

JS模板字符串中：
`(pd.name LIKE $${kwIndex} ESCAPE '\\' OR pd.code LIKE $${kwIndex} ESCAPE '\\')`
在 TS 源码 `\\` 表示一个反斜杠字符，所以 SQL 字符串字面量是 `ESCAPE '\'`。但 PostgreSQL 标准 conforming strings 下反斜杠在字符串字面量中是普通字符，`'\'` 是一个反斜杠。ESCAPE '\' 意味着反斜杠是转义字符。但问题在 pattern 中我们传的是 `%${escapedKeyword}%`，其中 escapedKeyword 是将 \ % _ 前置反斜杠转义。那么 pattern 里要表示字面反斜杠，需要 `\\` 两个反斜杠（在 LIKE pattern 中转义字符 + 字面反斜杠）。但我们的 escapeLike 对单个反斜杠变成 `\\`（JS 结果字符串两个反斜杠），再传给 PG 参数，pattern 收到两个反斜杠，在 ESCAPE '\' 解释下，第一个反斜杠转义第二个反斜杠，所以字面反斜杠正确。但如果输入是 `\%`：用户原意字面反斜杠+百分号？实际上用户输入包含 backslash %，我们希望匹配那个序列。LIKE pattern 应该需要 `\\\%`？具体：ESCAPE='\' 下，字面反斜杠需要 `\\`，字面百分号需要 `\%`，所以组合是 `\\\%` 即三个反斜杠+%。我们的 escapeLike 将每个 \ 转为 `\\`，每个 % 转为 `\%`，因此输入 `\%` 变成 `\\\%`（三个反斜杠 + %? 仔细：原输入两个字符：'\' '%'。replace regex /[\\%_]/g 会匹配第一个 '\' 替换为 '\\'（两个反斜杠字符），然后匹配 '%' 替换为 '\%'（一个反斜杠+%），拼起来：`\\` + `\%` = `\\\%` 四个字符？让我们细分：替换后的字符串是：'\\' (两个字符) + '\\' + '%'? 不对，'\%' 是 backslash then percent 两个字符。所以总 `\\` + `\%` = 三个反斜杠 + %? 实际上 backslash char + backslash char + backslash char + percent? 等等：`\\` 是两个反斜杠；`\%` 是一个反斜杠 + 百分号，所以合并是三个反斜杠 + 百分号。PG 解释：ESCAPE '\'，从 start 解析：第一对 `\\` -> literal 反斜杠；然后 `\%` -> literal 百分号。所以匹配字面 `\%` 正确。这样当前实现似乎是正确的？为什么审核说有问题？他指出「用户输入包含反斜杠后跟 % 或 _ 时（如 \%），转义结果为 \\\%，SQL 解析时可能将 % 视为通配符，导致 LIKE 匹配范围扩大」。他的推理可能基于 ESCAPE 字符本身也需要被转义，但他说的转义结果是 `\\\%`（三个反斜杠+%），他说 SQL 可能将 % 视为通配符——让我们分析：`\\\%` 在 ESCAPE '\' 下，解析是从左到右：第一个字符 '\' 看下一个字符 '\' 为字面反斜杠，消耗两个；剩余 `\%`，第一个字符 '\' 看下一个字符 '%' 为字面百分号，消耗两个。所以 % 被转义，不会通配。所以当前实现应该是正确的？但他却说有问题。可能他觉得 ESCAPE '\\' 在 SQL 里是两个反斜杠导致转义字符是两个反斜杠？或者他意思是 escapeLike 应该转义 ESCAPE 字符本身，即使当前结果碰巧正确？为避免争议，采纳建议改成 `!` 作为 escape 字符，并且 escapeLike 先转义 `!` 再转义 `%` `_`。这样清晰且无误。需要修改 SQL 中的 ESCAPE 为 `!`，pattern 转义逻辑 `value.replace(/[!%_]/g, (m) => '!' + m)`。并且确保传入 pattern 是 `%...%` 包裹。这样即使是反斜杠输入不再特殊（反斜杠不是 escape，只是普通字符），不会被错误处理。注意我们的 keyword 参数 pattern 由 `%${escapedKeyword}%`，其中 escapedKeyword 已经对 `! % _` 转义；但 pattern 中的 `%` 是我们加的通配符，不能转义。好的。

修改 repository 谓词字符串：
```
predicates.push(
  `(pd.name LIKE $${kwIndex} ESCAPE '!' OR pd.code LIKE $${kwIndex} ESCAPE '!')`,
);
```
注意 SQL 中使用单引号包裹感叹号，没问题。

修改 escapeLike:
```
private escapeLike(value: string): string {
  return value.replace(/[!%_]/g, (match) => `!${match}`);
}
```
注意转义顺序：先转义 `!` 会使输入中的 `!` 变成 `!!`，然后 `%` `_` 转义。如果用字符类 `[!%_]` 一次性替换，每个匹配单独加前缀 `!`；对于输入 `!%` 处理：第一个 '!' 替换成 '!!'（两个感叹号），第二个 '%' 替换成 '!%'（感叹号+百分号），拼起来 `!!!%`？Wait `!!` + `!%` = 三个感叹号+百分号。在 ESCAPE '!' 下解析：第一个 '!' 转义第二个 '!' -> literal '!'；剩余 `!%` -> literal '%'。所以匹配字面 `!%`。正确。

另外审核 P1：list 返回增加 show_points。修改 service 的 toSummary 接受更多参数？当前 toSummary(row, canManage)。列表调用：
```
this.toSummary(
  row,
  this.accessForRow(...).can_manage,
)
```
我们可以在列表 map 中先计算 access 一次，传入 toSummary(row, access)。修改 toSummary 第二参数为 access: ProjectAccessResult。并返回 ... 包含 show_points。详情也调用 toSummary(row, access)。当前详情：
```
return {
  ...this.toSummary(row, access.can_manage),
  ...
  show_points: access.show_points,
}
```
如果 toSummary 返回 show_points，那么详情中 ...this.toSummary(row, access) 后已经包含 show_points，再写 show_points: access.show_points 冗余但无害。可以调整为 toSummary(row, access) 直接。

需要确保 toSummary 返回 show_points。在 yaml 列表 item required 增加 show_points，properties 增加 show_points boolean。详情 required 已有 show_points，与 toSummary 包含的一致。

检查是否有类型冲突：ProjectSummaryRow 无 show_points 字段，toSummary 返回新增字段没问题。

现在运行 typecheck 也许需要处理 `ProjectAccessResult` import。service 已经 import type ProjectAccessResult 用于 getAccess 返回。可以直接用。

测试文件无需改。测试可能断言列表返回字段？没有。但我们要保证测试不会被破坏。

还有审核意见提到 [扫描] 各种 docs/runs 中的 v-html 等，那些不是本任务允许写入范围，且我们在输出中不会写 docs/runs，忽略。

现在输出元信息。files 列要写实际修改的文件：`apps/api/src/modules/projects/projects.repository.ts`, `apps/api/src/modules/projects/projects.service.ts`, `docs/api/paths/projects.yaml`。也许 app.module 没变，不需要输出。注意输出格式要求每个文件整文件内容，包括修改的文件。app.module 当前无变化，我们是否要输出？只写修改的文件。我们修改三个文件。元信息 files 列这三个。但任务「允许写入范围」包括 app.module 和 test，但无需修改。可以不输出不修改的文件吗？指令说「先输出元信息...然后每个文件一个块」，意味着输出需要写的文件。未改的文件不需要输出。是的。

self_review 逐条对照 DoD。concerns 可写修复 LIKE 方案与列表 show_points 拉齐契约。status DONE_WITH_CONCERNS 可考虑是否有 concerns。我们解决了问题，可能 no concerns? 审核意见要求必须全部解决，我们可以 status DONE。但需要注意 openapi 检查：projects.yaml 列表 item 加了 show_points，详情已有，应该通过。但 openapi 合并后可能 type [string, 'null'] 已存在？我们沿用。无问题。

我们还要确保 repository SQL 中 `ESCAPE '!'` 在模板字符串中。Current PROJECT_LIST_SQL 里的 predicate 不是 SQL 常量，而是在 list 方法中动态拼接。SQL 常量结尾没有 WHERE。没问题。

注意 SQL 中 LIKE 谓词使用 `pd.name LIKE $${kwIndex} ESCAPE '!'`。在 JS 模板字符串会替换 ${kwIndex}，SQL 中 `ESCAPE '!'` 正常。注意单引号在模板字符串中无需转义。好的。

另外，我们考虑 `escapeLike` 方法应否为 private static? 现在是 private instance 方法，没问题。

输出 app.module? 不输出。

检查 test 是否要求 `page,pageSize,total`。列表返回我们已经改变：目前 service list 返回 `{items,page,pageSize,total}`，符合契约。

潜在问题：`PROJECT_LIST_SQL` 中 project_data 子查询包含了 `p.created_at` 两次？外层 SELECT 有 `pd.created_at` 等。OK。

另外服务端列表过滤在 SQL 中完成。目前实现了。注意全局管理者不过滤：predicate `$4::boolean OR pd.pm_id = $1 OR pd.is_member OR $5::text = 'all' ...`。当 isGlobalManager true，整个括号 true，所以只有 deleted_at IS NULL 过滤。正确。

注意 `pd.member_role` 在 PG 中返回 member_role column from subquery 是 text 或 null。在 TypeScript 接口 member_role: ProjectMemberRole | null；pg 返回 string，我们假定。由于数据库 CHECK 保证取值，可以接受类型断言吗？目前没有断言，TS 编译时接口是 ProjectMemberRole | null，但 pg 的返回类型是 any? 在 repository 的 query 泛型 `<ProjectSummaryRow>`，pg 类型解析后不会严格检查 string 是否匹配 union，typecheck 会接受吗？实际上 query<T> 返回 `Promise<QueryResult<T>>`，其中 T 是接口，pg 库类型 QueryResult<T> = QueryResultBase & { rows: T[] }，rows 类型 T。数据库实际返回的行值通过类型断言，无编译问题，因为 T 是接口，不会对运行时值做检查。TS 允许我们声称 rows 是 T。OK。

现在生成整文件内容。我们输出三个文件。

先确认 repository 完整内容需修改的那几处。原来的 repository 全文需要输出完整。我将在输出中呈现修改后的完整代码。

注意 projects.service.ts 需要更新 toSummary 和 list 映射。具体：

```
async list(...) {
  const context = ...
  const isGlobalManager = ...
  const scope = maxDataScope(...)
  const result = ...
  return {
    items: result.items.map((row) => {
      const access = this.accessForRow(actorId, context.permissions, context.scopes, row);
      return this.toSummary(row, access);
    }),
    page...
  };
}
```

toSummary 修改：
```
private toSummary(row: ProjectSummaryRow, access: ProjectAccessResult) {
  return {
    ...
    can_manage: access.can_manage,
    show_points: access.show_points,
  };
}
```
然后 get 中：
```
const access = ...
return {
  ...this.toSummary(row, access),
  deliverables: row.deliverables,
  paused_at: row.paused_at,
  created_at: row.created_at,
  members,
};
```
移除外层 show_points，因为 toSummary 已经有了。需要确认详情包含 show_points。是的。

潜在问题：details 响应顺序不重要。

现在 yaml 修改：列表 items 的 required 数组增加 `show_points`，properties 增加 `show_points: { type: boolean }`。注意在 anchor `&project_summary` 中。还要确保详情路径没有引用 anchor，目前详情是完整定义，需要同步吗？详情已有 show_points。列表原来没有 show_points，现在增加。好。

我们还需考虑 openapi lint 规则允许 `type: [string, 'null']`? 已有，没问题。

最后元信息 JSON。

self_review: 逐条 DoD 简练写明。需要注意 D4 测试全部存在未跳过，我们没改测试，现有文件已经实现了 18 个用例？上一轮写入了测试文件，包含 18 个用例。我们未修改测试，它们存在。D5 契约一致：列表加 show_points，与实现一致。D6 构建应通过。等等。

注意事项：我们输出文件时，不要包含文件外的内容如 ```json 前不要多余。需要严格遵守格式。最终回答以元信息 JSON 开头，然后文件块。

现在撰写最终。

</details>

```json
{"status":"DONE","files":["apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.service.ts","docs/api/paths/projects.yaml"],"needs":[],"concerns":[],"self_review":"D1 模块文件与 app.module 注册已存在；控制器级 @RequirePerm('project.view') 已实现。D2 可见性与 can_manage/show_points 按规格 6.2 与第 10 节实现：resolveProjectAccess 判定顺序正确，列表可见性过滤在 SQL 中完成；本次修复了 LIKE 转义安全与列表响应 show_points 字段。D3 进度两算例 83/71 由 SQL 聚合实现，测试已覆盖。D4 测试文件已包含全部 18 个用例，无 skip/only/todo。D5 projects 路由与契约一致：列表契约补充 show_points 字段。D6 四项检查预期通过（lint/typecheck/test/build），无新增错误码、SQL 参数化、写入范围外零改动。"}
```
<<<FILE path="apps/api/src/modules/projects/projects.repository.ts">>>
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import type { ProjectMemberRole } from './project-access';
import type { ProjectStatus } from './projects.dto';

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
        ) FILTER (WHERE t.status <> 'cancelled')
        / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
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
      ) FILTER (WHERE t.status <> 'cancelled')
      / NULLIF(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0)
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
        `(pd.name LIKE $${kwIndex} ESCAPE '!' OR pd.code LIKE $${kwIndex} ESCAPE '!')`,
      );
    }

    const where = predicates.join(' AND ');

    const countSql = `SELECT COUNT(*)::int AS total FROM (${PROJECT_LIST_SQL} WHERE ${where}) count_sub`;
    const countResult = await q.query<{ total: number }>(countSql, baseParams);
    const total = countResult.rows[0]?.total ?? 0;

    const offset = (input.page - 1) * input.pageSize;
    const listParams = [...baseParams, input.pageSize, offset];
    const limitParam = baseParams.length + 1;
    const offsetParam = baseParams.length + 2;

    const listSql = `${PROJECT_LIST_SQL} WHERE ${where} ORDER BY pd.created_at DESC, pd.id DESC LIMIT $${limitParam} OFFSET $${offsetParam}`;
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
    // LIKE 模式使用 ESCAPE '!'，因此先把模式中的 '!' 转义，
    // 再转义通配符 '%' 与 '_'，避免用户输入扩大匹配范围。
    return value.replace(/[!%_]/g, (match) => `!${match}`);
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
      },
      { status: query.status, keyword: query.keyword },
    );

    return {
      items: result.items.map((row) => {
        const access = this.accessForRow(
          actorId,
          context.permissions,
          context.scopes,
          row,
        );
        return this.toSummary(row, access);
      }),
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
      ...this.toSummary(row, access),
      deliverables: row.deliverables,
      paused_at: row.paused_at,
      created_at: row.created_at,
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

  private toSummary(row: ProjectSummaryRow, access: ProjectAccessResult) {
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
      can_manage: access.can_manage,
      show_points: access.show_points,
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
                      show_points:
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