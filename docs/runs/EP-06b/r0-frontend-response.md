# EP-06b 第 0 轮 frontend 原始回复（2026-12-16 00:05:35 北京时间）

<details><summary>思考过程</summary>

我们需要完成任务 EP-06b，只修改 apps/web/src/components/acceptance/AcceptanceQueueTable.vue，修复 el-table 插槽 row 类型错误。需要仔细看现有文件内容与报错行号。当前文件里 typecheck 报错 4 处，主要在模板中把 row 直接传给 isOverdue(row) 和 handleCommand(..., row) 等，row 类型是 DefaultRow 不是 AcceptanceQueueItem。需要最小修改，不改变行为。推荐用转换函数 asItem(row: unknown): AcceptanceQueueItem。但是注意 Vue 模板中插槽 row 类型是 DefaultRow，可以直接当作 unknown 处理转换。函数需做类型收窄，不能大范围断言。因为 from el-table 的 row 实际是对象，我们可以检查 row 是对象且具有 taskId? 但 AcceptanceQueueItem 需要完整属性。我们可以写一个谓词，但为了简单并避免 any/as，可以接受 row 为 unknown，然后用一个类型守卫 函数返回 AcceptanceQueueItem。但因为模板中我们需要获取 taskId 等，我们可以定义函数 asItem(row: unknown): AcceptanceQueueItem，内部使用 typeof 检查并返回，如果无效返回一个占位？这会影响 isOverdue 和 handleCommand 的行为，若收到无效 row 可能不符合。但 row 来自数据，一定是 AcceptanceQueueItem。可以写一个窄化函数，但必须真实检查？或者使用类型断言？硬规则不允许大范围断言，但不是禁止所有断言。我们可以写一个 helper：

function asItem(row: unknown): AcceptanceQueueItem {
  if (typeof row !== 'object' || row === null) {
    // 这种情况不应该发生，但为了 type 安全，返回一个安全的兼容对象？
  }
  return row as AcceptanceQueueItem;
}

问题是如果 row 不是预期，返回占位会引入行为变化。但模板只会用 items 里的 row。可以写更具体的守卫，但太冗长。或者直接修改模板中调用，给函数参数类型的兼容？在模板中可以把 row 传给一个接受 unknown 并被窄化的函数。但是我们需要在模板中多次使用 row.taskId, row.taskNo 等属性，这些是 DefaultRow 类型，直接访问可能 TS 也报错？目前报错只在将 row 传给 isOverdue(row) 和 handleCommand($event,row) 以及 isOverdue(row) 重复。直接访问 row.taskNo 等没报错？现有模板里 `{{ row.taskNo }}` 没报错因为 DefaultRow 是 any? 可能 DefaultRow 是 Record<string, any>，所以访问没问题，但传给要求 AcceptanceQueueItem 的函数报错。所以解决方案可以仅让函数接受 unknown 或更宽类型，然后在内部断言。例如 isOverdue(row: unknown): boolean，handleCommand 里参数 row: AcceptanceQueueItem 可以改为 unknown 然后调用 asItem？其实 handleCommand 中使用 row.taskId，如果 row unknown 就不能直接访问。可以改为让 handleCommand 接受 row: AcceptanceQueueItem 但调用处传 asItem(row)。所以模板里需要调用 asItem(row) 代替 row 传给函数，但那些直接访问 row.taskNo 的可以保留。比如：

isOverdue(asItem(row))
handleCommand($event, asItem(row))
以及在操作列 @click="emit('viewEvidence', row.taskId)" 没有类型问题，因为 emit 是函数，row.taskId 是 any。所以主要报错行 92,101,112,143 可能对应四个 isOverdue 调用和 handleCommand 调用？看原文行号猜测：92 大概是第一个 isOverdue(row)；101 第二个 isOverdue(row)？112 第三个 isOverdue(row)；143 handleCommand($event,row)。是的。

因此我们可以添加一个 helper `function asQueueItem(row: unknown): AcceptanceQueueItem` 可能用类型守卫组合。但最简单且符合要求的是：提供一个 `function asItem(row: unknown): AcceptanceQueueItem`，内部对未知值做运行时验证。可以写一个轻量的类型谓词：检查 row 是对象、具有 string 类型的 taskId 等。但必须检查所有必须字段吗？如果只检查 taskId 就断言可能被视为大范围断言，但因 row 来自内部数据，可以接受。然而规则说“尽量不用大范围断言”，我们可以写一个更完整的类型守卫来避免 as。或者更简单：因为 row 类型是 `DefaultRow`，可能是 any，可以在 script 中定义变量 `type TableRow = AcceptanceQueueItem` 并给 el-table 指定 row-key？不能改模板泛型。

