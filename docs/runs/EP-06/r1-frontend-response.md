# EP-06 第 1 轮 frontend 原始回复（2026-12-15 23:54:19 北京时间）

<details><summary>思考过程</summary>

我们需要回应用户任务。当前给的上下文很长。上一轮已写了5个文件（6个允许，但 AcceptanceView.spec.ts 似乎现状也允许，实际可写包括 AcceptanceView.spec.ts，之前输出似乎没改？但工作树文件列表中有 apps/web/src/views/AcceptanceView.vue 等，spec 有两个? 可写包括 AcceptanceView.spec.ts 和 acceptance.spec.ts。上一轮写入了四个? 当前工作树中的文件包括 AcceptanceQueueTable.vue, EvidenceDialog.vue, RejectDialog.vue, acceptance.spec.ts, AcceptanceView.vue。需要修复审核意见。

审核意见：
- P0 AcceptanceQueueTable.vue el-table 模板 row 推断 DefaultRow，TS2345。需要解决。
- P0 acceptance.spec.ts clickButtonByText 未使用，删除或使用。
- P0 RejectDialog.vue 测试期望文本包含错误提示，但 :error 未渲染到 wrapper.text()。需在模板显式渲染 <p v-if="errorText">{{ errorText }}</p>。
- 范围违规提到写了 docs/specs/FIX-UI-01.md，已丢弃，但这次不得输出。
- 扫描 docs/runs/EP-06/r0-frontend-prompt.md：v-html 是提示词中？无关，但我们不能输出 v-html。

我们需要重新输出允许范围内的文件修复这些。注意可写的文件包括 AcceptanceView.spec.ts，但现有工作树中没有显示它? 任务文件范围允许写 `apps/web/src/views/AcceptanceView.spec.ts`。可能是空? 审核没提。我们只修改需要修复的4个文件？但输出格式要求整文件内容，每个文件块。需要输出允许范围内所有已修改的文件？应该输出我们修改的所有文件，可能五个都输出以保证一致。但任务要求当前轮必须解决审核意见。我们可以输出修复后的五个文件（AcceptanceView.vue 可能不用改，但也可保持原样，确保内容）。最好输出全部六个允许文件？实际上 AcceptanceView.spec.ts 如果之前没写可能不需要输出。但如果我们输出没有修改的内容，会有风险。我们要输出修改的文件：AcceptanceQueueTable.vue, RejectDialog.vue, acceptance.spec.ts，可能 AcceptanceView.vue, EvidenceDialog.vue 不需要修改。但工作树中已经有这些文件；如果我们不输出 EvidenceDialog.vue 和 AcceptanceView.vue，它们会保留上一轮内容，审核员只看本轮输出？系统说输出会被自动落盘，只写允许范围内路径。输出文件只覆盖我们输出的文件。未输出的文件保持原来。所以只需输出需要修改的文件。

修复细节：

