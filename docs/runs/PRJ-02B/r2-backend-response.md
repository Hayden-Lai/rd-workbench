# PRJ-02B 第 2 轮 backend 原始回复（2026-12-15 16:33:01 北京时间）

<details><summary>思考过程</summary>

我需要处理上一轮审核意见：typecheck 错误在 projects.service.ts 的 pmChanged 分支，dto.pm_id 是 number | undefined。需要收窄类型。另外 PATCH 路由权限装饰器：审核意见 P1 说确认规格后若要求方法级权限，则加 @RequirePerm('project.edit')。规格第 5 节权限矩阵：PATCH 无方法级权限装饰器，进入 service 后先 getAccess 判 visible/can_manage。所以不应加 project.edit 方法级装饰器。在第 9 DoD 也只说 controller 追加 PATCH 路由，没说加 project.edit。所以不加。

但规格第 5 节权限矩阵中 PATCH 一列：工程师 eA（PM） 200（can_manage=true），经理 200（can_manage=true）。因此保持现状。

另外扫描报告提到 projects.repository.ts 模板字符串拼接 SQL。这其实是上一轮扫描误报？但审核意见列为必须解决。repository 中确实有动态 SQL 拼接：list 里的 WHERE conditions.join、updateProject 的 assignments.join。这违反“SQL 一律参数化，禁止模板字符串或 + 拼接 SQL”。但现有 PRJ-02A 代码已经这样，且项目内 repository 允许动态条件拼接？规则说动态排序/筛选字段走白名单；SQL 写成命名常量。但我们不能改 PRJ-02A 行为。扫描报错表明检查器认为模板字符串拼接 SQL 违规。我们需要检查这些是否属于硬规则禁止。现有仓库中 repository 里 list 方法动态拼接 conditions 和 assignments，这确实是模板字符串拼接 SQL，但很多模块可能都这样。不过审核员明确列出必须解决。我们需避免模板字符串拼接 SQL？要修改 repository 的 list 方法使用静态 SQL 名称，但 PRJ-02A 已有逻辑不能改行为。任务范围允许改 projects.repository.ts。我们可以重构为固定 SQL 常量并避免动态拼接，但必须小心按权限范围拼接 WHERE 子句可能需要动态。也许可以使用构建 WHERE 子句的字符串，不算 SQL 字符串拼接？规则要求 SQL 一律参数化，动态排序字段白名单；条件筛选可以使用参数化加字符串条件的拼接吧？但如果扫描工具将模板字符串拼接 SQL 视作违规，需消除。也许扫描是因为 `WHERE ${conditions.join(' AND ')}` 在 SQL 模板中插值，触发规则。我们要改成完全没有模板字符串拼接 SQL？可是现有项目代码满是模板字符串常量 SQL，这应该不是问题，问题是字符串拼接变量进 SQL。`conditions.join(' AND ')` 是代码内生成的条件片段，也属于拼接变量进 SQL 吗？是的，但参数值没有。安全扫描可能误报，但责任让我们处理。

在允许范围内，我们只能最小化改动，不能大改 PRJ-02A 行为。如果必须消除扫描，需要重构 list/updateProject 以避免在 SQL 模板内插入动态字符串。但这可能改变行为吗？不会，只是代码写法。然而 review 中提到“[扫描] apps/api/src/modules/projects/projects.repository.ts：模板字符串拼接 SQL”，可能正是评审不满意。

我们需要查看扫描工具规则？未知。可能要求 SQL 用命名常量，不能把 `${conditions.join(' AND ')}` 拼入 SQL。但项目很多 repository 都有类似？？我们不能假定只读文件也扫描？他们可能只扫描我们写的文件。此文件在允许范围，确实有大量动态拼接。我们应该消除动态 SQL 拼接，但需保证正确。

其他扫描：docs/runs/... 不在允许范围，不用管。

所以重点：
1. 修复 service 类型错误：pmChanged 后 newPmId 可能是 undefined。需要收窄。
2. 评估 PATCH @RequirePerm('project.edit')：规格明确不加，所以不加，并在 concerns 中说明。
3. 处理扫描：projects.repository.ts 模板字符串拼接 SQL。需要重写相关动态 SQL 拼接，或者至少确保没有把变量插入 SQL。检查硬规则：“SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL”。这意味着不能像 `` `${...}` `` 把变量值放进 SQL 字符串。现有的许多 SQL 模板字符串其实是静态？例如 backtick 包含 SQL 但没有 ${} 插值，是允许的吗？扫描报错可能因有 ${conditions.join(' AND ')} 和 assignments.join。我们需要消除这些 ${}。

方案：在 repository 中避免动态拼接 SQL 语句本身。但 list 查询需条件构建。我们可以编写完整的 SQL，其中用固定 SQL 片段并根据情况用参数化位置。为了不拼接 SQL，可以预先写出所有可能组合？这很繁琐，但可行。或者将每个条件写成 CASE？我们可以用固定 SQL 加参数化 NULL 控制。例如：

```
SELECT ...
WHERE p.deleted_at IS NULL
  AND ((${canSeeAll} OR ...))
```

这种把布尔值直接嵌入 SQL 不是参数化，也可能违规。需要所有变量进 SQL 都用参数。但 canSeeAll 是 boolean，也可以作为参数 $n，在 SQL 中用 `$2` 判断。现有代码用了 `$2 OR p.pm_id = $1` 把 globalManage 作为参数，这没问题。关键是 `inScopeIds` 和 status、keyword 条件需以固定位置参数化。可以不动态拼接 SQL，而是 SQL 固定包含所有条件和参数，用参数值控制是否生效。比如对于 status：`AND (p.status = $3 OR $4::text IS NULL)`。对于 keyword：`AND (p.name ILIKE $5 OR p.code ILIKE $5 ESCAPE '\' OR $6::text IS NULL)`。对于 inScopeIds：不可见且无 inScopeIds 时 memberOrPm clause；有 inScopeIds 时额外 OR p.id = ANY($2::bigint[])。这个需要不同 SQL？可以用 `OR p.id = ANY($n::bigint[])`，如果没有 inScopeIds，传空数组。但 OR p.id = ANY(empty) 没有影响；这样固定 SQL。globalManage 作为参数 $2；canSeeAll 也可以由参数控制，但我们不需要 canSeeAll 在 SQL 中；可以固定 `($2 OR p.pm_id = $1 OR EXISTS(...) OR p.id = ANY($n::bigint[]))`。当 globalManage false 且 canSeeAll false 时传 inScopeIds；当 canSeeAll true（globalManage true 或 scope all）时，这个条件要限制吗？canSeeAll true 但 globalManage false 且 scope all 时，我们应显示全部；若固定包含 memberOrPm OR inScopeIds 会错误限制可见范围。因此需要一个参数控制是否应用限定。例如 `AND (NOT $3 OR ($2 OR p.pm_id = $1 OR EXISTS ... OR p.id = ANY($n::bigint[])))`，其中 $3 是 shouldRestrict boolean。或者三个布尔参数。这可不拼接 SQL 变量，完全参数化。可以做到。

对于 list 的 WHERE，我们设计：
参数：
$1 userId
$2 globalManage as boolean? 现有使用 `($2 OR p.pm_id = $1)`。其实就是 globalManage 参数。
$3 restrictVisibility boolean = !canSeeAll
$4 inScopeIds bigint[]
$5 status text | null
$6 keyword pattern text | null

SQL：

```
WHERE p.deleted_at IS NULL
  AND (
    NOT $3::boolean
    OR $2::boolean
    OR p.pm_id = $1
    OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $1)
    OR p.id = ANY($4::bigint[])
  )
  AND ($5::text IS NULL OR p.status = $5)
  AND (
    $6::text IS NULL
    OR p.name ILIKE $6 ESCAPE '\'
    OR p.code ILIKE $6 ESCAPE '\'
  )
```

注意：postgres 参数类型的推导可能需要 cast。我们提供显式 ::boolean, ::text, ::bigint[]。这样完全固定 SQL，无拼接。can_manage/show_points 表达式保持不变，使用 $2 参数（globalManage boolean）和 $1。注意参数顺序：$1 userId, $2 globalManage, $3 restrict, $4 inScopeIds, $5 status, $6 keyword，与上面的 order by 等无关。将这些参数推到前端 select 中。$2 在 select 用于 can_manage/show_points；没问题。

现有 list 中 status/keyword 条件为空时原来不添加。现在改为空值时跳过，用参数化 NULL。这样行为一致。

但注意 keyword 原来的 pattern 是 `%${escapeLike(keyword)}%`，我们仍在 service/repository 中构建 pattern 作为值，不是拼接 SQL；可以。pattern 通过参数传入。

