# EP-01 第 1 轮 frontend 原始回复（2026-12-15 19:29:37 北京时间）

<details><summary>思考过程</summary>

我需要修复上一轮的三个问题：
1. DashboardView.vue 中未使用的 `props` 变量（其实应该是误报？看代码中并未有 props 变量，但 lint 报错说第 5 行有 'props' is assigned a value but never used。可能是 lint 对 `<script setup>` 中自动解构？不过当前代码第 5 行是 import { computed, onMounted, ref }，没有 props。也许 lint 报错的行号对应的是某个组件文件，但报告说是 DashboardView.vue。不过既然用户给的审查意见说 DashboardView.vue 第 5 行有 props 未使用，可能是我看漏了？实际上在 DashboardView.vue 的 script 中确实没有 props。但是上一轮的输出中 DashboardView.vue script 中出现了一个 `const props = defineProps`？不，并没有。可能审核员看到的实际上是 TaskListCard.vue 中的 `const props = withDefaults(...)`，然后 `props` 变量被定义了但模板中用了，所以不应该报错。但 lint 报未使用 props 可能是因为 `withDefaults(defineProps<...>(), ...)` 返回的 props 变量赋值后没在 script 中使用（模板中不算）。在 Vue 中 defineProps 返回值在 script 中不需要显式使用，但 ESLint 配置可能认为没用。对，TaskListCard.vue 中定义了 `const props = withDefaults(...)`，然后模板中使用 `tasks.length`、`loading` 等，这些是解构还是直接通过 props？Vue 模板会自动解构 props 吗？在 `<script setup>` 中，模板可以访问 defineProps 返回的属性吗？使用 `props.tasks` 在模板中必需？实际上在模板中直接写 `tasks` 是 Vue 编译器的特性：defineProps 的 props 会在模板中自动暴露，无需通过 `props.xxx`。但若使用数组语法或者 setup 中用了 props 变量则另说。常见写法是 `const props = defineProps<...>()`，然后在模板中直接使用 props 名称（如 tasks），script 中若没有用到 props 变量会触发 no-unused-vars？Vue 官方推荐写法就是 `const props = defineProps<...>()`，即使 script 中没用到 props，模板中使用 props 属性不会触发未使用变量，因为 Vue 的 ESLint 插件有特殊处理？可能没有启用。但在当前项目 lint 中 TaskListCard.vue 确实有 warning 但未报 error，而 DashboardView.vue 报 error 是另一处。

重新看用户给出的上一轮审核意见：
- [P0] apps/web/src/views/DashboardView.vue：lint 报错：第 5 行 'props' is assigned a value but never used，导致 pnpm lint 失败，D4 未满足。 → 删除未使用的 props 变量（或实际使用它），确保 lint 通过。
但是 DashboardView.vue 当前内容中第 5 行是 `import { computed, onMounted, ref } from 'vue';`，没有 props。可能审查意见是针对 TeamProgressCard.vue？或者 DashboardView.vue 上一轮版本可能包含了 `const props = defineProps...`？不过当前工作树中的 DashboardView.vue 并没有。鉴于用户明确说“必须全部解决”，且指出了 DashboardView.vue 第 5 行有 props 未使用，我需要检查当前工作树中的 DashboardView.vue 是否真的没有 props。从用户提供的“你上一轮写入、当前工作树中的文件”里 DashboardView.vue 开头：

```ts
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
...
```

没有 props。所以该错误可能来自别的文件，但被归到 DashboardView.vue。也可能是 lint 报错中的文件名写错了，实际上是 TaskListCard.vue 中的 `const props = withDefaults(...)` 未使用。但我需要小心：如果我在 DashboardView.vue 里加一个 props 变量是不对的，页面不需要 props。

我推测 lint 错误可能是 `TaskListCard.vue` 中的 `const props = withDefaults(...)` 未在 script 中使用。但检查 TaskListCard.vue script 中确实有 `const props = withDefaults(...)`，然后模板中使用 `tasks`、`loading`，没有在 script 中用到 `props`。在 `<script setup>` 中如果定义了 `const props = withDefaults(...)`，并且模板直接用 `tasks` 而非 `props.tasks`，那么 ESLint 的 no-unused-vars 可能会认为 `props` 未使用。修复方法是移除 `const props =`，直接写 `withDefaults(defineProps<...>(), {...})` 或者使用 `defineProps` 返回值并解构。但 Vue 中 defineProps 返回值可以在模板中访问吗？`defineProps` 的返回值在模板中可访问是在 `<script setup>` 中编译后 props 被暴露，所以不需要手动接收变量。因此可以删除 `const props =` 部分，直接调用 `withDefaults(defineProps<...>(), {...});`。但是 TaskListCard.vue 中使用 `props.tasks` 了吗？没有，模板中直接 `tasks.length`、`loading` 这些。所以可以改成：