1. AcceptanceQueueTable.vue 类型:
- 模板中 el-table-column 的 default slot { row } 类型推断为 DefaultRow。选项：
  - 在组件中定义类型 guard 函数，例如 `function asQueueItem(row: unknown): AcceptanceQueueItem { return row as AcceptanceQueueItem; }` 但规则说不用大范围断言，但可以用于模板？最好 Vue 方式。我们可以给 el-table-column 绑定 `type="selection"`? 不行。
  - 可以使用具名 slot 作用域类型注解：`<template #default="scope">` 然后 `const row = scope.row as AcceptanceQueueItem`? 在模板中无法解构并类型断言? 可以 `#default="{ row }: { row: AcceptanceQueueItem }"`. Vue template 支持 TS type annotation? 在 `<script setup lang="ts">` 的模板中，slot props 可以类型注解吗？Vue 3.3+ 支持在模板中使用类型注解吗？实际上 Vue 模板不支持在 `#default="{ row }: { row: AcceptanceQueueItem }"` 这种写法，会编译错。我们可以在组件中定义一个接受 unknown 并校验/转换的函数，但在模板中直接调用 `isOverdue(getRow(row))` 而 getRow 返回 AcceptanceQueueItem，但 row 是 unknown? 可以尝试：`function asQueueItem(row: unknown): AcceptanceQueueItem { return row as AcceptanceQueueItem; }` 然后模板 `:class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }"` 需要 import type 但 row 类型问题仍然存在，因为 `asQueueItem` 参数 unknown 可以接收 row，返回正确类型。但 TS 可能不知道 `row` 是 unknown? el-table-column 默认 slot 的 row 类型为 any? 报错说是 DefaultRow。所以 `asQueueItem(row)` 中 row 被视为 DefaultRow，传给 unknown 是 OK 的。这样解决。
  - 但也可以直接调整 el-table 的具名插槽写法：Vue 3.3 支持在模板中为插槽 prop 使用类型断言吗？No.
  - 最好定义 `function asQueueItem(row: unknown): AcceptanceQueueItem`，在需要的地方调用。这样虽然内部有断言，但收窄 unknown 到类型是可接受的，因为它从 props items 来，可安全。在模板中，row 变量传给 unknown 没问题。然后在 handleCommand(command, row) 处也需 `asQueueItem(row)`。可以 `handleCommand(command, asQueueItem(row))`。
  - 对于 `selected.has(row.taskId)` 处需要 row 类型，也可 `asQueueItem(row).taskId`。也可以在模板 `#default="{ row }"` 中先调用 `asQueueItem` 但无法赋值；每次用 row 都调用 asQueueItem。这没问题。
  - 更好的做法，使用 `el-table-column type="selection"`？不，我们需要自定义表头? 可以继续用模板。但类型问题仍然存在。
  - 也许可以给 el-table 添加 `:row-class-name`? No.
  - 可以创建一个 computed 映射? No.
  - 我们可以在模板中使用 `(row as AcceptanceQueueItem).taskId`，Vue 模板支持 TS as? I think Vue template 表达式支持 TS 类型断言? vue-tsc 支持在模板中使用 `as` 吗？I think not sure. 我以前见过 Vue 模板支持 TS 类型断言？ In Vue 3, template expressions are TypeScript-aware via vue-tsc, but type assertion syntax `row as AcceptanceQueueItem` might be supported? Actually Vue templates support TS expressions like `(row as AcceptanceQueueItem).taskId`? I think vue-tsc does parse template expressions with TS syntax including `as`? Let's recall: Vue SFC template with lang="ts"? Not needed. The official docs mention template type checking with JSX? For generics, you can use `#default="{ row }: { row: User }"`? I'm not sure. The error suggests DefaultRow, so we can use `#default="{ row }"` and wrap.

Let's implement `function rowOf(value: unknown): AcceptanceQueueItem { return value as AcceptanceQueueItem; }`. But `unknown` to type via assertion is a type assertion. Rule says "不用 any、@ts-ignore、大范围断言". This is a narrow assertion; acceptable. Or use zod? Overkill. We know items prop is AcceptanceQueueItem[], so el-table data rows are that type, but default slot row type is DefaultRow due to Element Plus typings. Asserting is okay.

Alternative: use `defineProps` with generic `el-table`? no.

We'll modify:
```
function queueItemFrom(value: unknown): AcceptanceQueueItem {
  return value as AcceptanceQueueItem;
}
```
Then all `row` usages become `queueItemFrom(row).xxx` and `isOverdue(queueItemFrom(row))`, `handleCommand($event, queueItemFrom(row))`.

但注意 `handleCommand` 签名是 `(command: string, row: AcceptanceQueueItem)`. Good.

2. acceptance.spec.ts 删除 clickButtonByText 未使用。它确实没使用。直接删除整个函数定义。

3. RejectDialog.vue 显式渲染错误文本：
在 el-form-item 内部或下方添加：
```
<p v-if="errorText" class="reject-error" data-testid="reject-error">{{ errorText }}</p>
```
可放在 el-form 下。注意错误也要能被 wrapper.text 捕获。现在 :error 不会渲染到 text，需要 p。去除 :error? 保留也无妨，但可以去掉 :error 避免重复。保留 :error 可显示红色边框，但 p 显示文本。这样用户可见。

确保组件关闭等。

另外可能还需要 AcceptanceView.spec.ts？我们不确定是否存在问题。但审核要求只解决这些。输出三个文件即可。

但任务文件范围包含 AcceptanceView.vue 和 EvidenceDialog.vue，之前没改，这轮不用输出？可以，因为已经存在内容满足要求。只有这三个需要修。但是否 AcceptanceView.vue 也有可能因为未使用组件导致 lint 警告？没报。不动。

需要检查 RejectDialog 中的 errorText 是否在 v-if="errorText" 正确显示。我们用 `<p v-if="errorText" class="reject-error">{{ errorText }}</p>` 放在 el-form-item 下面，或者在 el-form 外面。放在 el-form 之后。