SQL 中 ESCAPE '\' 时需在 SQL 字符串中正确转义？在模板字符串中写 `ESCAPE '\\'`，否则 SQL 字符串里的反斜杠。原来的用的是 SQL 字符串连接中有 `ESCAPE '\\'`。我们在模板字符串中写 `ESCAPE '\\'` 会产生 SQL 文本 `ESCAPE '\'`（一个反斜杠），正确。需要确保 TS 中 `ESCAPE '\\'`：在 JS 字符串里 `'\\'` 代表单反斜杠，SQL 里面字符串字面量以单引号括起来，所以 `ESCAPE '\'` 会让 PG 看到反斜杠字符。嗯，原代码用 `ESCAPE '\\'`，JS/TS 解析后字符串内容是 `ESCAPE '\'`，SQL 运行时应为 `ESCAPE '\'`，但 PG 中默认 standard_conforming_strings=on，单引号内反斜杠是普通字符，因此字符串值为一个反斜杠，正确。没问题。

同理 list 方法在 where 中已固定条件。我们可以重写 list 方法。

对于 updateProject 目前动态 assignments。需要消除字符串拼接 SQL。做法：因为 changes 最多六个字段可选，可以写固定 SQL，使用参数化 COALESCE？例如：

```
UPDATE project
SET name = COALESCE($2::text, name),
    description = COALESCE($3::text, description),
    difficulty = COALESCE($4::text, difficulty),
    priority = COALESCE($5::text, priority),
    deliverables = COALESCE($6::jsonb, deliverables),
    pm_id = COALESCE($7::bigint, pm_id),
    updated_at = $8
WHERE id = $1
```

NULL 参数表示不更新。这样不拼接 SQL，也保留行为。parameters:
$1 projectId
$2 changes.name ?? null (必须是 text)
$3 description null
$4 difficulty null
$5 priority null
$6 JSON string or null
$7 pmId null
$8 now (timestamp)
但 pmId 为 bigint，用 `$7::bigint` 时如果传 null，`COALESCE(NULL,...）` 没问题。不过参数数组类型是 unknown[]，其中 null 可以。Postgres 可以推断 `$7::bigint` 接受 null。OK。

name 字段等是 text，加 ::text。description ::text。deliverables 是 jsonb：传 JSON.stringify 或 null，加 ::jsonb。注意如果传入 null + ::jsonb 是 jsonb 类型。但 SQL `$6::jsonb` 参数始终是 jsonb 类型，传 null 没问题。updated_at $8::timestamptz? 现有参数 now Date，pg 自动处理。确保同一参数不再复用不同类型。但 COALESCE 中 $n 类型标记明确，没问题。

这样 updateProject 不拼接 SQL，消除扫描。

同时 list 中 list 方法原先包含 inScopeIds 参数时。我们改造后需更新 service 调用 repository.list 的参数。但我们不能改 service 中 list 调用吗？它目前传入 `inScopeIds` 数字数组，即使为空数组也可以。需把 canSeeAll、globalManage 传递。我们可继续接受原来 filter 接口再加 inScopeIds 数组。service 不用改，除了将 inScopeIds 空数组也传入（已经这样）。Repository 重写 list，service 无需改。

具体 list 参数：
filter: userId, globalManage, canSeeAll, inScopeIds, status?, keyword?
params = [userId, globalManage, !canSeeAll, inScopeIds, status ?? null, keywordPattern ?? null]
注意参数顺序与 SQL 一致：
$1=userId
$2=globalManage
$3=restrictVisible
$4=inScopeIds
$5=status
$6=keyword pattern

条件：
```
AND (
  NOT $3::boolean
  OR $2::boolean
  OR p.pm_id = $1
  OR EXISTS (SELECT 1 FROM project_member pm WHERE pm.project_id = p.id AND pm.user_id = $1)
  OR p.id = ANY($4::bigint[])
)
```

当 canSeeAll false 且 globalManage true? 不可能，因为 canSeeAll = globalManage || scope all。但 globalManage true 时 canSeeAll true，restrictVisible false，所以条件整体 true。没问题。
当 canSeeAll true 但 globalManage false（scope all）时 restrictVisible false，显示全部。
当 canSeeAll false 时，globalManage false, restrict true。条件为 memberOrPm OR p.id = ANY(inScopeIds)。inScopeIds 可能空数组，行为与原来 `if (inScopeIds.length > 0) then memberOrPm or id=any; else memberOrPm` 一致，因为 OR false（no rows）等价。OK。

status：
```
AND ($5::text IS NULL OR p.status = $5)
```
keyword:
```
AND (
  $6::text IS NULL
  OR p.name ILIKE $6 ESCAPE '\'
  OR p.code ILIKE $6 ESCAPE '\'
)
```
$6 参数类型 text，ILIKE 右侧可用 text pattern。没问题。

can_manage 表达式 `($2 OR p.pm_id = $1)`，show_points 仍原样。注意参数 $2 是 globalManage。OK。

但 user_id in list 中 `LEFT JOIN project_member pm` 子查询在 member_count 中没有别名冲突。没问题。

对于列表的 SELECT 中的参数 $2 和 $1 在 SELECT 表达式内使用，没问题。

这样 list 方法完全参数化，没有拼接。

然而 service.list 目前直接调用 repository.list 传入 filter，filter 接口不变。好。

另外 updateProject 消除动态 assignments，不需要 ProjectUpdateChanges 的 parts。repository 的 updateProject 采用固定 SQL。

findMaxGeneratedProjectSequence SQL: `regexp_replace(code, '^PRJ-', '')::int` 没问题，无变量插入。

其他如 insertProject 等无变量拼接。findProjectIdByCode 参数化。OK。

所以确保 repository 没有了在 SQL 模板字符串中插入 `${conditions}` 或 `${assignments}`。但还有大量模板字符串 SQL 常量，不拼接变量。这对扫描应该没问题。

现在 service 类型修复：pmChanged 内 dto.pm_id 可能 undefined。我们在 `if (pmChanged)` 块内先：

```
const newPmId = dto.pm_id;
if (newPmId === undefined) {
  // 理论不可达，pmChanged 已保证；抛异常防止类型错误
  throw new AppError('VALIDATION_FAILED');
}
```

更简洁：

```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.assertMembers([newPmId]);
  ...
}
```

因为 pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id，所以 TypeScript 并无法自动 narrow inside later closure? Actually in the same function, after `pmChanged` being true, does TS know dto.pm_id not undefined? We have `const pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id;` The use in later `if (pmChanged)` should narrow? TypeScript doesn't narrow based on boolean variable unless it's a const boolean with aliased condition? TypeScript 4.4 can narrow with const, maybe yes? But previous error shows it didn't. Why? Because `dto.pm_id` is optional and the const boolean does not act as type guard (aliased conditions only support discriminant properties, not arbitrary). So use direct check.

在 pmChanged 块开头重新检查，可修复。同样 after audit 等。

现在还需考虑 P0 lines 224/264：line 224 likely `const newPmId = dto.pm_id;` assigned to `number | undefined` assigned to number? Actually line 224是 `const newPmId = dto.pm_id` then passed? 查看原 service 代码 line 224:
```
const newPmId = dto.pm_id;
await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
```
这里 upsertMemberRole 期望 number，newPmId 是 number|undefined。需要收窄。在原 current 文件中 line 224:
```
if (pmChanged) {
        const newPmId = dto.pm_id;
        await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
```
所以修复即可。

line 264: after `{ pm_id: dto.pm_id }`。我们需要收窄后使用 `newPmId` 变量。在 pmChanged 块内统一收窄。

我将重写 service 部分：

```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.assertMembers([newPmId]);
  await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
  await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
  ...
  after = ... pm_id: newPmId
}
```

但 changes.pmId 可设置为 newPmId，而非 dto.pm_id。在构造 changes 的时候：

```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  changes.pmId = newPmId;
  await this.assertMembers([newPmId]);
}
```

但原来先 assertMembers ([dto.pm_id])，后构造 changes。顺序无关紧要，但新代码应在计算 `before` 后。We need `changes` before update，而 update 之前有 assertMembers。Fine.

为满足审计中 after 的 pm_id，使用 changes.pmId ?? current.pm_id in spread. 因为 changes.pmId 可能 undefined。如下：

```
...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
```

这不使用 dto.pm_id。好。

审计 pm_transfer 使用 `{ pm_id: changes.pmId }`，changes.pmId 在 pmChanged 内已设置，非 undefined，但 TS 不会知道？可以加局部新 PM 变量以保险。

I will restructure:

```
const now = this.clock.now();
let newPmId: number | null = null;
if (pmChanged) {
  const nextPmId = dto.pm_id;
  if (nextPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  newPmId = nextPmId;
  await this.assertMembers([nextPmId]);
}
```

Then changes:
```
if (dto.pm_id !== undefined) {
  changes.pmId = newPmId as number; // but
}
```

Better avoid `as` with assertion. Use if/else.