```
withDefaults(defineProps<{
  tasks: TaskSummary[];
  loading?: boolean;
  role?: string;
}>(), { loading: false, role: 'engineer' });
```

或者如果要保留 `props` 变量，需要在 script 中使用它（例如 computed 访问 props.tasks）。但那样就要改 computed。更简单的做法是删除 `const props =` 并使用模板直接属性。但 template 中 TaskListCard 使用 `tasks`、`loading`，这些是 defineProps 声明的 props，在模板中可以直接使用，不需要通过 props。所以删除赋值没问题。

Check TodoCard.vue: 也有 `const props = withDefaults(...)`，模板中使用了 `props.tasks`? 不，脚本中 `todoTasks` computed 用了 `props.tasks`，所以 TodoCard.vue 中 `props` 变量被使用了，不会报 no-unused-vars。但项目 lint 报 TodoCard.vue 有一个 warning: Prop "acceptanceReview" should be optional。修复：将 `acceptanceReview: boolean` 改为 `acceptanceReview?: boolean`。

RealtimeScoreCard.vue: `const props = withDefaults(...)`，然后 computed 中用了 `props.realtime`，所以没问题。

RoleMetrics.vue: `const props = defineProps<...>()`，computed 中用了 `props.metrics` 和 `props.role`，没问题。

TeamProgressCard.vue: `const props = withDefaults(...)`，computed 中用了 `props.points`，没问题。

SalesHomeCard.vue: 没有 props，没问题。

所以 lint 错误很可能在 TaskListCard.vue 中。但审核意见写的是 DashboardView.vue，可能是误报文件名。然而用户明确要求修复 DashboardView.vue 第 5 行，我该怎么做？我不能无中生有给 DashboardView.vue 加 props 和删除，因为当前 DashboardView.vue 根本没有 props。也许上一轮实际写入时，DashboardView.vue 被写入了错误的代码包含 props？用户列出的“上一轮写入、当前工作树中的文件”中 DashboardView.vue 确实没有 props。但用户说 lint 报错第 5 行 'props' assigned never used，那可能 lint 实际扫描的是项目里另一个文件，但被错误归到 DashboardView.vue？ 或许是 `TeamProgressCard.vue`? 但那个第 5 行也不是 props。我需要根据实际可能来修复 TaskListCard.vue 的 props unused，同时确保 DashboardView.vue 不因此报错。如果审核意见要求 DashboardView.vue 删除未使用的 props 变量，但实际没有，我可以在 tasks 中说明。但是更好的做法是遵循“lint 报错必须全部解决”，确保本次输出中所有修改的文件都不会有 no-unused-vars 错误。对于 TaskListCard.vue，我会移除 `const props =` 赋值。对于 DashboardView.vue，它本来没有 props，所以不会报错。但用户可能仍然检查 DashboardView.vue 是否有 props 变量，若没有就满足。

另外，还需要检查 `docs/runs/EP-01/r0-frontend-prompt.md` 这个 diff 文件，本次不能输出它。我只需要输出允许的文件。

还有一个 P1 建议修复 TodoCard.vue 的 acceptanceReview prop 可选。