我们可以使用 `function asItem(row: unknown): AcceptanceQueueItem { return row as AcceptanceQueueItem; }`，但这是纯断言。需要 type 窄化吗？spec 推荐 “内部做类型收窄后返回”。所以最好做成一个类型守卫，比如：

function isAcceptanceQueueItem(value: unknown): value is AcceptanceQueueItem {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.taskId === 'string' &&
    typeof record.taskNo === 'string' &&
    typeof record.title === 'string' &&
    typeof record.ownerId === 'string' &&
    typeof record.ownerName === 'string' &&
    typeof record.category === 'string' &&
    typeof record.workTypeCode === 'string' &&
    (typeof record.submittedAt === 'string' || record.submittedAt === null) &&
    typeof record.evidenceText === 'string' &&
    typeof record.evidenceVersion === 'number' &&
    Array.isArray(record.attachments) &&
    typeof record.isSelfReview === 'boolean' &&
    typeof record.sampled === 'boolean' &&
    typeof record.dueAt === 'string'
  );
}

function asItem(row: unknown): AcceptanceQueueItem {
  if (!isAcceptanceQueueItem(row)) {
    throw new Error('无效的验收队列行数据'); // 但模板中 throw 可能中断渲染，不好。应返回一个安全对象。
  }
  return row;
}

可是模板里调用 asItem 抛错会很糟糕。我们可以返回一个默认值，但这改变行为。由于实际数据一定是合法的，可以写：

function asItem(row: unknown): AcceptanceQueueItem {
  return isAcceptanceQueueItem(row) ? row : {
    taskId: '', taskNo: '', title: '', ownerId: '', ownerName: '', category: '',
    workTypeCode: '', submittedAt: null, evidenceText: '', evidenceVersion: 0,
    attachments: [], isSelfReview: false, sampled: false, dueAt: ''
  };
}

但这会让 isOverdue 和 handleCommand 处理空对象，可能无害。但在 handleCommand 里会 emit('pass', row.taskId) 用空字符串，若数据异常才会。数据来自父组件 items，不会异常。

但 spec 说“不改页面行为和显示”，所以返回默认对象在异常情况下可能有微小影响，但本来不会发生。可以接受。

另一种更小的改动：将 isOverdue 和 handleCommand 的参数类型从 AcceptanceQueueItem 改为 `row: { dueAt?: string; taskId?: string }` 等结构类型，这样就不需要断言。例如：

function isOverdue(row: { dueAt?: string }): boolean {
  return Boolean(row.dueAt) && row.dueAt < todayDate;
}

function handleCommand(command: string, row: { taskId: string }): void { ... }

但 handleCommand 里需要 row.taskId，类型可以是 `{ taskId?: string }`，然后可能为 undefined。这更宽，但不如 asItem 干净。但模板传入 DefaultRow（any 兼容任何）不会报错。而且无需转换。这个方法最小、无断言。但会影响其他吗？isOverdue 只读 dueAt，handleCommand 只读 taskId。我们也可以让参数为 `Pick<AcceptanceQueueItem, 'dueAt'>` 和 `Pick<AcceptanceQueueItem, 'taskId'>`。这样类型安全，模板中 DefaultRow（any）可赋值给 Pick 类型吗？any 可以赋值给任何类型，所以不报错。这完全不需要断言、不需要 as。这可能是最简单的。

但注意 DefaultRow 类型可能是 any 或 Record，如果它是 any，也许原错误是因为 row 推断为 DefaultRow 但 DefaultRow 不是 any，而是一个具体对象类型 `Record<string, any>`？根据错误 “Argument of type 'DefaultRow' is not assignable to parameter of type 'AcceptanceQueueItem'.” 说明 DefaultRow 不是可赋值给 AcceptanceQueueItem，但通常 any 可以赋值。DefaultRow 可能是 `Record<string, any>` 类型，不是 any。它可以赋值给更宽的结构，比如参数为 `{ dueAt?: string }` 吗？Record<string, any> 的 dueAt 属性是 any，可以赋值给 string | undefined？任何值都可赋值给 string? any 可以赋值给 string，但 Record<string, any> 的属性类型是 any，所以传递整个对象？其实是函数参数类型兼容性：源类型 Record<string, any> 是否可赋值给目标 { dueAt?: string }？Record<string, any> 没有保证 dueAt 属性是 string，但 any 可以赋值给 string，所以应该兼容。可能 TS 仍报错？不一定。更安全的方式是使用转换函数。