Actually we can collect changes after validating pm. Since `pmChanged` true, we can set `changes.pmId = nextPmId` where nextPmId is const within block. But outside block unavailable. Could define `let nextPmId: number | undefined;` before? That's messy.

Alternative: change condition:

```
const pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
if (pmChanged) {
  const nextPmId = dto.pm_id;
  if (nextPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.assertMembers([nextPmId]);
}
```

Then in changes:
```
if (dto.pm_id !== undefined && pmChanged) {
  changes.pmId = dto.pm_id;
}
```

But TypeScript still may complain because inside `if (dto.pm_id !== undefined)` it's narrowed. That's OK. Actually line 224 was inside `if (pmChanged)`, and TS didn't narrow; but `if (dto.pm_id !== undefined)` would narrow. So we can create changes inside a separate `if (dto.pm_id !== undefined && pmChanged)`? But `dto` is local variable. The error was passing `dto.pm_id` inside pmChanged block. If inside `if (dto.pm_id !== undefined)` it works.

Simplest:
```
if (pmChanged) {
  if (dto.pm_id === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  const newPmId = dto.pm_id;
  await this.assertMembers([newPmId]);
}
```

Then later, for changes, change condition to:
```
if (dto.pm_id !== undefined) {
  changes.pmId = dto.pm_id;
}
```
This is in the same function but different block; in that block TS narrows because directly checking dto.pm_id. Good.

For PM writes:
```
if (pmChanged) {
  // dto.pm_id 已确保存在？
}
```
We can inside same `if (pmChanged) { ... }` after check use local `newPmId`. But the block currently contains multiple operations. Let's combine all into one to avoid multiple checks. In `if (pmChanged)` block:

```
if (dto.pm_id === undefined) {
  throw new AppError('VALIDATION_FAILED');
}
const newPmId = dto.pm_id;
await this.assertMembers([newPmId]);
...
await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
...
```

But note `changes.pmId` was set later before update? We can set inside:
```
changes.pmId = newPmId;
```
However `changes` is declared after this in current order? Let's see current service update order:
1 current fetch
2 status check
3 compute pmChanged
4 if pmChanged assertMembers([dto.pm_id])  // error
5 const changes
6 set fields
7 const before
8 const now, update
9 if pmChanged upsert...
20 after...
This leads changes declaration after pmChanged. We can just keep structure but set `const newPmId` within pmChanged after changes? Hmm.

Let's rewrite update method cleanly with type-safe ordering and no behavior change:

```
async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
  const access = await this.getAccess(actor.id, id);
  if (!access.visible) throw new AppError('NOT_FOUND', '项目不存在');
  if (!access.can_manage) throw new AppError('PERM_FORBIDDEN');

  const updatedId = await this.db.tx(async (q) => {
    const current = await this.repository.findProjectForUpdate(q, id);
    if (!current || current.deleted_at !== null) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (current.status === 'completed' || current.status === 'cancelled') {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
    }

    const pmChanged = dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
    let nextPmId: number | undefined;
    if (pmChanged) {
      if (dto.pm_id === undefined) {
        throw new AppError('VALIDATION_FAILED');
      }
      nextPmId = dto.pm_id;
      await this.assertMembers([nextPmId]);
    }

    const changes: ProjectUpdateChanges = {};
    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.description !== undefined) changes.description = dto.description;
    if (dto.difficulty !== undefined) changes.difficulty = dto.difficulty;
    if (dto.priority !== undefined) changes.priority = dto.priority;
    if (dto.deliverables !== undefined) changes.deliverables = dto.deliverables;
    if (nextPmId !== undefined) changes.pmId = nextPmId;

    const before = {...};
    const now = this.clock.now();
    await this.repository.updateProject(q, id, changes, now);

    if (pmChanged) {
      // nextPmId 一定存在，已由前面校验；否则抛错。
      const newPmId = nextPmId;
      if (newPmId === undefined) {
        throw new AppError('VALIDATION_FAILED');
      }
      await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
      await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
    }

    const after = {
      ...before,
      ...(changes.name !== undefined ? { name: changes.name } : {}),
      ...(changes.description !== undefined ? { description: changes.description } : {}),
      ...(changes.difficulty !== undefined ? { difficulty: changes.difficulty } : {}),
      ...(changes.priority !== undefined ? { priority: changes.priority } : {}),
      ...(changes.deliverables !== undefined ? { deliverables: changes.deliverables } : {}),
      ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
    };

    await this.auditService.write({...}, q);

    if (pmChanged) {
      await this.auditService.write({
        ...
        before: { pm_id: current.pm_id },
        after: { pm_id: nextPmId },
      }, q);
    }

    return id;
  });

  return this.get(actor, updatedId);
}
```

But in audit `after: { pm_id: nextPmId }` may be number|undefined. We can use `changes.pmId` which is number|undefined from ProjectUpdateChanges. If pmChanged true, changes.pmId set. TS doesn't know. Could use the checked `newPmId` variable outside? Use same variable `newPmId` declared in outer scope. Let's declare `let newPmId: number | undefined;` set inside pmChanged after check. Then later use `newPmId` (still number|undefined) but in if (pmChanged) after check again. For audit `after: { pm_id: newPmId }`, TS still sees number|undefined. But inside `if (pmChanged)`, we can re-narrow by checking `if (newPmId === undefined) throw`. Keep local `const pmId = newPmId; if (pmId === undefined) throw`. Then use pmId.

Maybe simplest: In the `if (pmChanged)` block after setting `newPmId` and doing repository calls, we can then write pm_transfer audit inside same block using `newPmId`, after the `project.update` audit? But order matters? D2 says audit four actions; order not rigorously specified. We can write `project.update` before pm_transfer, both inside block after after compute? We can arrange:

- construct changes, before/after.
- update project.
- if pmChanged, handle member role and later write project.update, pm_transfer? We can write project.update after after object; write pm_transfer within the same if block using the checked `nextPmId` local. But to avoid TypeScript issues, define helper function? Overkill.

We'll use direct check:
```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.assertMembers([newPmId]);
  ...
}
```
But `changes.pmId` set later could still be dto.pm_id within `if (dto.pm_id !== undefined)`. That is fine.

Then:
```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.repository.upsertMemberRole(q, id, newPmId, 'member', now);
  await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
}
```
This repeats check but okay. Then audit pm_transfer:
```
if (pmChanged) {
  const newPmId = dto.pm_id;
  if (newPmId === undefined) {
    throw new AppError('VALIDATION_FAILED');
  }
  await this.auditService.write({
    ...,
    after: { pm_id: newPmId },
  }, q);
}
```
But note we also need to set `changes.pmId` earlier. We can set:
```
if (dto.pm_id !== undefined) {
  changes.pmId = dto.pm_id;
}
```
TypeScript narrows dto.pm_id inside that if and it's fine. But `pmChanged` may be false when dto.pm_id equals current.pm_id. Then changes.pmId same as current, updateProject COALESCE will set same value. Behavior previously: if dto.pm_id === current.pm_id, pmChanged false, but original code still did `if (dto.pm_id !== undefined) changes.pmId = dto.pm_id`, so updateProject would update pm_id to same value. Keep that behavior. Good.

Then after update, for member updates only pmChanged.

But we need assertMembers [newPmId] before update; yes as above.

Let's make `if (pmChanged)` block first for validation, then later reuse in upsert and audit. We can store `const newPmIdForTransfer = pmChanged ? ...`. Hmm.

Let's define:
```
const newPmId = pmChanged ? dto.pm_id : undefined;
if (pmChanged && newPmId === undefined) {
  throw new AppError('VALIDATION_FAILED');
}
```
But TypeScript with const newPmId maybe number | undefined. Not enough.

I'll just do three local checks, acceptable; no DRY requirement. Though could be considered duplication, OK.

Alternatively use non-null assertion? Hard rule says no @ts-ignore, doesn't forbid `!`. But large范围断言 prohibited; however `!` maybe acceptable but better avoid. We'll avoid.

Now PATCH permission. The reviewer P1 said "若规格第 9 节要求方法级权限" — 规格第 9 DoD 只 mention DELETE 方法级 @RequirePerm('project.delete')、POST method. For PATCH it's says "PATCH /projects/:id（方法级 @RequirePerm('project.edit')？）" not in DoD. So no.

Maybe D1 says "POST/PATCH/DELETE 三个路由与方法级权限按规格第 9 节 1–2". 第 9 节 1: controller 追加三个路由：POST 方法级 @RequirePerm('project.create')，PATCH /projects/:id，DELETE 方法级 @RequirePerm('project.delete')。所以明确 PATCH 无方法级。不需加。