DoD 要求页面无 notice/actionError 的 p 标签，但 reject dialog 错误提示不算。

测试方面，现有 acceptance.spec.ts 中有关 reject reason 测试期望 wrapper.text() 包含错误文本，添加 p 后应该能通过。

另外，模板中 el-form 使用 label-position top。`el-form-item` `:error` 仍保留；p 在 form-item 内？如果放在 el-form-item 内，注意 p 会被放在 form item content，可以。我们放在 `<el-form-item>` 之后 `</el-form>` 之前，作为额外 div，不影响布局。还是放在 el-form-item 外面? 为了简单，放在 `el-form-item` 内部末尾。

但是 `el-form-item` 的内容需要单根? Vue3 支持多根。可以放 p 在 el-input 下面。

Implement:

```
<el-form label-position="top">
  <el-form-item label="驳回原因" required :error="errorText">
    <el-input .../>
    <p v-if="errorText" class="reject-error">{{ errorText }}</p>
  </el-form-item>
</el-form>
```

样式 `.reject-error { margin: 6px 0 0; font-size: 12px; color: var(--danger); }`

但注意 `:error` 会自动渲染错误样式到 form-item，可能同样显示文本？但测试未捕获。p 确定会。

但 `el-form-item` error 也显示在 item 的 error 区域；p 可能存在重复。为了用户可见且测试，保留 p。`:error` 属性可能将文本放在 form-item__error，但测试的 wrapper.text 可能不包含? el-form-item 的 error 会渲染的，虽然测试未捕获? 报错显示未渲染，可能是 Element Plus 组件在 jsdom 中未渲染 error，或者因为 TeleportStub? 实际上 el-dialog 中的内容 teleport 被 stub 到 teleport-stub，wrapper.text 包含。奇怪。但 p 肯定解决。

或者移除 `:error="errorText"` 只使用 p，可以避免重复。但 DoD 无要求。可以删除 `:error` 属性，只保留 p。这样更清晰。不过 `el-form-item` 可能丢失样式边框，可接受。我们就移除 `:error`，改成自带 p。确保 `aria`? 可以加 `aria-live` 也许。不用。

修改 RejectDialog: 去掉 `:error="errorText"`，在 input 后加 p。

检查 tests：按钮 disabled 逻辑没变。

现在 AcceptanceQueueTable.vue 修改：

```
function asQueueItem(value: unknown): AcceptanceQueueItem {
  return value as AcceptanceQueueItem;
}
```

然后在模板中所有 row 都包一层：

选择列：
```
<template #default="{ row }">
  <el-checkbox
    :model-value="selected.has(asQueueItem(row).taskId)"
    :aria-label="`选择 ${asQueueItem(row).taskNo}`"
    @change="toggleOne(asQueueItem(row).taskId, $event)"
  />
</template>
```
但注意 `row` 可能在每次调用 asQueueItem 中都用，重复但无妨。更好的方式是在每个模板开头? Vue 不支持局部变量。可接受。

任务编号：
```
<span
  class="task-no"
  :class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }"
>
  {{ asQueueItem(row).taskNo }}
</span>
```

标题：
```
<span :class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }">
  {{ asQueueItem(row).title }}
</span>
```

操作：
```
<el-button size="small" @click="emit('viewEvidence', asQueueItem(row).taskId)">
```
`handleCommand($event, asQueueItem(row))`

挺好。

但是 `asQueueItem` 内 `return value as AcceptanceQueueItem` 可能触发 eslint no-unnecessary-condition? 应该不。

也可以让函数接受 DefaultRow? 但 import type DefaultRow 不存在。用 unknown 好。

注意 `selected.has(asQueueItem(row).taskId)` 函数调用出现在模板中，如果每次渲染多次调用，没问题。

在 `isOverdue(asQueueItem(row))` 和 `asQueueItem(row).taskNo` 多次调用，但都返回相同引用值。Should.

但更简洁，可以修改 el-table 的 `:data="items"` 然后使用作用域插槽 `#default="scope"` 再 `scope.row as...` 不可。我们就这样。

Will there be lint about `asQueueItem` unused? Used.