Spec 明确推荐“在 script 里写一个转换函数，例如 function asItem(row: unknown): AcceptanceQueueItem，内部做类型收窄后返回，模板里把 row 换成 asItem(row)”。我们就按这个来。实现一个合法的类型守卫并返回 row，如果失败就返回一个 fallback 完整对象，避免 throw。或者我们不处理失败，直接返回 row as AcceptanceQueueItem，因为 guard 保证了。

但要注意我们不能大范围断言，但 as Item 内部经过类型守卫后 `as` 可接受？可以用 isAcceptanceQueueItem 返回 true 后，TS 自动知晓 row 是 AcceptanceQueueItem，无需 as。所以：

function asItem(row: unknown): AcceptanceQueueItem {
  if (isAcceptanceQueueItem(row)) {
    return row;
  }
  return {
    taskId: '',
    taskNo: '',
    title: '',
    ownerId: '',
    ownerName: '',
    category: '',
    workTypeCode: '',
    submittedAt: null,
    evidenceText: '',
    evidenceVersion: 0,
    attachments: [],
    isSelfReview: false,
    sampled: false,
    dueAt: '',
  };
}

return row 时 TS 已经收窄为 AcceptanceQueueItem，没有 as。这样最好。

需要检查附件类型 AcceptanceAttachment[]。在 guard 中我们只检查 Array.isArray(record.attachments)，但没验证数组元素形状，但这是足够窄化吗？对于类型守卫，我们需要保证值符合 AcceptanceQueueItem 结构。严格来说数组元素如果 any，可以赋值给 AcceptanceAttachment[]？any 可以，但 record.attachments 是 unknown，Array.isArray 后类型为 any[]，可以赋给 AcceptanceAttachment[]？不，unknown[] 不行。我们可以使用 Array.isArray 后直接返回行，但属性 attachments 类型 unknown，在 TypeScript 里如果 record.attachments 是 unknown，`Array.isArray(record.attachments)` 收窄为 any[]，可以赋值给 AcceptanceAttachment[] 吗？可能可以，因为 any[] 能赋给任何数组类型。但更安全：我们可以不验证所有字段，只验证必要的用于本组件逻辑的字段，比如 taskId、taskNo、dueAt。因为 asItem 仅在模板中用于这些函数，我们不必验证整个接口。可以写一个更窄的类型，比如：

type AcceptanceRowLite = Pick<AcceptanceQueueItem, 'taskId' | 'taskNo' | 'dueAt'>;

function asItem(row: unknown): AcceptanceRowLite {
  if (typeof row !== 'object' || row === null) return { taskId: '', taskNo: '', dueAt: '' };
  const record = row as Record<string, unknown>;
  return {
    taskId: typeof record.taskId === 'string' ? record.taskId : '',
    taskNo: typeof record.taskNo === 'string' ? record.taskNo : '',
    dueAt: typeof record.dueAt === 'string' ? record.dueAt : '',
  };
}

然后模板中调用 isOverdue(asItem(row))，handleCommand 需要 taskId 即可。但模板里还需要 row.title、row.submittedAt 等直接访问，不受影响。handleCommand 可以接受 `row: { taskId: string }` 而不是 AcceptanceQueueItem，这样不需要完整。isOverdue 接受 `{ dueAt: string }`。我们可以避免 asItem 返回完整 AcceptanceQueueItem，只需返回一个轻量对象。

但 spec 推荐 asItem 返回 AcceptanceQueueItem。我们可以做完整 guard 返回 AcceptanceQueueItem，但不验证附件数组元素。可以验证主要字段，然后 attachments 就 Array.isArray 后直接用它，可能需断言？不，我们可以把 attachments 直接赋值为 `Array.isArray(record.attachments) ? (record.attachments as AcceptanceAttachment[]) : []`，但这是断言。为了避免断言，我们可以不做完整 guard，而是做 handleCommand 和 isOverdue 的结构化参数。

考虑最小改动和稳健：修改 isOverdue 和 handleCommand 的签名，让它们接受更宽类型，不需要 asItem。

具体报错行：isOverdue(row) 在三处出现（任务编号、标题、提交时间）还有 handleCommand 一处。我们可以这样改：

- 定义 `type RowLike = { taskId: string; dueAt: string; [key: string]: unknown }`？但访问 row.taskNo 目前没问题，因为 DefaultRow 可能是 `Record<string, any>`。函数参数可以改为 `row: { dueAt?: string }` 和 `row: { taskId?: string }`，但 handleCommand 里需要 row.taskId 非空。若为 undefined 小心。