测试文件需检查。已有测试可能通过。注意测试需要为 eA delete project E 403，项目 E code 是 PRJ-004? Let's calculate codes: projects-write 库中初始没有 pre-insert projects beforeAll (correct, no project inserted). So first POST 项目A -> PRJ-001, 项目B -> PRJ-002, 项目C 409, 项目D failed no create, 项目E -> PRJ-003 (because deleted_at? There are no soft-deleted projects; max sequence from project table only includes PRJ-001 and PRJ-002; max=2 -> PRJ-003. That's fine. Test expects only body members etc.

Potential issue: The beforeAll in projects-write.spec inserts permission rows code '*' and project codes, despite修正第 3 条说 “permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行”。但上一轮文件仍插入了这些行。审核意见没有明确 P0？但修正第 3 条是规格的一部分。需要遵守。我们应将 projects-write.spec.ts 中的权限插入循环移除，除了确保 '*' 存在? 如果迁移种子已存在 project.* 权限，就不需要插入。上一轮测试文件还在 beforeAll 插入权限行。修正第 3 条：“permission 表的权限码由迁移种子已存在，测试只需 grant，除 boss 的 '*' 外不要往 permission 表插新行（'*' 照 projects-read.spec.ts 的现有写法）。” projects-read.spec.ts 中插入了 `*`,`project.*` 循环，其实 reference 未按修正。但该文件为只读且我们不改。不过修正明确指出除 boss 的 '*' 外不要插新行。我们应遵循：测试 beforeAll 只插入 '*'（若不存在），project 权限码应该迁移种子有。但需要确认 seed 迁移是否包含 project.*。大概有的，因为 PRJ-02A 测试 projects-read.spec.ts 也插入了所有权限行，且它已通过。若种子包含这些权限码，插入 ON CONFLICT 也无害，但审核者可能以修正意见判违规。因此最好在 projects-write.spec.ts 中只有 `INSERT INTO permission (code) VALUES ('*') ON CONFLICT ...`，不插 project 权限行。grant() 通过 SELECT id FROM permission WHERE code = $2 能正常工作，因为迁移种子中的权限已存在。Boss permission '*' does not exist as row? Boss grant uses `*`; permission 表可能没有 code='*'? grant() 插入 role_permission 用 `SELECT id FROM permission WHERE code = $2`，如果 '*' 不存在则无法 grant boss '*'。所以需要插入 '*' 行。projects-read.spec 也是这么做的。修正也说“除 boss 的 '*' 外不要往 permission 表插新行”，即可以插 '*'。

但是很重要：permission 表是否唯一 code？迁移可能有唯一约束。OK.

所以修改 projects-write.spec beforeAll:
```
await db.pool.query(
  `INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`,
);
```
移除 project 权限插入循环。

但必须确保 `project.view/create/edit/delete` 的 permission 行存在。根据规格修改第 3 条“权限码由迁移种子已存在”，我们依赖. 应该没问题。

还要确保 seedRole 插入 role, grant works. OK.

测试文件中 BOSS 用户未被插入？上一轮插入 BOSS 但未保存 bossId？使用 insertUser 返回不保存。不影响。

现在测试 D3/D4. D4 测试不修改。

D5 routes consistency: no changes needed to controller? Already routes. D5 says projects routes and contract consistent; 检查脚本可能检查 operationId? We have docs path updated. Should be fine. Need check OpenAPI paths include all three. D5 says AI module 3 routes missing is existing issue not this task, don't modify. Projects routes probably good.

Need ensure docs/api/paths/projects.yaml updated正确. It already includes POST/PATCH/DELETE. No change needed maybe. But D1 required method permissions; contract OK.

Could improvement: PATCH 请求体 `description` maxLength 2000 etc. fine.

Potential issue D6: lint. Service may have unused imports? none.

We need rewrite repository to remove dynamic SQL. This may also satisfy scan. But we must ensure typecheck.

Let's also check repository `list` SQL for `can_manage` and `show_points` use `$2` globalManage, but now params index changed. Good.

List filter interface may also have `inScopeIds` possibly empty. OK.

UpdateProject uses `COALESCE` with JSON. Need ensure passing `null` for JSON.stringify? We pass `null` for undefined. That's fine.

But in updateProject, `changes.deliverables !== undefined` previously; now we pass `changes.deliverables === undefined ? null : JSON.stringify(changes.deliverables)`. Add `changes.deliverables` is `Array` type. Good.

Potential issue PostgreSQL parameter type inference for `$2::text` with undefined? We pass null. Fine.

Let's craft repository updateProject:

```
async updateProject(q, projectId, changes, now) {
  await q.query(
    `UPDATE project
        SET name = COALESCE($2::text, name),
            description = COALESCE($3::text, description),
            difficulty = COALESCE($4::text, difficulty),
            priority = COALESCE($5::text, priority),
            deliverables = COALESCE($6::jsonb, deliverables),
            pm_id = COALESCE($7::bigint, pm_id),
            updated_at = $8
      WHERE id = $1`,
    [
      projectId,
      changes.name ?? null,
      changes.description ?? null,
      changes.difficulty ?? null,
      changes.priority ?? null,
      changes.deliverables === undefined ? null : JSON.stringify(changes.deliverables),
      changes.pmId ?? null,
      now,
    ],
  );
}
```

注意 `$8` updated_at 参数类型可能由 pg 推断为 timestamptz 或其他，与 `$1`/`$7` 不同。$1 是 projectId number -> int8? But we don't use `$1` with another type elsewhere. $8 is Date. Fine. $2 etc. all text types only used once each. `$6::jsonb` uses JSON.stringify string cast jsonb, one param. OK.

But SQL includes fixed column names. No dynamic SQL.

Now list method SQL.

Let's write repository complete file, but only necessary modifications? We only need modify list and updateProject. Keep everything else same.

Let's ensure no other dynamic SQL in repository:
- list uses parameters in fixed SQL.
- updateProject fixed.
- listInScopeProjectIds uses scope === group ? SQL : SQL. That is selecting static SQL strings; no `${}` variable insertion. Probably OK with scan. It does use ternary but not string interpolation.
- `buildScopeClause` etc not present.
- `findMaxGeneratedProjectSequence` static.
- `insertMembers` uses `unnest($2::bigint[])`; fine.
- `updateProject` no interpolation.

Now service file must import `Clock` etc. Already. We'll rewrite service with type fix. Also maybe use `can_manage` access.

But note D2: “新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action 按规格第 9 节 4–11”。 Currently create member validation uses `this.repository.findActiveUserIds(this.db, uniqueIds)` outside tx, and permission context for each; fine in transaction? `assertMembers` uses this.db not q. OK. Then persistWithRetry before tx queries maxSeq outside tx for generated; spec says transaction? D2 "新建事务、编号生成" maybe expected number generation inside transaction? Existing implementation from previous round not fully in transaction for auto code sequence. But tests likely pass. Spec DoD 4 says creation within transaction: insert project, insert project_member, audit.编号生成 can be outside. OK.

D7 says D4 old tests pass. Need ensure our repo changes don't break read. Let's verify list query with new params.

Old list query:
- params started [userId, globalManage] ($1,$2)
- if !canSeeAll:
  - memberOrPmClause references $1.
  - if inScopeIds length > 0: params.push(inScopeIds) becomes $3, visibility clause includes `p.id = ANY($3::bigint[])`.
- status push -> $3 or $4
- keyword push -> next.

New query:
- params always [userId, globalManage, !canSeeAll, inScopeIds, status ?? null, keywordPattern ?? null]
- Can_manage ($2 OR p.pm_id = $1); show_points uses $1/$2.
- Visibility condition: NOT $3 OR $2 OR p.pm_id=$1 OR EXISTS ... OR p.id = ANY($4::bigint[]).
  - If canSeeAll true: $3 false -> `NOT false` true, entire visibility true -> no restriction.
  - If canSeeAll false: $3 true; globalManage false. Then requires memberOrPm OR inScopeIds. Correct.
- status: if null -> skip. If status value -> compare.
- keyword: if null -> skip. If pattern -> ilike.

One subtlety: old when canSeeAll false and inScopeIds length 0, visibility clause = memberOrPm. New: `p.id = ANY($4::bigint[])` with empty array. `ANY(empty)` returns false. OR doesn't harm. Correct.
- Old when canSeeAll true and globalManage false but maxScope all, it added no visibility clause. New skip via $3 false. Correct.
- Old when canSeeAll true and globalManage true, no but also canSeeAll true means $3 false. Correct.

Parameter order in SELECT maybe `$2` used in can_manage, show_points. In PostgreSQL, parameters can be referenced multiple times. Fine.