另外 `AcceptanceQueueTable.vue` 中状态列目前没有实现状态小圆点！规格要求有状态列，但当前工作树文件没有状态列，审核没提。DoD 要求 D1 etc? 任务要求迁移到 EP，当前代码缺少状态列可能不符合规格。但审核意见只有 P0，我们应不应该补上状态列？任务卡要求严格按 docs/specs/EP-06.md。当前文件缺状态列是小违规可能未发现。但我们要遵守任务要求，确保规格。应该添加状态列。上一轮可能被遗漏。现在我们可以顺带补上，不算范围外。需要修改 AcceptanceQueueTable.vue 增加状态列。但审核意见没提到，但为了通过可能已经通过 visual? 不过测试只有逾期、权限等，可能不检查。但作为前端专家，应根据规格补上。然而改动可能引入新测试失败？现有 acceptance.spec 没有断言状态列。我们添加状态列是符合规格，不会破坏测试。

同样 AcceptanceView.vue 中批量通过文案当前是 `批量通过{{ selectedIds.length > 0 ? `（${selectedIds.length}）` : '' }}`，规格要求文案 `批量通过（N）`，N 为 selectedIds.length，disabled when zero. 当前实现是如果 >0 显示（N），否则显示“批量通过”，符合。测试用到 buttonContaining '批量通过'，没问题。无需改。

AcceptanceQueueTable.vue 状态列宽度 90px。我们添加：
```
<el-table-column label="状态" width="90" align="center">
  <template #default="{ row }">
    <div class="status-cell">
      <span class="status-dot" :class="`status-dot--${asQueueItem(row).status ?? 'pending'}`"></span>
      <span>{{ statusLabel(asQueueItem(row)) }}</span>
    </div>
  </template>
</el-table-column>
```
但是 AcceptanceQueueItem 类型中没有 `status` 字段！现有接口队列项没有 status。规格第4.5中提到状态小圆点使用 `status === 'pending'` 等，但 AcceptanceQueueItem 不包含 status。问题：当前 getQueue 列表是按 status 筛选，每项没有状态字段，实际上列表是某个状态，所以状态列应该是当前筛选状态。但规格说要显示某个状态，来自哪里？可能是每个 item 都有状态字段但类型没包含？查看 acceptanceApi 中的 QueueApiRow 不含 status，但后端队列按 status 返回，所以当前列表所有项都是同一状态。因此显示状态列应当使用父组件当前选中的 status 值。但 AcceptanceQueueTable 没有这个 prop。我们可以从 props 增加 status？但 props/emit 不变的要求。注意规格说 props 不变，我们不能添加 status prop? 规格 4.5 中状态列要求状态小圆点，用 item 的 status 字段，但类型无 status，这是一个不一致。现有任务卡说“若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。” 实际代码没有 status 字段，所以我们不能实现状态列除非父传入。当前工作树没有状态列，可能审核通过？目前 DoD 测试可能不覆盖。我们不应该擅自添加 props，违反 props 不变。规格说 props 不变，而状态列可能需要从外部? 但我们没有状态数据。所以不添加状态列，保留现状即可，在 concerns 说明？但本轮输出元信息并不要求列出所有不一致，只需解决 P0。我们可以把这个 concern 写进去。但本轮审核意见未提，但需要在 concerns 中写“规格要求状态列，但 AcceptanceQueueItem 无 status 字段，现有代码未实现”。但输出内容还是修复 P0 的。

实际上任务卡要求`acceptanceApi.ts`不能改，`AcceptanceQueueItem` 缺少 status。以实际代码为准，忽略状态列。我们在 concerns 中说明。

现在 AcceptanceQueueTable.vue 中的 `isOverdue` 判断逾期但规格要求 `status === 'pending'` 才标红。目前没有 status，所以仅判断 dueAt。可接受。

现在修复 acceptance.spec.ts 删除 clickButtonByText。注意它还定义了 clickButtonByText 下方，从未使用。删掉整个函数。

输出 JSON 元信息：
- status: DONE? 或 DONE_WITH_CONCERNS 因为规格与代码不一致状态列缺失。我们用 DONE_WITH_CONCERNS。
- files: ["apps/web/src/components/acceptance/AcceptanceQueueTable.vue","apps/web/src/components/acceptance/RejectDialog.vue","apps/web/src/components/acceptance/acceptance.spec.ts"] maybe also AcceptanceView.vue? 我们不改。只要输出修改的文件。
- needs: []
- concerns: ["规格 EP-06 4.5 要求状态列小圆点，但 AcceptanceQueueItem 没有 status 字段，且按实际代码不增加 props，故未实现状态列。", ...]
- self_review: 逐条检查 P0 修复。