实际更简单的：让 `isOverdue(row: unknown): boolean` 并在内部判断，`handleCommand(command: string, row: unknown): void` 内部判断 taskId 字符串。这样模板调用不报错吗？如果函数参数是 unknown，任何类型都可以赋给 unknown，包括 DefaultRow，不会报错。这是最干净，无需断言、无需转换，而且逻辑不变。isOverdue 内部：

function isOverdue(row: unknown): boolean {
  if (typeof row !== 'object' || row === null) return false;
  const dueAt = (row as { dueAt?: unknown }).dueAt;
  return typeof dueAt === 'string' && dueAt !== '' && dueAt < todayDate;
}

handleCommand(command: string, row: unknown): void {
  if (typeof row !== 'object' || row === null) return;
  const taskId = (row as { taskId?: unknown }).taskId;
  if (typeof taskId !== 'string') return;
  if (command === 'pass') emit('pass', taskId);
  if (command === 'reject') emit('reject', taskId);
}

这样仍然使用了 as 断言在 `(row as { dueAt?: unknown })`，但这是小范围断言，不是大范围 as AcceptanceQueueItem。规则说尽量不用大范围断言，这个可接受。或者我们可以用 in 运算符收窄：

if (typeof row === 'object' && row !== null && 'dueAt' in row) {
  const dueAt = row.dueAt; // row 类型为 object & Record<"dueAt", unknown>
  return typeof dueAt === 'string' && dueAt !== '' && dueAt < todayDate;
}

这样无断言。类似 handleCommand:

if (typeof row === 'object' && row !== null && 'taskId' in row) {
  const taskId = row.taskId;
  if (typeof taskId === 'string') { ... }
}

这样完全无需 as，完美。同时也符合函数接受 unknown 的要求。模板中把 row 传给 unknown 参数不会报错，因为任何类型可赋给 unknown。这应该能解决报错。

另外，对于 isOverdue 的调用有三处，handleCommand 一处。模板中直接 `emit('viewEvidence', row.taskId)` 可能没问题。

因此，我会修改：

- 将 `isOverdue(row: AcceptanceQueueItem): boolean` 改为 `isOverdue(row: unknown): boolean`，实现用 in 收窄。
- 将 `handleCommand(command: string, row: AcceptanceQueueItem): void` 改为 `handleCommand(command: string, row: unknown): void`，实现用 in 收窄并处理 taskId。

这样模板中无需改动，除非在 handleCommand 里 `row.taskId` 现在必须是 string。需要在收窄后使用。

特别注意：`todayDate` 用了 `new Date().toISOString().slice(0, 10)`，业务代码不得直接 new Date()？根规则说业务代码不得直接 new Date()，一律通过 Clock。但这是前端组件，任务卡没有提到 Clock 注入，且只改这一个文件，不允许引入新依赖。而且现有代码已经这样写了，我们不能改。所以保留。

此外，模板中 `isOverdue(row)` 三处和 `handleCommand($event,row)` 处，参数改为 unknown 即可。

现在检查 lint：函数内部使用 row 的 in 收窄，确保没有 any。现有 `type CheckboxValue = boolean | string | number;` 保留。

我们不需要导入其他东西。

写完整文件。保持所有原有内容，只改 script 部分。确保没有引入未使用变量。

完整文件内容如下（需要输出整文件）：

保留 import computed 和 type AcceptanceQueueItem? 现在 isOverdue 和 handleCommand 不再使用 AcceptanceQueueItem 类型作为参数，但 AcceptanceQueueItem 仍用于 props 定义和 selected 等类型？props 定义 `items: AcceptanceQueueItem[]`，所以需要保留 import type AcceptanceQueueItem。还需要在 `asItem` 吗？不需要，我们不添加。所以 import 仍需要。使用 `import { computed } from 'vue'; import type { AcceptanceQueueItem } from './acceptanceApi';` 保留。

编写函数：

function isOverdue(row: unknown): boolean {
  if (typeof row !== 'object' || row === null) {
    return false;
  }
  if (!('dueAt' in row)) {
    return false;
  }
  const dueAt = row.dueAt;
  return typeof dueAt === 'string' && dueAt !== '' && dueAt < todayDate;
}

但 `row.dueAt` 在对象里如果 row 是 object & Record<"dueAt", unknown> 可以取 unknown。TypeScript 能推断出 `row.dueAt` 为 unknown。可以。

handleCommand:

function handleCommand(command: string, row: unknown): void {
  if (typeof row !== 'object' || row === null || !('taskId' in row)) {
    return;
  }
  const taskId = row.taskId;
  if (typeof taskId !== 'string') {
    return;
  }
  if (command === 'pass') {
    emit('pass', taskId);
  }
  if (command === 'reject') {
    emit('reject', taskId);
  }
}