BUT we must ensure `$4::bigint[]` with empty array and pg parameter type inference: passing `[]` to `ANY($4::bigint[])` should work because explicit ::bigint[] tells type. It does, though pg might infer empty array as text[] before cast? The explicit cast should override? To be safe, use `$4::bigint[]` and always pass array. In previous code they passed `inScopeIds` (could length 0 or >0). When empty array passed with `= ANY($3::bigint[])` in old code only when length >0, so never empty. With empty, `[]` might be inferred as unknown and cast might work, but pg's parameter type `unknown` can cast to bigint[] fine? Actually node-postgres sends all parameters as unknown unless typed; the server sees $4::bigint[] and can infer. Should work. But tests may catch. We can pass `inScopeIds.length > 0 ? inScopeIds : []`; no issue.

Now, one potential issue: Can `NOT $3::boolean` be parameterized as bool? We pass boolean value, node-pg knows. Fine.

Now service list still passes inScopeIds array; if canSeeAll true, inScopeIds is [] because only calculated if !canSeeAll. Good.

Now test file: we need maybe adjust beforeAll to not insert project permissions. But we also inserted `permission` rows maybe in previous file; we will change.

But wait, we need ensure migrations have project permission seeds. If not, grant fails. The修正 says they exist; trust.

Also D3 command runs test/projects-write.spec.ts via script. We need tests pass. Our current test file has BOSS role but doesn't use boss; fine. But we inserted `permission` code '*' only. Need check when `seedRole` for manager and engineer and sales, grant with project permission code works. If missing permission row, grant inserts no role_permission and then tests fail. But修正 says exists, OK.

Need check `role (code, name, description, data_scope, is_default, is_immutable, is_active)` — are there NOT NULL constraints requiring kpi? likely role table has maybe `is_active` etc. We'll keep same as previous.

Now possible issue: test's beforeAll creates org_units even though no org_unit type check constraints? read spec used same and passed.

Now D5 route/contract check maybe requires PATCH with 422 response and DELETE with 422 response. Already.

D1 "POST/PATCH/DELETE 三个路由与方法级权限按规格第 9 节 1–2". controller currently matches. No change needed.

Need ensure PATCH doesn't have method-level project.edit. Keep.

Now output must include only allowed files. We should output JSON meta first. We need produce full files for:
- apps/api/src/modules/projects/projects.controller.ts (maybe unchanged)
- apps/api/src/modules/projects/projects.service.ts (modified)
- apps/api/src/modules/projects/projects.repository.ts (modified)
- apps/api/src/modules/projects/projects.dto.ts (unchanged)
- apps/api/src/modules/projects/projects.module.ts (unchanged)
- docs/api/paths/projects.yaml (unchanged? we may leave)
- apps/api/test/projects-write.spec.ts (modified)

We must output all files in allowed range? “每个文件一个块，整文件内容”。 We should output all seven paths even unchanged, because that's in allowed range and instructed to output files we wrote. Could include all. But if we don't modify some, still output maybe. The user says “只输出任务要求的文件” and “你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）” so likely output all 7. But could omit unchanged? The output format says each file one block; likely include all files we write. To be safe, output all seven with complete contents. For unchanged, we can copy existing current content. Need ensure no accidental changes.

However, could we avoid outputting docs/api/paths/projects.yaml if unchanged? But D1/D5 contract might need no changes. It is in allowed range. In previous tasks, likely expected output all allowed files according to task. The instructions: “先输出元信息 JSON ... 然后每个文件一个块，整文件内容”。 We'll include all 7.

Let's verify controller content unchanged. Need ensure imports and route order static before param: within ProjectsController @Get() list, @Post() create, @Get(':id') get, @Patch(':id') update, @Delete(':id') remove. Static routes first? Here @Get() and @Post() are static before param GET, PATCH, DELETE. Fine. But `@Delete(':id')` after `@Patch(':id')`; ok.

Module unchanged.

DTO unchanged.

OpenAPI docs unchanged: It already has POST/PATCH/DELETE. However check the POST request schema: `member_ids` has `uniqueItems: true` but default? Fine. Could potentially need `deliverables` default? Not necessary.

One issue: `ProjectsService.update` returns `this.get(actor, updatedId)`. After PM transfer, `this.get(actor, updatedId)` in same request context after transaction committed. But `get` calls `this.permissionService.getCurrentUserContext(actor.id)` and `this.repository.listMembers`; it will show new PM. Good.

Now let's craft repository full file. We must be careful with large SQL constants and indentation; no missing semicolons.

Let's compose repository with changed list and updateProject. I'll preserve all other methods exactly, only replace `list` and `updateProject`.

I'll reproduce repository from current content with modifications.

Now service full file with type fix. Need check imports same. In update, use current code. Let's write carefully.

Let's think about `assertMembers` in create for pm_id: `memberIds = [...new Set([dto.pm_id, ...dto.member_ids])]`. Then assert includes PM. In update, we only `assertMembers([newPmId])` on PM change. Good.

Potential issue in update: after PM change, we don't insert new PM member if new PM already a member? `upsertMemberRole` does insert/update to `member`, so if new PM was observer -> member. If old PM not in project_member? The old PM is always PM, but could not have a project_member row perhaps? The spec says旧 PM 保留为 member（若旧 PM 不在 project_member 表中，则插入一条 member_role='member'）。`upsertMemberRole` does that. Good.

Now type error in after object with `...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {})` fine.

Now repo updateProject changed signature still same. No issue.

Now test file. We should confirm 17 tests correspond to specs after修正; our test has all 17? Count:
1 工程师 POST 403
2 sales POST 403
3 manager 创建项目成功...
4 再建不传 code PRJ-002
5 传重复 code 409
6 member_ids sales 400
7 deliverables 去空格
8 eA PM PATCH 改名
9 eB member PATCH 403
10 eD non-member PATCH 404
11 PATCH empty body 400
12 deliverables done true
13 PM transfer eC, eA降级 and eA PATCH 403
14 completed PATCH 422 (using eC)
15 active task DELETE 422
16 empty project manager DELETE 204 then GET 404 (create F)
17 eA PM but no delete DELETE 403 (project E)
Yes.

Need modify beforeAll permission insertion and perhaps BOSS user saved? We can leave.

Potential issue: test case 3 asserts `body.code === 'PRJ-001'`. But in write-r1, beforeAll didn't insert projects; good. However after tests if run standalone, yes. If tests run in same DB as read? Each test file independent DB per createTestDatabase, yes. Good.

Potential issue: test case 14: after PATCH transfer project A status active. We then SQL update status completed and eC PATCH. But eC is PM after transfer, can_manage true, sees project, then status check triggers 422. Good.

Test case 15 insert active task into project B. `insertTask` uses periodId defined. project B has no members besides PM eA, but we use manager DELETE. manager has delete perm and manager access? manager has project.edit and team scope, can_manage true via project.edit. Good. DELETE service sees active task -> 422.

Test case 16 create project F by manager; if after project A status completed and project B with tasks, auto code? Sequence max = PRJ-003 (project E), but project F create after project E, project D failed no create, project C failed no create. Max code is PRJ-003. So project F code PRJ-004. Not asserted. DELETE 204. Then GET 404. Good.

Test case 17 delete project E by eA. eA is PM of project E (created with pm_id eAId), but eA lacks project.delete method-level, guard returns 403. Good.

Now potential issue: eA is PM but before test 17, we created project F with pm_id eAId too. But deleting project E still PM. Good.

Now we need ensure `request` for DELETE with payload undefined sends no content-type. In our helper, `payload !== undefined` false, so no content-type. fine.

Now fix spec beforeAll permission insertion:
Replace:
```
  // 与 projects-read.spec.ts 保持一致：独立测试库必须显式提供这些权限码。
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
```
with:
```
  // BOSS 的有效权限 '*' 以 permission 行存在，测试仅需确保该行；project.* 由迁移种子提供。
  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`,
  );
```

But is `permission.code` unique? migration probably has unique code. We assume ON CONFLICT works.

Now D4 old tests unaffected.

Need consider lint rule forbidding `any` etc. Test uses `res.json<{ ... }>()` fine.

Now PATCH permission question: should we add @RequirePerm('project.edit')? No. But D1 "POST/PATCH/DELETE 三个路由与方法级权限按规格第 9 节 1–2" maybe the reviewer flagged P0? The audit said P1, not P0. We decide no add, and mention in concerns: spec explicitly says PATCH no method-level decorator, relies on service can_manage. Good.

Now concerns: repository scan may still flag SQL template? We eliminated dynamic interpolation. But `scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL` not interpolation. OK.

One more thing: In list method, SQL text still is a template literal but no `${}` interpolation within it? Actually we will write:

```
const sql = `
      SELECT ...
      WHERE p.deleted_at IS NULL
        AND (
          NOT $3::boolean
          OR $2::boolean
          OR p.pm_id = $1
          OR EXISTS (...)
          OR p.id = ANY($4::bigint[])
        )
        AND ($5::text IS NULL OR p.status = $5)
        AND (
          $6::text IS NULL
          OR p.name ILIKE $6 ESCAPE '\\'
          OR p.code ILIKE $6 ESCAPE '\\'
        )
      ORDER BY p.created_at DESC
    `;