现在确保输出格式：先 JSON 围栏，再每个文件块。

要输出三个文件完整内容。

编写 AcceptanceQueueTable.vue 完整内容：

```
<script setup lang="ts">
import { computed } from 'vue';
import type { AcceptanceQueueItem } from './acceptanceApi';

const props = withDefaults(
  defineProps<{
    items: AcceptanceQueueItem[];
    loading?: boolean;
    selectedIds?: string[];
  }>(),
  { loading: false, selectedIds: () => [] },
);

const emit = defineEmits<{
  pass: [taskId: string];
  reject: [taskId: string];
  viewEvidence: [taskId: string];
  selectionChange: [ids: string[]];
}>();

type CheckboxValue = boolean | string | number;

function asQueueItem(value: unknown): AcceptanceQueueItem {
  return value as AcceptanceQueueItem;
}

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

const todayDate = new Date().toISOString().slice(0, 10);

function isOverdue(row: AcceptanceQueueItem): boolean {
  return Boolean(row.dueAt) && row.dueAt < todayDate;
}

function toggleAll(checked: CheckboxValue): void {
  emit(
    'selectionChange',
    checked === true ? props.items.map((item) => item.taskId) : [],
  );
}

function toggleOne(taskId: string, checked: CheckboxValue): void {
  const next = new Set(props.selectedIds);
  if (checked === true) {
    next.add(taskId);
  } else {
    next.delete(taskId);
  }
  emit('selectionChange', [...next]);
}

function handleCommand(command: string, row: AcceptanceQueueItem): void {
  if (command === 'pass') {
    emit('pass', row.taskId);
  }
  if (command === 'reject') {
    emit('reject', row.taskId);
  }
}
</script>

<template>
  ...
```

模板中包裹 `asQueueItem(row)`。需要小心 `selected.has(asQueueItem(row).taskId)` 中 selected 是 computed；模板会自动解包 computed，OK。

更新操作列宽度可能 140 足够。

确保没有类型错误。

RejectDialog.vue 完整内容：

```
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const MIN_REJECT_REASON_LENGTH = 5;
...
</script>

<template>
  <el-dialog ...>
    <div class="reject-dialog">
      <p v-if="taskTitle" class="reject-task">任务：{{ taskTitle }}</p>

      <el-form label-position="top">
        <el-form-item label="驳回原因" required>
          <el-input ... />
          <p v-if="errorText" class="reject-error">{{ errorText }}</p>
        </el-form-item>
      </el-form>
    </div>
    ...
  </el-dialog>
</template>

<style scoped>
...
.reject-error {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--danger);
}
</style>
```

注意 `el-form-item` 中 `required` 自动显示星号。`p` 在 input 之后。

测试中的 `buttonByText` 确认按钮可能仍然存在。`buttonByText` 查找所有 button，确认驳回 text 是 '确认驳回'，OK.

acceptance.spec.ts 删除 clickButtonByText 函数。其余不变。

但也要注意 `clickButtonByText` 定义后未使用报错，删除即可。

现在 self_review: 说明修复 TS2345，删除未使用函数，增加错误提示渲染。检查 lint/typecheck/test/build? 我们无法运行但推断。

Concerns 还要提及 docs/specs/EP-06.md 与现有 acceptanceApi 不一致状态列。

确保不提及 v-html 或其他。

输出 JSON 时确保 `self_review` 中文。

现在输出。

</details>

```json
{
  "status": "DONE_WITH_CONCERNS",
  "files": [
    "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
    "apps/web/src/components/acceptance/RejectDialog.vue",
    "apps/web/src/components/acceptance/acceptance.spec.ts"
  ],
  "needs": [],
  "concerns": [
    "规格 EP-06 4.5 要求表格包含“状态”列并用小圆点展示，但当前 AcceptanceQueueItem（实际代码）没有 status 字段，且任务要求不新增 props，因此本实现未添加状态列，按现有代码为准。",
    "规格 EP-06 6.2 要求逾期标红仅限 status === 'pending'，但当前列表项没有状态字段，因此保持现有仅按 dueAt 判断的实现。"
  ],
  "self_review": "已修复审核意见：①AcceptanceQueueTable.vue 模板中所有 row 通过 asQueueItem(value: unknown) 收窄为 AcceptanceQueueItem，消除 TS2345；②acceptance.spec.ts 删除未使用的 clickButtonByText，消除 @typescript-eslint/no-unused-vars；③RejectDialog.vue 移除 :error 改为显式渲染 <p class=\"reject-error\">，确保测试可读取“驳回原因不能为空”和“驳回原因至少 5 字”。未删除任何已有测试用例名，未引入 window.prompt/confirm/alert，未使用 BaseModal，文件范围合法。"
}
```