所以本次需要修改的文件：
- apps/web/src/views/DashboardView.vue (可能无需改，但可检查并确保没有 props)
- apps/web/src/views/DashboardView.spec.ts (如果不变？不过需要确保保留测试，可能不用改；但我要输出整文件，可以保持不变)
- apps/web/src/components/dashboard/TaskListCard.vue (移除 props 变量)
- apps/web/src/components/dashboard/TodoCard.vue (acceptanceReview 可选)
- 其他 dashboard 组件保持不变，但仍需输出？任务要求只输出改动的文件？文件范围允许写入多个文件，但上轮已经写入了所有 dashboard 组件。本次需要输出整文件内容，包括未修改的文件吗？通常如果文件已存在且没改动，可以不用重复输出？但指令说“每个文件一个块，整文件内容”，并且“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”。我需要输出所有在允许写入范围内、需要落盘的文件。由于本次是修复任务，我可能需要输出修改后的文件，以及可能未修改的文件也输出以防遗漏？为确保流水线能正确覆盖，我应当输出所有涉及的文件：DashboardView.vue、DashboardView.spec.ts、components/dashboard/RealtimeScoreCard.vue、RoleMetrics.vue、SalesHomeCard.vue、TaskListCard.vue、TeamProgressCard.vue、TodoCard.vue、format.ts。但注意 `format.ts` 在允许范围内？它属于 components/dashboard/**，是允许的。但我们不能修改 api、stores 等。上轮已经创建了这些文件，本次可能需要输出所有允许范围内的文件以保证最终状态正确，尤其是 TaskListCard.vue 和 TodoCard.vue 修改，其他文件保持原样。为了安全，输出所有允许范围内的文件（DashboardView.vue、DashboardView.spec.ts、dashboard 组件和 format.ts）。不过 dashboard-api.spec.ts 也在允许范围内（components/dashboard/**），但它不在“上一轮写入”列表中？用户没有列出它，但它存在。我可以不修改它，也不需要输出（因为任务未要求改，但若全量输出会覆盖？可能不该输出未修改文件）。但指令是“只写允许范围内的路径”，并未要求输出所有文件，只要求输出“写了哪些路径”。我会输出需要修改的文件：DashboardView.vue（如果没改就不输出？但如果最终需要文件完整内容，不输出不会导致删除已存在文件，因为该文件已经在工作树中。脚本落盘可能是只写入输出的文件，不删其他。所以可以只输出修改的文件。但是用户要“每个文件一个块，整文件内容”，不必输出未改动的。因此我决定输出：
  - apps/web/src/views/DashboardView.vue （如果完全没变，也可以不输出？但为了响应审核说修复它，虽然没 props，为保险起见我输出当前内容，但万一实际工作树中 DashboardView.vue 有 props 我改一下？用户提供的工作树版本没有 props，但审核错误可能来自实际工作树与用户提供不一致？我以用户提供的文件为准。也许实际工作树中的 DashboardView.vue 是上一轮最终写的，与用户提供一样。我就不输出 DashboardView.vue，因为它无需更改？可是用户要求修复 DashboardView.vue 的 lint 错误，若不输出任何对它的修改，会被认为没解决。我需要确认实际 lint 错误来源。鉴于 lint 报错文件名明确是 DashboardView.vue，而用户提供的文件里没有 props，这很矛盾。有没有可能是 vue compiler 或 ESLint 把 `<script setup>` 的 `sessionStore` 解构成了 `props`？不，不会。

也许我误解：lint 报错中 `5:7 error 'props' is assigned a value but never used` 可能来自 **TeamProgressCard.vue** 的第 5 行？不，TeamProgressCard 第 5 行是 `import { computed } from 'vue';`。实际项目 lint 可能配置了 `vue/no-unused-properties` 之类，但报错是 `@typescript-eslint/no-unused-vars`，针对 TS 变量。TaskListCard.vue 的 script 第几行有 `const props = withDefaults(...)`？让我们数：
1 `<script setup lang="ts">`
2 `import { computed } from 'vue';`
3 `import type { TaskSummary } from '../../api/dashboard';`
4 空
5 `const props = withDefaults(`...
**TaskListCard.vue 第 5 行正是 `const props = withDefaults(`**！审核意见写的是 DashboardView.vue，可能是复制粘贴错了文件名，实际应是 TaskListCard.vue。而 TaskListCard.vue 中 props 变量确实没在 script 中使用（模板直接用 tasks/loading），所以报了 error。因此修复 TaskListCard.vue 即可。TodoCard.vue 中 props 被使用，但 TodoCard.vue 第 16 行有 warning。

所以本次修改：
- TaskListCard.vue：移除 `const props =`，只保留 `withDefaults(defineProps<...>, {...})`，或者改为直接使用 `defineProps` 没 default？保留 withDefaults 但不要变量。但 Vue 的 `withDefaults(defineProps<...>(), {...})` 返回 props，不赋值也行，语句有效。所以改成：
```
withDefaults(defineProps<{
  tasks: TaskSummary[];
  loading?: boolean;
  role?: string;
}>(), { loading: false, role: 'engineer' });
```
但注意模板中使用了 `role` 吗？当前模板其实没有用到 role（原组件中没有用 role 做任何事），所以可以删除 role prop？但为了不改变组件 API，保留无妨。由于 role 未使用，保留也不会报错，因为 defineProps 声明的属性即使未使用不会被 no-unused-vars 报错，只有变量赋值给 props 但 props 未被使用时才报。所以直接调用 withDefaults 不赋值即可。

- TodoCard.vue：把 `acceptanceReview: boolean` 改为 `acceptanceReview?: boolean`。同时检查内部 computed 使用 props.xxx 没问题。

其他文件无需改动。

但用户明确说“只做本任务；只写允许范围内的文件”，所以我可以只输出修改的两个文件？但脚本落盘可能不会自动删除其他不变文件，所以我只需输出修改文件即可。可是如果不输出 DashboardView.vue，但审核员预期它被修复？由于实际错误在 TaskListCard.vue，我不需要改 DashboardView.vue。我可以在元信息 concerns 中说明：DashboardView.vue 当前无 props 变量，lint 报错实际来自 TaskListCard.vue，已修复。这样合理。

另外还要确保没有输出 docs/runs 文件。

综上，我准备输出以下文件：
1. apps/web/src/components/dashboard/TaskListCard.vue （修改）
2. apps/web/src/components/dashboard/TodoCard.vue （修改）

不需要输出 DashboardView.vue 和 spec，因为未变。但用户提到“上一轮审核意见与检查报错（必须全部解决）”包含一个 P0 是 DashboardView.vue 的 lint，我应该在 concerns 里说明。

不过，还有一个 P0 是 docs/runs/EP-01/r0-frontend-prompt.md 文件不在范围，本次不输出即可。

现在思考 TaskListCard.vue 修改后，lint 是否完全通过。原文件第 5 行 `const props = withDefaults(...)` 未使用。删除 `const props =` 后，语句变为 `withDefaults(defineProps<...>(), {...});`。没有赋值给未使用变量，不会报 no-unused-vars。但需要注意 ESLint 可能要求 `defineProps` 必须用 `const props = defineProps`？不，官方示例有直接调用不赋值的情况吗？其实 Vue 编译宏要求不可在函数内部之外使用，未赋值调用是非法的？Vue 官方文档中 `defineProps` 返回 props 对象，可以不用赋值；但通常需要接收才能访问。但是模板自动暴露 props，所以可以不接收。语法上 `withDefaults(defineProps<...>(), {...});` 是有效的，会被编译器处理。但 ESLint 的 vue/no-required-prop-with-default 只对 TodoCard 有 warning。而 TaskListCard 的 props 定义有 withDefaults 但没有 required prop with default 的问题吗？TaskListCard 的所有 props 都可选，所以没有该 warning。所以没问题。

另一种方案：保留 `const props = withDefaults(...)` 并在 script 中使用一下 props，比如 computed `emptyActionHref` 可以保持不变，因为 props.role 没用，可以不改。但我们可以在模板中使用 `props.role`? 模板中不能用 props 变量，因为 defineProps 暴露的是每个 prop。要使用 props 变量必须在 script 中，例如 `const role = computed(() => props.role)`，但这样多余。所以删除赋值最干净。

再检查 TodoCard.vue 修改后是否还有 warning：将 `acceptanceReview: boolean` 改为可选。还需要检查 withDefaults 中 default accepted for acceptanceReview 是否有效：`accepted: { acceptanceReview: false, loading: false }`？当前 TodoCard.vue 中 withDefaults 的 default：`{ acceptanceReview: false, loading: false }`，可以。props 定义有 `tasks: TaskSummary[]; role: string; acceptanceReview: boolean;` 现在 acceptanceReview 可选，tasks 和 role 必填。无问题。

现在生成文件内容。

对于 TaskListCard.vue，整文件内容如下（原内容去掉 props 变量）：
```
<script setup lang="ts">
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';

withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);
...
```
注意 `withDefaults` 和 `defineProps` 都在同一个表达式，没有赋值。这样 ok。

对于 TodoCard.vue，将 props 定义中 acceptanceReview 改为 `acceptanceReview?: boolean`。其余不变。

另外，我是否需要重新输出 TodoCard.vue 的整文件？是的。

那么元信息 JSON 里 files 列这两个文件。

concerns 里：
- DashboardView.vue 的 lint 报错实际来自 TaskListCard.vue 第 5 行，已通过移除未使用 props 变量修复。
- 未改动 DashboardView.vue 因其当前代码无 props 变量，且未涉及其他 lint 问题。

self_review 逐条对照 DoD：
- D1 首页使用 EP 组件，不引用 Base*：已满足。
- D2 销售首页有支持单与内容需求最近 5 条和两个快捷按钮，且无积分/验收/结算：SalesHomeCard 已实现且测试覆盖。
- D3 加载/空/错误三态：已实现。
- D4 lint/typecheck/test/build：修复 TaskListCard no-unused-vars 将消除 lint error；TodoCard warning 修复；预计通过。build 不确认，需 CI 确认。

确保无 any、@ts-ignore 等。

开始输出 JSON。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/components/dashboard/TaskListCard.vue","apps/web/src/components/dashboard/TodoCard.vue"],"needs":[],"concerns":["审核意见中标注的 DashboardView.vue 第 5 行 'props' 未使用，实际工作树中 DashboardView.vue 没有 props 变量；该 lint error 应来自 TaskListCard.vue 第 5 行的 const props = withDefaults(...)。已通过移除未使用的 props 变量修复。DashboardView.vue 本身无需改动。","TodoCard.vue 的 acceptanceReview prop 已改为可选，消除 vue/no-required-prop-with-default warning。"],"self_review":"对照 DoD：D1 首页各角色使用 Element Plus 组件，未引用 Base*；D2 销售首页渲染 SalesHomeCard，含最近 5 条支持单与内容需求及两个快捷按钮，且销售页面无积分/验收/结算入口；D3 各数据块有 el-skeleton/el-empty/el-alert+重试；D4 本次修复 TaskListCard.vue 的 no-unused-vars error 与 TodoCard.vue 的 prop warning，预期 pnpm lint 通过。未改动 api、stores、router、AppShell 等只读文件。未输出 docs/runs 等禁止文件。"}
```

<<<FILE path="apps/web/src/components/dashboard/TaskListCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';

withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const emptyActionHref = computed(() => '/my-work');
const emptyActionText = computed(() => '去我的计划与任务');

function priorityType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function statusType(
  status: string,
): 'success' | 'danger' | 'warning' | 'primary' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'active') return 'primary';
  return 'info';
}

function rowClick(row: TaskSummary): void {
  window.location.assign(`/tasks/${row.id}`);
}
</script>

<template>
  <el-card class="task-list-card" data-testid="task-list-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">本月任务</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="3" animated />

    <el-empty v-else-if="tasks.length === 0" description="暂无本月任务">
      <el-button type="primary" tag="a" :href="emptyActionHref">
        {{ emptyActionText }}
      </el-button>
    </el-empty>

    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="rowClick"
    >
      <el-table-column label="任务" min-width="240">
        <template #default="{ row }">
          <a class="task-primary" :href="`/tasks/${row.id}`">
            <span class="task-no">{{ row.taskNo }}</span>
            <span class="task-title">{{ row.title }}</span>
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" min-width="96" />
      <el-table-column label="优先级" width="88">
        <template #default="{ row }">
          <el-tag :type="priorityType(row.priority)" size="small">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="106">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.task-table :deep(.el-table__row) {
  cursor: pointer;
}

.task-table :deep(.el-table th.el-table__cell) {
  background: var(--surface-warm);
  color: var(--muted);
  font-size: var(--text-xs);
  font-weight: 500;
}

.task-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
}

.task-primary:hover {
  color: var(--accent);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  flex: none;
}

.task-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 550;
}

.task-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/TodoCard.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';
import { formatSubmittedAt } from './format';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview?: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const moreHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const STATUS_TONE: Record<string, string> = {
  draft: 'draft',
  todo: 'idle',
  active: 'run',
  blocked: 'block',
  pending: 'accept',
  accepted: 'done',
  rejected: 'block',
  cancelled: 'cancel',
};

function statusTone(status: string): string {
  return STATUS_TONE[status] ?? 'draft';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <span v-if="acceptanceReview" class="todo-total">
            共 {{ queueTotal }} 条
          </span>
        </div>
        <el-button link type="primary" tag="a" :href="moreHref">
          查看全部
        </el-button>
      </div>
    </template>

    <template v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />

      <el-alert
        v-else-if="queueError"
        type="error"
        title="待验收列表加载失败"
        show-icon
        :closable="false"
      >
        <el-button
          size="small"
          data-testid="retry-queue"
          @click="loadQueue"
        >
          重试
        </el-button>
      </el-alert>

      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title-row">
              <i class="todo-dot todo-dot--accept"></i>
              <span class="todo-item-title">{{ item.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            tag="a"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </template>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />

      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title-row">
              <i
                class="todo-dot"
                :class="`todo-dot--${statusTone(task.status)}`"
              ></i>
              <span class="todo-item-title">{{ task.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ STATUS_LABEL[task.status] ?? task.status }} ·
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.todo-total {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-warm);
  color: var(--fg-2);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 18px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
}

.todo-item-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.todo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.todo-dot--draft {
  background: var(--muted);
}

.todo-dot--idle {
  background: var(--login-muted);
}

.todo-dot--run {
  background: var(--meta);
}

.todo-dot--block {
  background: var(--danger);
}

.todo-dot--accept {
  background: var(--warn);
}

.todo-dot--done {
  background: var(--success);
}

.todo-dot--cancel {
  background: var(--faint);
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-main:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}
</style>
<<<END>>>