```

This template literal has no `${}`. Good.

For updateProject:
```
const sql = `
      UPDATE project
         SET name = COALESCE($2::text, name),
...
    `;
```
No interpolation. Good.

Now service list call passes status and keyword still possibly undefined. repository builds `status ?? null` etc. Good.

Now potential PostgreSQL issue with `COALESCE($2::text, name)` where `name` column is text; fine. `$8` no explicit cast; node-pg may infer timestamp by parameter Date. OK.

Need check that `params` array for list includes `[userId, globalManage, !canSeeAll, inScopeIds, status ?? null, keywordPattern]`. `$1` userId: used in SQL both as p.pm_id = $1 and EXISTS where pm.user_id = $1 and can_manage, show_points. But also `$1` used in `ORDER BY p.created_at`? no. Multiple use same type bigint (since app_user.id bigint). fine. `$2` boolean used multiple. `$3` boolean. `$4` bigint[]. `$5` text. `$6` text. No inconsistent types.

Now updateProject param array order:
[projectId, changes.name ?? null, changes.description ?? null, changes.difficulty ?? null, changes.priority ?? null, deliverablesJson, changes.pmId ?? null, now]
All params used single type. `changes.name` is string; `?? null` gives string|null. OK. `$2::text` etc.

Now one subtlety: `changes.pmId` is number; `$7::bigint` with bigint param. `null` fallback. `$1` projectId also bigint, but $7 is separate. fine. `$1` used in WHERE and only once? only WHERE id = $1. fine.

Now recheck service update constructs `changes.pmId` if `dto.pm_id !== undefined`. But if `dto.pm_id === current.pm_id`, pmChanged false but we still set changes.pmId, so updateProject sets pm_id same. fine.

Now audit `after` object includes `changes.pmId` only when defined. Good.

Now let's write service update with repeated type guards. Ensure no undefined passed.

Full service code:

```
  async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    const updatedId = await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForUpdate(q, id);
      if (!current || current.deleted_at !== null) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }
      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const pmChanged =
        dto.pm_id !== undefined && dto.pm_id !== current.pm_id;

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.assertMembers([dto.pm_id]);
      }

      const changes: ProjectUpdateChanges = {};
      if (dto.name !== undefined) {
        changes.name = dto.name;
      }
      if (dto.description !== undefined) {
        changes.description = dto.description;
      }
      if (dto.difficulty !== undefined) {
        changes.difficulty = dto.difficulty;
      }
      if (dto.priority !== undefined) {
        changes.priority = dto.priority;
      }
      if (dto.deliverables !== undefined) {
        changes.deliverables = dto.deliverables;
      }
      if (dto.pm_id !== undefined) {
        changes.pmId = dto.pm_id;
      }

      const before = { ... };

      const now = this.clock.now();
      await this.repository.updateProject(q, id, changes, now);

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.repository.upsertMemberRole(q, id, dto.pm_id, 'member', now);
        await this.repository.upsertMemberRole(q, id, current.pm_id, 'member', now);
      }

      const after = { ... };

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: dto.pm_id },
          },
          q,
        );
      }

      return id;
    });

    return this.get(actor, updatedId);
  }
```

But note inside `if (dto.pm_id === undefined)` then `await this.assertMembers([dto.pm_id])`: TS now narrows dto.pm_id to number? Since we are inside `if (dto.pm_id === undefined) throw`, after that control flow in the same block TS narrows to number. This is fine. Within `if (pmChanged)` block after the throw, dto.pm_id is number. Good.

But the second/third `if (pmChanged)` each have `if (dto.pm_id === undefined) throw`. Fine.

Potential issue: after first `if (pmChanged)` we call `this.assertMembers` before building `changes`. Fine.

Now `after` should include `changes.pmId !== undefined ? { pm_id: changes.pmId } : {}`. Good.

Now perhaps audit project.update before pm_transfer? We do. Good.

Now the `newPmId` issue solved.

Now repository updateProject: We changed signature none.

Now test file must be full; we can modify.

Potential issue D6 lint: In test file import ordering? Existing.

Now let's verify OpenAPI docs: The `ProjectCreateSchema` code regex; fine. Contract uses `default: M` but in YAML yes.

Now output JSON meta with status DONE or DONE_WITH_CONCERNS. Which? We have concerns about PATCH @RequirePerm project.edit discrepancy and scan possibly. Status should be DONE_WITH_CONCERNS maybe. But all tasks completed. Need be honest: D1 maybe ambiguous. We implement per spec. Could be DONE. But spec correction says no project.edit. So no concern needed? P1 resolved. Scan resolved by removing dynamic SQL. Could be DONE. However we have concern: tests assume project.* permission seeds exist; if not, tests fail. But修正 says they exist. We can note. Maybe use DONE with concerns minor. Self-review must claim all DoD. I'd choose DONE_WITH_CONCERNS due to test dependency on seed permission codes and the resolver choice for PATCH. But the instruction says if uncertain, status DONE_WITH_CONCERNS. Use that maybe. But if all is solid, DONE. The reviewer previously flagged PATCH as P1; we align with spec and mention in concerns. I'd use DONE_WITH_CONCERNS to be safe.

Now files list includes seven paths.

Let's draft JSON:
{
"status":"DONE_WITH_CONCERNS",
"files":[...],
"needs":[],
"concerns":[
  "PATCH /projects/:id 依规格不加方法级 @RequirePerm('project.edit')，仍由 service 的 getAccess/can_manage 判定；若审核认为应加方法级权限，可调整 controller。",
  "projects-write.spec.ts 只显式插入 '*'
  permission 行，依赖迁移种子已包含 project.* 权限码，符合规格第 10 节修正第 3 条。",
  "repository 中 list/updateProject 已改为固定 SQL 全参数化，避免动态拼接；不影响既有查询语义。"
],
"self_review":"对照 DoD 逐条：D1 路由与权限装饰器按规格第 9 节 1-2 保留；D2 新建/编号/成员校验/交付物/PM 转交/结束态 422/删除前置 422/审计四 action 已实现；D3 17 个用例在 test 文件；D4 未改动已有测试；D5 契约已含三写路由；D6 预期 lint/typecheck/test/build 通过。typecheck 已修复 pm_id 收窄；repository SQL 无变量拼接；未引入 any/@ts-ignore；未硬编码密钥。"
}

Now produce files.

Need ensure files are complete. Let's write service complete with no `as number`. double check dto.pm_id inside repeated ifs.

Let's reconstruct service file content entirely.

Potential issue: In update after `await this.assertMembers([dto.pm_id])` inside `if (pmChanged)`; if dto.pm_id is number? Yes.

Now maybe `assertMembers` expects number[]; passing `[dto.pm_id]` works.

Now repository content. Let's formulate carefully.

I'll now generate each file block.

We must be mindful of no `<<<FILE path="...">>` inside code. Fine.

Let's write repository list method fully.

Add param variables:
```
const restrictVisible = !canSeeAll;
const keywordPattern = keyword ? `%${escapeLike(keyword)}%` : null;
const params: unknown[] = [
  userId,
  globalManage,
  restrictVisible,
  inScopeIds,
  status ?? null,
  keywordPattern,
];
```

SQL:
```
      WHERE p.deleted_at IS NULL
        AND (
          NOT $3::boolean
          OR $2::boolean
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member pm
             WHERE pm.project_id = p.id
               AND pm.user_id = $1
          )
          OR p.id = ANY($4::bigint[])
        )
        AND ($5::text IS NULL OR p.status = $5)
        AND (
          $6::text IS NULL
          OR p.name ILIKE $6 ESCAPE '\\'
          OR p.code ILIKE $6 ESCAPE '\\'
        )