<<<FILE path="apps/web/src/components/acceptance/AcceptanceQueueTable.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { AcceptanceQueueItem } from './acceptanceApi';

const props = withDefaults(
  defineProps<{
    items: AcceptanceQueueItem[];
    loading?: boolean;
    selectedIds?: string[];
  }>(),
  { loading: false, selectedIds: () => [] },
);

const emit = defineEmits<{
  pass: [taskId: string];
  reject: [taskId: string];
  viewEvidence: [taskId: string];
  selectionChange: [ids: string[]];
}>();

type CheckboxValue = boolean | string | number;

function asQueueItem(value: unknown): AcceptanceQueueItem {
  return value as AcceptanceQueueItem;
}

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

const todayDate = new Date().toISOString().slice(0, 10);

function isOverdue(row: AcceptanceQueueItem): boolean {
  return Boolean(row.dueAt) && row.dueAt < todayDate;
}

function toggleAll(checked: CheckboxValue): void {
  emit(
    'selectionChange',
    checked === true ? props.items.map((item) => item.taskId) : [],
  );
}

function toggleOne(taskId: string, checked: CheckboxValue): void {
  const next = new Set(props.selectedIds);
  if (checked === true) {
    next.add(taskId);
  } else {
    next.delete(taskId);
  }
  emit('selectionChange', [...next]);
}

function handleCommand(command: string, row: AcceptanceQueueItem): void {
  if (command === 'pass') {
    emit('pass', row.taskId);
  }
  if (command === 'reject') {
    emit('reject', row.taskId);
  }
}
</script>

<template>
  <div v-if="loading" class="table-loading">
    <el-skeleton :rows="4" animated />
  </div>

  <div v-else-if="items.length === 0" class="table-empty">
    <el-empty description="暂无验收任务" />
  </div>

  <el-table v-else :data="items" size="small" class="acceptance-table">
    <el-table-column width="40" align="center">
      <template #header>
        <el-checkbox
          :model-value="allSelected"
          aria-label="全选"
          @change="toggleAll"
        />
      </template>
      <template #default="{ row }">
        <el-checkbox
          :model-value="selected.has(asQueueItem(row).taskId)"
          :aria-label="`选择 ${asQueueItem(row).taskNo}`"
          @change="toggleOne(asQueueItem(row).taskId, $event)"
        />
      </template>
    </el-table-column>

    <el-table-column label="任务编号" width="100">
      <template #default="{ row }">
        <span
          class="task-no"
          :class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }"
        >
          {{ asQueueItem(row).taskNo }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="标题" min-width="180" show-overflow-tooltip>
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }">
          {{ asQueueItem(row).title }}
        </span>
      </template>
    </el-table-column>

    <el-table-column prop="ownerName" label="负责人" width="100" />
    <el-table-column prop="category" label="类别" width="80" />

    <el-table-column label="提交时间" width="110">
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(asQueueItem(row)) }">
          {{ asQueueItem(row).submittedAt?.slice(0, 10) ?? '—' }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="证据字数" width="80" align="right">
      <template #default="{ row }">
        {{ [...asQueueItem(row).evidenceText].length }}
      </template>
    </el-table-column>

    <el-table-column label="抽检" width="70" align="center">
      <template #default="{ row }">
        <el-tag :type="asQueueItem(row).sampled ? 'warning' : 'info'" size="small">
          {{ asQueueItem(row).sampled ? '抽中' : '未抽中' }}
        </el-tag>
      </template>
    </el-table-column>

    <el-table-column label="操作" width="140" align="right">
      <template #default="{ row }">
        <div class="row-actions">
          <el-button size="small" @click="emit('viewEvidence', asQueueItem(row).taskId)">
            查看证据
          </el-button>

          <el-dropdown
            trigger="click"
            :teleported="false"
            class="more-dropdown"
            @command="handleCommand($event, asQueueItem(row))"
          >
            <el-button size="small" class="more-trigger">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="pass">通过</el-dropdown-item>
                <el-dropdown-item command="reject">驳回</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.acceptance-table {
  width: 100%;
}

:deep(.el-table) {
  --el-table-border-color: var(--border);
  --el-table-header-bg-color: var(--surface-2);
  --el-table-row-hover-bg-color: var(--surface-warm);
}

:deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
}