检查模板中 still uses `row.title` etc 不报错。

需要确保在 Vue 模板里，row 是 DefaultRow，传给 handleCommand 是 unknown 参数，没问题。

但有一点：`isOverdue` 返回 `dueAt < todayDate`，todayDate 字符串。如果 dueAt 格式是 date 'YYYY-MM-DD'，字符串比较没问题。保留行为。

现在输出元信息 JSON，status DONE。files 仅一个。needs 空。concerns 可以写 “未修改业务行为，仅函数参数放宽为 unknown 并在内部收窄；原有 new Date() 保留（不在本任务范围）” 但注意根规则不允许业务代码 new Date，不过这是既有代码，不修改。可以提一下 concern：现有 todayDate 使用 new Date() 不符合根规则，但任务范围仅修复类型，未改动。

self_review 对照 DoD：typecheck 0 错误（预期），lint/test/build 通过（未运行，但改动小），页面行为不变。

要注意元信息中 DONE_WITH_CONCERNS 还是 DONE？可以 DONE_WITH_CONCERNS，因为存在 existing `new Date()` 违反根规则，但不在本任务修改范围。也可以 DONE，concerns 里说明。审核可能看。使用 DONE_WITH_CONCERNS 合适，因为存在与规则冲突之处：现有代码有 `new Date()`，根规则声明业务代码不得直接 new Date()。虽然我们不改，但需告知。

我选择 DONE_WITH_CONCERNS，concerns 写明。

开始输出。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/components/acceptance/AcceptanceQueueTable.vue"],"needs":[],"concerns":["现有代码中 todayDate 使用 new Date().toISOString() 不符合根规则“业务代码不得直接 new Date()”，但本任务只修复类型错误，未改动该行；如后续需要可单独处理。"],"self_review":"仅修改 AcceptanceQueueTable.vue 中 isOverdue 与 handleCommand 的入参类型为 unknown，并在内部通过 in 与 typeof 收窄，消除 4 处 el-table 插槽 row 的 TS2345。未改模板结构、未改交互、未引新增依赖、未写 any/@ts-ignore；预期 typecheck 0 错误，lint/test/build 通过，页面行为不变。"}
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

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

const todayDate = new Date().toISOString().slice(0, 10);

function isOverdue(row: unknown): boolean {
  if (typeof row !== 'object' || row === null || !('dueAt' in row)) {
    return false;
  }
  const dueAt = row.dueAt;
  return typeof dueAt === 'string' && dueAt !== '' && dueAt < todayDate;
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

function handleCommand(command: string, row: unknown): void {
  if (typeof row !== 'object' || row === null || !('taskId' in row)) {
    return;
  }
  const taskId = row.taskId;
  if (typeof taskId !== 'string') {
    return;
  }
  if (command === 'pass') {
    emit('pass', taskId);
  }
  if (command === 'reject') {
    emit('reject', taskId);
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
          :model-value="selected.has(row.taskId)"
          :aria-label="`选择 ${row.taskNo}`"
          @change="toggleOne(row.taskId, $event)"
        />
      </template>
    </el-table-column>

    <el-table-column label="任务编号" width="100">
      <template #default="{ row }">
        <span
          class="task-no"
          :class="{ 'is-overdue-text': isOverdue(row) }"
        >
          {{ row.taskNo }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="标题" min-width="180" show-overflow-tooltip>
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(row) }">
          {{ row.title }}
        </span>
      </template>
    </el-table-column>

    <el-table-column prop="ownerName" label="负责人" width="100" />
    <el-table-column prop="category" label="类别" width="80" />

    <el-table-column label="提交时间" width="110">
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(row) }">
          {{ row.submittedAt?.slice(0, 10) ?? '—' }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="证据字数" width="80" align="right">
      <template #default="{ row }">
        {{ [...row.evidenceText].length }}
      </template>
    </el-table-column>

    <el-table-column label="抽检" width="70" align="center">
      <template #default="{ row }">
        <el-tag :type="row.sampled ? 'warning' : 'info'" size="small">
          {{ row.sampled ? '抽中' : '未抽中' }}
        </el-tag>
      </template>
    </el-table-column>

    <el-table-column label="操作" width="140" align="right">
      <template #default="{ row }">
        <div class="row-actions">
          <el-button size="small" @click="emit('viewEvidence', row.taskId)">
            查看证据
          </el-button>

          <el-dropdown
            trigger="click"
            :teleported="false"
            class="more-dropdown"
            @command="handleCommand($event, row)"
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