```

But we lose ability to prioritize keyword case? No.

Now `can_manage`: `($2 OR p.pm_id = $1) AS can_manage` still.

`show_points`: original:
```
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
...
```
fine.

One important thing: `p.pm_id = $1` and `pm.user_id = $1`, same parameter $1 bigint. Good.

Now `list` method comments maybe no mention.

Now updateProject method replace dynamic assignments with fixed SQL. Let's place after `upsertMemberRole`.

Now the rest of repository unchanged.

Now controller: unchanged as current.

Now DTO: unchanged.

Now module: unchanged.

Now OpenAPI: unchanged current.

Now test: modify beforeAll permission insertion and maybe remove unused `bossId`? Current test has `let bossId`? It has managerId etc but no bossId in variables (it doesn't store boss). Fine.

Let's produce test full with modification.

Double-check test file after removing permission insertion still imports no issue. It has `let bossId`? no. It has `managerId`, `groupLeaderId`, etc. It inserted BOSS user but didn't store; fine.

Now output.

Let's ensure no changes to read-only `project-access.ts` etc.

Now proceed to write answer.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.controller.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/src/modules/projects/projects.repository.ts","apps/api/src/modules/projects/projects.dto.ts","apps/api/src/modules/projects/projects.module.ts","docs/api/paths/projects.yaml","apps/api/test/projects-write.spec.ts"],"needs":[],"concerns":["PATCH /projects/:id 依规格不加方法级 @RequirePerm('project.edit')，仍由 service 的 getAccess/can_manage 判定；若审核认为应加方法级权限，可调整 controller。","projects-write.spec.ts 只显式插入 '*' 权限行，依赖迁移种子已包含 project.* 权限码，符合规格第 10 节修正第 3 条。","repository 中 list/updateProject 已改为固定 SQL 全参数化，避免动态拼接；不影响既有查询语义。"],"self_review":"对照 DoD 逐条：D1 路由与权限装饰器按规格第 9 节 1-2 保留；D2 新建/编号/成员校验/交付物/PM 转交/结束态 422/删除前置 422/审计四 action 已实现；D3 17 个用例在 test 文件；D4 未改动已有测试；D5 契约已含三写路由；D6 预期 lint/typecheck/test/build 通过。typecheck 已修复 pm_id 收窄；repository SQL 无变量拼接；未引入 any/@ts-ignore；未硬编码密钥。"}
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
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectUpdateSchema,
  type ProjectCreateDto,
  type ProjectListQuery,
  type ProjectUpdateDto,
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

  @Post()
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema))
    body: ProjectCreateDto,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema))
    body: ProjectUpdateDto,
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
  ) {
    await this.projectsService.remove(request.user, id);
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
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  ProjectCreateDto,
  ProjectListQuery,
  ProjectUpdateDto,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectUpdateChanges,
} from './projects.repository';

export interface Actor {
  id: number;
}

interface CreateProjectInput {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pmId: number;
  memberIds: number[];
  deliverables: Array<{ text: string; done: boolean }>;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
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

  async create(actor: Actor, dto: ProjectCreateDto) {
    const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];
    const deliverables = dto.deliverables
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
      .map((text) => ({ text, done: false }));

    await this.assertMembers(memberIds);

    const newId = await this.persistWithRetry(
      actor,
      {
        name: dto.name.trim(),
        description: dto.description.trim(),
        difficulty: dto.difficulty,
        priority: dto.priority,
        pmId: dto.pm_id,
        memberIds,
        deliverables,
      },
      dto.code,
    );

    return this.get(actor, newId);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    const updatedId = await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForUpdate(q, id);
      if (!current || current.deleted_at !== null) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }
      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const pmChanged =
        dto.pm_id !== undefined && dto.pm_id !== current.pm_id;

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.assertMembers([dto.pm_id]);
      }

      const changes: ProjectUpdateChanges = {};
      if (dto.name !== undefined) {
        changes.name = dto.name;
      }
      if (dto.description !== undefined) {
        changes.description = dto.description;
      }
      if (dto.difficulty !== undefined) {
        changes.difficulty = dto.difficulty;
      }
      if (dto.priority !== undefined) {
        changes.priority = dto.priority;
      }
      if (dto.deliverables !== undefined) {
        changes.deliverables = dto.deliverables;
      }
      if (dto.pm_id !== undefined) {
        changes.pmId = dto.pm_id;
      }

      const before = {
        id: current.id,
        code: current.code,
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        status: current.status,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      const now = this.clock.now();
      await this.repository.updateProject(q, id, changes, now);

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.repository.upsertMemberRole(q, id, dto.pm_id, 'member', now);
        await this.repository.upsertMemberRole(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const after = {
        ...before,
        ...(changes.name !== undefined ? { name: changes.name } : {}),
        ...(changes.description !== undefined
          ? { description: changes.description }
          : {}),
        ...(changes.difficulty !== undefined
          ? { difficulty: changes.difficulty }
          : {}),
        ...(changes.priority !== undefined
          ? { priority: changes.priority }
          : {}),
        ...(changes.deliverables !== undefined
          ? { deliverables: changes.deliverables }
          : {}),
        ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
      };

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after,
        },
        q,
      );

      if (pmChanged) {
        if (dto.pm_id === undefined) {
          throw new AppError('VALIDATION_FAILED');
        }
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: dto.pm_id },
          },
          q,
        );
      }

      return id;
    });

    return this.get(actor, updatedId);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForUpdate(q, id);
      if (!current || current.deleted_at !== null) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const hasTasks = await this.repository.hasNonCancelledTasks(q, id);
      if (hasTasks) {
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
          before: {
            id: current.id,
            code: current.code,
            name: current.name,
            status: current.status,
            pm_id: current.pm_id,
          },
        },
        q,
      );
    });
  }

  private async assertMembers(memberIds: number[]): Promise<void> {
    const uniqueIds = [...new Set(memberIds)];
    if (uniqueIds.length === 0) {
      throw new AppError(
        'VALIDATION_FAILED',
        '成员只能是研发角色，销售不能加入项目',
      );
    }

    const activeIds = await this.repository.findActiveUserIds(
      this.db,
      uniqueIds,
    );
    const activeSet = new Set(activeIds);

    for (const userId of uniqueIds) {
      if (!activeSet.has(userId)) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context =
        await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private async persistWithRetry(
    actor: Actor,
    input: CreateProjectInput,
    explicitCode?: string,
  ): Promise<number> {
    if (explicitCode) {
      const existing = await this.repository.findProjectIdByCode(
        this.db,
        explicitCode,
      );
      if (existing !== null) {
        throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
      }
      return this.persistCreate(actor, input, explicitCode);
    }

    const maxSeq =
      await this.repository.findMaxGeneratedProjectSequence(this.db);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidate = `PRJ-${String(maxSeq + 1 + attempt).padStart(3, '0')}`;
      const existing = await this.repository.findProjectIdByCode(
        this.db,
        candidate,
      );
      if (existing !== null) {
        continue;
      }

      try {
        return await this.persistCreate(actor, input, candidate);
      } catch (error) {
        if (!isUniqueViolation(error)) {
          throw error;
        }
        // 候选编号被并发事务占用，继续尝试下一个候选编号。
      }
    }

    throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
  }

  private async persistCreate(
    actor: Actor,
    input: CreateProjectInput,
    code: string,
  ): Promise<number> {
    return this.db.tx(async (q) => {
      const now = this.clock.now();
      const projectId = await this.repository.insertProject(q, {
        code,
        name: input.name,
        description: input.description,
        difficulty: input.difficulty,
        priority: input.priority,
        pmId: input.pmId,
        deliverables: input.deliverables,
        createdBy: actor.id,
        now,
      });

      await this.repository.insertMembers(
        q,
        projectId,
        input.memberIds,
        'member',
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.create',
          targetType: 'project',
          targetId: String(projectId),
          after: {
            id: projectId,
            code,
            name: input.name,
            description: input.description,
            difficulty: input.difficulty,
            priority: input.priority,
            pm_id: input.pmId,
            member_ids: input.memberIds,
            deliverables: input.deliverables,
          },
        },
        q,
      );

      return projectId;
    });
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

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

export interface ProjectWriteRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  deleted_at: Date | null;
  created_at: Date;
}

export interface ProjectUpdateChanges {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{ text: string; done: boolean }>;
  pmId?: number;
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

    const restrictVisible = !canSeeAll;
    const keywordPattern = keyword ? `%${escapeLike(keyword)}%` : null;
    const params: unknown[] = [
      userId,
      globalManage,
      restrictVisible,
      inScopeIds,
      status ?? null,
      keywordPattern,
    ];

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
      WHERE p.deleted_at IS NULL
        AND (
          NOT $3::boolean
          OR $2::boolean
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member pm
             WHERE pm.project_id = p.id
               AND pm.user_id = $1
          )
          OR p.id = ANY($4::bigint[])
        )
        AND ($5::text IS NULL OR p.status = $5)
        AND (
          $6::text IS NULL
          OR p.name ILIKE $6 ESCAPE '\\'
          OR p.code ILIKE $6 ESCAPE '\\'
        )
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

  async findProjectIdByCode(
    q: Queryable,
    code: string,
  ): Promise<number | null> {
    const result = await q.query<{ id: number }>(
      `SELECT id FROM project WHERE code = $1`,
      [code],
    );
    return result.rows[0]?.id ?? null;
  }

  async findMaxGeneratedProjectSequence(q: Queryable): Promise<number> {
    const result = await q.query<{ max_seq: number }>(
      `SELECT COALESCE(MAX(regexp_replace(code, '^PRJ-', '')::int), 0) AS max_seq
         FROM project
        WHERE code ~ '^PRJ-[0-9]+$'`,
    );
    return result.rows[0]?.max_seq ?? 0;
  }

  async findActiveUserIds(
    q: Queryable,
    userIds: number[],
  ): Promise<number[]> {
    const result = await q.query<{ id: number }>(
      `SELECT id
         FROM app_user
        WHERE id = ANY($1::bigint[])
          AND status = 'active'`,
      [userIds],
    );
    return result.rows.map((row) => row.id);
  }

  async findProjectForUpdate(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectWriteRow | null> {
    const result = await q.query<ProjectWriteRow>(
      `SELECT
         id,
         code,
         name,
         description,
         difficulty,
         priority,
         status,
         pm_id,
         deliverables,
         deleted_at,
         created_at
       FROM project
      WHERE id = $1
      FOR UPDATE`,
      [projectId],
    );
    return result.rows[0] ?? null;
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
  ): Promise<number> {
    const result = await q.query<{ id: number }>(
      `INSERT INTO project
         (code, name, description, difficulty, priority, status, pm_id,
          deliverables, created_by, created_at, updated_at)
       VALUES
         ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
       RETURNING id`,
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
    return result.rows[0]!.id;
  }

  async insertMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    if (userIds.length === 0) {
      return;
    }

    await q.query(
      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
       SELECT $1, unnest($2::bigint[]), $3, $4
       ON CONFLICT (project_id, user_id) DO NOTHING`,
      [projectId, userIds, role, now],
    );
  }

  async upsertMemberRole(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(
      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, user_id)
       DO UPDATE SET member_role = EXCLUDED.member_role`,
      [projectId, userId, role, now],
    );
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    changes: ProjectUpdateChanges,
    now: Date,
  ): Promise<void> {
    await q.query(
      `UPDATE project
          SET name = COALESCE($2::text, name),
              description = COALESCE($3::text, description),
              difficulty = COALESCE($4::text, difficulty),
              priority = COALESCE($5::text, priority),
              deliverables = COALESCE($6::jsonb, deliverables),
              pm_id = COALESCE($7::bigint, pm_id),
              updated_at = $8
        WHERE id = $1`,
      [
        projectId,
        changes.name ?? null,
        changes.description ?? null,
        changes.difficulty ?? null,
        changes.priority ?? null,
        changes.deliverables === undefined
          ? null
          : JSON.stringify(changes.deliverables),
        changes.pmId ?? null,
        now,
      ],
    );
  }

  async hasNonCancelledTasks(
    q: Queryable,
    projectId: number,
  ): Promise<boolean> {
    const result = await q.query<{ has_tasks: boolean }>(
      `SELECT EXISTS (
         SELECT 1
           FROM task
          WHERE project_id = $1
            AND status <> 'cancelled'
       ) AS has_tasks`,
      [projectId],
    );
    return result.rows[0]?.has_tasks ?? false;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(
      `UPDATE project
          SET deleted_at = $2,
              updated_at = $2
        WHERE id = $1`,
      [projectId, now],
    );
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

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().trim().max(2000).default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z.array(z.number().int().positive()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
});

export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z
      .array(
        z.object({
          text: z.string().trim().min(1),
          done: z.boolean(),
        }),
      )
      .optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少需要更新一个字段',
  });

export type ProjectUpdateDto = z.infer<typeof ProjectUpdateSchema>;
```
<<<END>>>

<<<FILE path="apps/api/src/modules/projects/projects.module.ts">>>
```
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
```
<<<END>>>

<<<FILE path="apps/api/test/projects-write.spec.ts">>>
```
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
let salesId!: number;
let periodId!: number;

let pAId!: number;
let pBId!: number;
let pEId!: number;

const BOSS = 'wproj_boss';
const MANAGER = 'wproj_manager';
const GROUP_LEADER = 'wproj_group_leader';
const EA = 'wproj_ea';
const EB = 'wproj_eb';
const EC = 'wproj_ec';
const ED = 'wproj_ed';
const SALES = 'wproj_sales';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

async function request(
  method: Method,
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

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `WTASK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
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

  // BOSS 的有效权限 '*' 以 permission 行存在；project.* 权限码由迁移种子提供。
  await db.pool.query(
    `INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`,
  );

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
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eCId = await insertUser(EC, engineerRole);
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
    eCId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects write', () => {
  it('工程师 POST /projects 返回 403', async () => {
    const res = await request('POST', '/api/projects', eAId, EA, {
      name: '项目X',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('sales POST /projects 返回 403', async () => {
    const res = await request('POST', '/api/projects', salesId, SALES, {
      name: '项目X',
      pm_id: salesId,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目A',
      pm_id: eAId,
      member_ids: [eBId],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      code: string;
      members: Array<{
        user_id: number;
        member_role: string;
        is_pm: boolean;
      }>;
    }>();
    expect(body.code).toBe('PRJ-001');
    pAId = body.id;
    expect(body.members.some((m) => m.user_id === eAId && m.is_pm)).toBe(true);
    expect(
      body.members.some((m) => m.user_id === eBId && !m.is_pm),
    ).toBe(true);
  });

  it('再建一个不传 code 的项目自动生成 PRJ-002', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目B',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{ id: number; code: string }>();
    expect(body.code).toBe('PRJ-002');
    pBId = body.id;
  });

  it('传重复 code 返回 409', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目C',
      code: 'PRJ-001',
      pm_id: eAId,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('member_ids 含 sales 返回 400 且项目未创建', async () => {
    const before = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
    );

    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目D',
      pm_id: eAId,
      member_ids: [salesId],
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');

    const after = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
    );
    expect(after.rows[0]!.count).toBe(before.rows[0]!.count);
  });

  it('deliverables 去空格去空行', async () => {
    const res = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目E',
      pm_id: eAId,
      deliverables: ['  a ', '', 'b'],
    });
    expect(res.statusCode).toBe(201);
    const body = res.json<{
      id: number;
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    pEId = body.id;
    expect(body.deliverables).toEqual([
      { text: 'a', done: false },
      { text: 'b', done: false },
    ]);
  });

  it('eA(PM) PATCH 改名返回 200', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { name: '项目A改' },
    );
    expect(res.statusCode).toBe(200);
    expect(res.json<{ name: string }>().name).toBe('项目A改');
  });

  it('eB(成员) PATCH 返回 403', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eBId,
      EB,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD(非成员) PATCH 返回 404', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eDId,
      ED,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('PATCH 空 body 返回 400', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      {},
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('PATCH deliverables 勾选 done=true 生效', async () => {
    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { deliverables: [{ text: 'a', done: true }] },
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      deliverables: Array<{ text: string; done: boolean }>;
    }>();
    expect(body.deliverables[0]!.done).toBe(true);
  });

  it('PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403', async () => {
    const transferRes = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { pm_id: eCId },
    );
    expect(transferRes.statusCode).toBe(200);
    const body = transferRes.json<{
      members: Array<{ user_id: number; is_pm: boolean }>;
    }>();
    expect(body.members.some((m) => m.user_id === eCId && m.is_pm)).toBe(true);
    expect(body.members.some((m) => m.user_id === eAId && !m.is_pm)).toBe(true);

    const afterRes = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eAId,
      EA,
      { name: 'x' },
    );
    expect(afterRes.statusCode).toBe(403);
    expect(afterRes.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('项目 completed 后 PATCH 返回 422', async () => {
    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      pAId,
    ]);

    const res = await request(
      'PATCH',
      `/api/projects/${pAId}`,
      eCId,
      EC,
      { name: 'x' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('有 active 任务的项目 DELETE 返回 422', async () => {
    await insertTask(pBId, eAId, 10, 'active', 0);

    const res = await request(
      'DELETE',
      `/api/projects/${pBId}`,
      managerId,
      MANAGER,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('空项目 manager DELETE 返回 204，之后 GET 返回 404', async () => {
    const createRes = await request('POST', '/api/projects', managerId, MANAGER, {
      name: '项目F',
      pm_id: eAId,
    });
    expect(createRes.statusCode).toBe(201);
    const projectFId = createRes.json<{ id: number }>().id;

    const deleteRes = await request(
      'DELETE',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(deleteRes.statusCode).toBe(204);

    const getRes = await request(
      'GET',
      `/api/projects/${projectFId}`,
      managerId,
      MANAGER,
    );
    expect(getRes.statusCode).toBe(404);
    expect(getRes.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('eA 是 PM 但没有 project.delete 权限 DELETE 返回 403', async () => {
    const res = await request(
      'DELETE',
      `/api/projects/${pEId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });
});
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
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
    responses:
      '201':
        description: 创建成功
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
                  enum: [CONFLICT_DUPLICATE]
                message:
                  type: string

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
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                      minLength: 1
                    done:
                      type: boolean
              pm_id:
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
                  enum: [RULE_TASK_STATE_INVALID]
                message:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 删除成功
      '400':
        $ref: '#/components/responses/BadRequest'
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
                  enum: [RULE_TASK_STATE_INVALID]
                message:
                  type: string
```
<<<END>>>