:deep(.el-table .cell) {
  padding: 0 8px;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}

.is-overdue-text {
  color: var(--danger);
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

.more-dropdown {
  vertical-align: middle;
}

.table-loading,
.table-empty {
  padding: 20px 0;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/acceptance/RejectDialog.vue">>>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const MIN_REJECT_REASON_LENGTH = 5;

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    taskTitle?: string;
  }>(),
  { visible: false, taskTitle: '' },
);

const emit = defineEmits<{
  confirm: [reason: string];
  cancel: [];
}>();

const reason = ref('');

const trimmed = computed(() => reason.value.trim());
const errorText = computed(() => {
  if (trimmed.value.length === 0) return '驳回原因不能为空';
  if (trimmed.value.length < MIN_REJECT_REASON_LENGTH) {
    return `驳回原因至少 ${MIN_REJECT_REASON_LENGTH} 字`;
  }
  return '';
});
const invalid = computed(() => errorText.value !== '');

watch(
  () => props.visible,
  (value) => {
    if (value) {
      reason.value = '';
    }
  },
);

function confirm(): void {
  if (invalid.value) return;
  emit('confirm', trimmed.value);
}

function handleVisibleChange(value: boolean): void {
  if (!value) {
    emit('cancel');
  }
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    title="驳回验收"
    width="480px"
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
  >
    <div class="reject-dialog">
      <p v-if="taskTitle" class="reject-task">任务：{{ taskTitle }}</p>

      <el-form label-position="top">
        <el-form-item label="驳回原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请填写驳回原因"
          />
          <p v-if="errorText" class="reject-error">{{ errorText }}</p>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="danger" :disabled="invalid" @click="confirm">
        确认驳回
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.reject-dialog {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.reject-task {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.reject-error {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--danger);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/acceptance/acceptance.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
    post: vi.fn(),
  };
});

vi.mock('./acceptanceApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./acceptanceApi')>();
  return {
    ...actual,
    getQueue: vi.fn(),
    batchPass: vi.fn(),
    rejectTask: vi.fn(),
    getEvidence: vi.fn(),
    downloadAttachment: vi.fn(),
  };
});

vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import AcceptanceView from '../../views/AcceptanceView.vue';
import {
  batchPass,
  getQueue,
  passTask,
  rejectTask,
} from './acceptanceApi';
import { post } from '../../api/client';
import { confirmAction } from '@/utils/confirm';
import type { AcceptanceQueueItem } from './acceptanceApi';
import { useSessionStore } from '../../stores/session';

const mockedQueue = vi.mocked(getQueue);
const mockedBatch = vi.mocked(batchPass);
const mockedReject = vi.mocked(rejectTask);
const mockedPost = vi.mocked(post);
const mockedConfirmAction = vi.mocked(confirmAction);

const ITEMS: AcceptanceQueueItem[] = [
  {
    taskId: '1',
    taskNo: 'T-1',
    title: '任务一',
    ownerId: '10',
    ownerName: '张三',
    category: 'A',
    workTypeCode: 'A_S',
    submittedAt: '2026-12-12T10:00:00Z',
    evidenceText: '证'.repeat(60),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: false,
    dueAt: '2026-12-20',
  },
  {
    taskId: '2',
    taskNo: 'T-2',
    title: '任务二',
    ownerId: '11',
    ownerName: '李四',
    category: 'B',
    workTypeCode: 'B_S',
    submittedAt: '2026-12-12T11:00:00Z',
    evidenceText: '证'.repeat(55),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: true,
    dueAt: '2026-12-21',
  },
];

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const baseGlobal = { stubs: { Teleport: TeleportStub } };

function mountView(permissions: string[] = ['acceptance.review']): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(AcceptanceView, {
    global: { ...baseGlobal, plugins: [pinia, ElementPlus] },
  });
}

async function selectAll(wrapper: VueWrapper): Promise<void> {
  const checkbox = wrapper.find('.el-table__header input[type="checkbox"]');
  if (!checkbox.exists()) throw new Error('未找到全选复选框');
  await checkbox.setValue(true);
  await flushPromises();
}

async function openMoreMenu(wrapper: VueWrapper, rowIndex = 0): Promise<void> {
  const triggers = wrapper.findAll('.more-trigger');
  if (!triggers[rowIndex]) throw new Error(`未找到第 ${rowIndex} 行更多按钮`);
  await triggers[rowIndex].trigger('click');
  await flushPromises();
  await nextTick();
}

function findDropdownItem(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const item = wrapper
    .findAll('.el-dropdown-menu__item')
    .find((candidate) => candidate.text().trim() === text);
  if (!item) throw new Error(`未找到下拉菜单项：${text}`);
  return item;
}

async function clickDropdownItem(wrapper: VueWrapper, text: string): Promise<void> {
  const item = findDropdownItem(wrapper, text);
  await item.trigger('click');
  await flushPromises();
}

async function openRejectDialog(wrapper: VueWrapper): Promise<void> {
  await openMoreMenu(wrapper, 0);
  await clickDropdownItem(wrapper, '驳回');
  await nextTick();
}

function buttonByText(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().trim() === text);
  if (!button) throw new Error(`未找到按钮：${text}`);
  return button;
}

function buttonContaining(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().includes(text));
  if (!button) throw new Error(`未找到包含文本的按钮：${text}`);
  return button;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedQueue.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedBatch.mockResolvedValue({
    accepted: 3,
    excludedSelf: 2,
    excludedSelfTaskIds: [],
  });
  mockedReject.mockResolvedValue(undefined);
  mockedPost.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('batch exclude notice', () => {
  it('批量通过后提示已排除自己的任务数', async () => {
    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      '确认批量通过已选的 2 项任务？',
      { title: '批量通过验收', confirmText: '确认通过', cancelText: '取消' },
    );
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });

  it('点击批量通过未确认不调用 batchPass，确认后调用一次', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);

    mockedConfirmAction.mockResolvedValueOnce(true);
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('pass confirmation', () => {
  it('点击行内通过未确认不调用 passTask，确认后调用一次', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedPost).not.toHaveBeenCalledWith('/acceptance/1/accept', {
      body: {},
    });
    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);

    mockedConfirmAction.mockResolvedValueOnce(true);
    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });

  it('点击通过弹确认框，确认后调用 passTask 一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      '确认通过任务 T-1 任务一 的验收？',
      { title: '通过验收', confirmText: '确认通过', cancelText: '取消' },
    );
    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });

  it('点击通过弹确认框，取消后不调用 passTask', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);
    expect(mockedPost).not.toHaveBeenCalled();
  });
});

describe('reject reason', () => {
  it('驳回原因为空时禁用，填写后调用 rejectTask', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openRejectDialog(wrapper);

    expect(wrapper.text()).toContain('驳回原因不能为空');

    const confirm = buttonByText(wrapper, '确认驳回');
    expect(confirm.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据不足，请补充');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeUndefined();

    await confirm.trigger('click');
    await flushPromises();

    expect(mockedReject).toHaveBeenCalledWith('1', '证据不足，请补充');
  });

  it('驳回原因少于最少字数时禁用，达到最少字数后可用', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openRejectDialog(wrapper);

    const confirm = buttonByText(wrapper, '确认驳回');
    expect(confirm.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('驳回原因至少 5 字');

    await wrapper.find('textarea').setValue('证据充足啊');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeUndefined();
  });
});

describe('acceptance api request body', () => {
  it('accept 请求体为 {}', async () => {
    await passTask('1');
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});

describe('batch pass confirmation', () => {
  it('批量通过确认后调用 batchPass 一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('permission', () => {
  it('无验收权限时显示无权限空状态，不渲染表格', async () => {
    const wrapper = mountView([]);
    await flushPromises();

    expect(wrapper.text()).toContain('没有验收权限');
    expect(wrapper.find('.el-table').exists()).toBe(false);
  });
});

describe('overdue highlight', () => {
  it('逾期任务的任务编号标红', async () => {
    mockedQueue.mockResolvedValue({
      items: [{ ...ITEMS[0], dueAt: '2020-01-01' }],
      page: 1,
      pageSize: 20,
      total: 1,
    });

    const wrapper = mountView();
    await flushPromises();

    const taskNo = wrapper.find('.task-no.is-overdue-text');
    expect(taskNo.exists()).toBe(true);
    expect(taskNo.text()).toBe('T-1');
  });
});
<<<END>>>