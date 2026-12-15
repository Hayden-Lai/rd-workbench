# EP-06 第 0 轮 product 原始回复（2026-12-15 16:34:01 北京时间）

# 验收中心与证据详情迁移到 Element Plus —— 详细规格

## 1 目标与范围

把「验收中心」页面（`AcceptanceView.vue`）及其三个子组件从手写基础组件迁移到 Element Plus，并按 Plane 观感重做交互。后端接口、请求参数、返回字段一律不变。

**范围**：
- 队列表格：紧凑行、复选框批量、状态小圆点、逾期标红
- 筛选条 + 分页
- 主按钮：行内「查看证据」、批量区「批量通过」（主按钮，需确认）；其余操作收进「更多」菜单
- 证据详情：右侧抽屉（el-drawer），顶部任务信息、证据说明、附件列表，底部固定「通过」（主按钮，二次确认）和「打回」（红色，必填意见）
- 权限：无权限看不到入口按钮（路由守卫不改）；页面内无权限按钮 `v-if` 隐藏
- 禁止 `window.prompt/confirm/alert`，禁止 BaseModal

**不做**：
- 不改 `acceptanceApi.ts`、`api/` 目录、`router`、`stores`、其他 views
- 不改后端接口、请求参数、返回字段
- 不做看板拖拽

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/AcceptanceView.vue` | 整页重写：移除 BaseButton/BaseEmpty/BaseError/BaseLoading/BaseModal 引用；改用 el-table、el-select、el-input、el-pagination、el-drawer、el-dialog、el-dropdown、ElMessage、confirmAction/confirmDanger；分页状态；批量选择状态；证据抽屉状态 |
| `apps/web/src/components/acceptance/AcceptanceQueueTable.vue` | 重写为 el-table 封装：props 不变，emit 不变；内部用 el-table、el-table-column、el-checkbox、el-tag、el-dropdown；状态小圆点 + 文字；逾期标红 |
| `apps/web/src/components/acceptance/RejectDialog.vue` | 重写为 el-dialog + el-form：props 不变，emit 不变；意见必填，最少字数规则（见 §6）；用 ElMessage 提示 |
| `apps/web/src/components/acceptance/EvidenceDialog.vue` | 重写为 el-drawer：props 不变，emit 不变；顶部任务信息、证据说明、附件列表；底部固定「通过」「打回」按钮 |
| `apps/web/src/components/acceptance/acceptance.spec.ts` | 更新受影响的用例（保留用例名）；新增：通过需确认、打回意见为空禁用、批量通过确认后调用一次 |

**不新建文件**。所有改动在上述 5 个文件内。

---

## 3 现有代码原文摘录

### 3.1 `acceptanceApi.ts` 导出的函数签名与类型（原样复制，出处：`apps/web/src/components/acceptance/acceptanceApi.ts`）

```ts
export interface AcceptanceAttachment {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  downloadUrl: string;
}

export interface AcceptanceQueueItem {
  taskId: string;
  taskNo: string;
  title: string;
  ownerId: string;
  ownerName: string;
  category: string;
  workTypeCode: string;
  submittedAt: string | null;
  evidenceText: string;
  evidenceVersion: number;
  attachments: AcceptanceAttachment[];
  isSelfReview: boolean;
  sampled: boolean;
  dueAt: string;
}

export async function getQueue(params: {
  page?: number;
  pageSize?: number;
  status?: string;
}): Promise<{
  items: AcceptanceQueueItem[];
  page: number;
  pageSize: number;
  total: number;
}>

export async function batchPass(taskIds: string[]): Promise<{
  accepted: number;
  excludedSelf: number;
  excludedSelfTaskIds: string[];
}>

export function passTask(taskId: string): Promise<unknown>

export function rejectTask(taskId: string, reason: string): Promise<unknown>

export async function getEvidence(taskId: string): Promise<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
}>

export function downloadAttachment(attachmentId: string): void
```

### 3.2 `confirm.ts` 函数签名（原样复制，出处：`apps/web/src/utils/confirm.ts`，EP-00 新增）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.3 `usePermission` 签名（原样复制，出处：`apps/web/src/composables/usePermission.ts`）

```ts
export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);
  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }
  return { hasPermission, permissions };
}
```

### 3.4 现有 `AcceptanceView.vue` 的状态与操作规则（原样摘录，出处：`apps/web/src/views/AcceptanceView.vue`）

```ts
const { hasPermission } = usePermission();
const canReview = computed(() => hasPermission('acceptance.review'));

const items = ref<AcceptanceQueueItem[]>([]);
const selectedIds = ref<string[]>([]);
const loading = ref(false);
const error = ref('');
const status = ref('pending');
const search = ref('');
const notice = ref('');
const actionError = ref('');

const rejectVisible = ref(false);
const rejectTarget = ref<AcceptanceQueueItem | null>(null);
const evidenceVisible = ref(false);
const evidenceTaskId = ref('');
const evidenceData = ref<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
} | null>(null);

const passConfirmVisible = ref(false);
const passConfirmTarget = ref<AcceptanceQueueItem | null>(null);
const batchConfirmVisible = ref(false);
const pendingBatchIds = ref<string[]>([]);
```

**现有操作规则**：
- `load()`：`if (!canReview.value) return;` 然后 `getQueue({ status, page: 1, pageSize: 100 })`
- `openPassConfirm(taskId)`：从 `visibleItems` 找目标，设置 `passConfirmTarget` 和 `passConfirmVisible`
- `executePass(taskId)`：`passTask(taskId)` → `notice = '已通过 1 项'` → `load()`
- `confirmPass()`：关弹窗 → `executePass`
- `openBatchConfirm()`：`selectedIds.length === 0` 时 return；`pendingBatchIds = [...selectedIds]`
- `executeBatchPass(taskIds)`：`batchPass(taskIds)` → `notice = '已通过 X 项，已排除 Y 项自己的任务'` → `load()`
- `confirmBatchPass()`：关弹窗 → `executeBatchPass`
- `openReject(taskId)`：找目标 → `rejectVisible = true`
- `confirmReject(reason)`：`rejectTask(taskId, reason)` → 关弹窗 → `notice = '已驳回 1 项'` → `load()`
- `canReviewEvidence`：`canReview && status === 'pending' && visibleItems.some(item => item.taskId === evidenceTaskId)`
- `passFromEvidence()`：关证据弹窗 → `openPassConfirm(evidenceTaskId)`
- `rejectFromEvidence()`：关证据弹窗 → `openReject(evidenceTaskId)`
- `openEvidence(taskId)`：`getEvidence(taskId)` → 设置 `evidenceData`、`evidenceTaskId`、`evidenceVisible = true`

### 3.5 现有 `AcceptanceQueueTable.vue` 的 props/emit（原样摘录，出处：`apps/web/src/components/acceptance/AcceptanceQueueTable.vue`）

```ts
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
```

### 3.6 现有 `RejectDialog.vue` 的 props/emit（原样摘录，出处：`apps/web/src/components/acceptance/RejectDialog.vue`）

```ts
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
```

### 3.7 现有 `EvidenceDialog.vue` 的 props/emit（原样摘录，出处：`apps/web/src/components/acceptance/EvidenceDialog.vue`）

```ts
withDefaults(
  defineProps<{
    canReview?: boolean;
    visible?: boolean;
    evidence?: {
      text: string;
      version: number;
      attachments: AcceptanceAttachment[];
    } | null;
  }>(),
  { visible: false, evidence: null, canReview: false },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  pass: [];
  reject: [];
}>();
```

### 3.8 现有 `acceptance.spec.ts` 的 mock 与挂载方式（原样摘录，出处：`apps/web/src/components/acceptance/acceptance.spec.ts`）

```ts
vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, get: vi.fn(), post: vi.fn() };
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

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = { stubs: { Teleport: TeleportStub } };

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions: ['acceptance.review'] });
  return mount(AcceptanceView, { global: { ...global, plugins: [pinia] } });
}
```

---

## 4 页面与交互定义

### 4.1 页面整体结构（`AcceptanceView.vue`）

```
┌─────────────────────────────────────────────┐
│ 验收中心                                     │
│ 审核待验收任务，查看证据并通过或驳回          │
├─────────────────────────────────────────────┤
│ [状态筛选 el-select] [搜索 el-input] [批量通过 el-button primary] │
│ 提示条（成功/失败）                          │
│ [AcceptanceQueueTable]                      │
│ [el-pagination]                             │
├─────────────────────────────────────────────┤
│ 证据抽屉（el-drawer，右侧）                  │
│ 驳回弹窗（el-dialog）                        │
└─────────────────────────────────────────────┘
```

### 4.2 页面数据四态

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton`（表格骨架，行数 5） |
| 错误 | `loading === false && error !== ''` | `el-empty` + 错误文案 + 「重试」按钮（点击调 `load()`） |
| 空 | `loading === false && error === '' && items.length === 0` | `el-empty`，描述「没有待验收的任务」，下方小字「工程师提交验收后会出现在这里」 |
| 有数据 | `loading === false && error === '' && items.length > 0` | `AcceptanceQueueTable` |

**判断顺序**：先判断 `loading`，再判断 `error`，再判断 `items.length`。

### 4.3 筛选条

| 控件 | 类型 | 绑定 | 行为 |
|---|---|---|---|
| 状态 | `el-select` | `status` | 选项：待验收（pending）、已通过（accepted）、已驳回（rejected）；`@change="load"` |
| 搜索 | `el-input`（带搜索图标） | `search` | `placeholder="按任务编号或标题搜索"`；`clearable`；输入即时过滤（computed），不发请求 |
| 批量通过 | `el-button type="primary"` | — | 文案：`批量通过（N）`，N 为 `selectedIds.length`；`disabled` 当 `selectedIds.length === 0`；点击 → `openBatchConfirm()` |

### 4.4 分页

- `el-pagination`，`layout="prev, pager, next, total"`，`total` 来自 `getQueue` 返回的 `total`
- `page-size` 固定 20（与 `getQueue` 默认一致）
- `current-page` 绑定 `page` ref（新增，初始 1）
- `@current-change="handlePageChange"`：更新 `page` 并调 `load()`

**新增状态**：
```ts
const page = ref(1);
const total = ref(0);
```

**修改 `load()`**：
```ts
async function load(): Promise<void> {
  if (!canReview.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await getQueue({ status: status.value, page: page.value, pageSize: 20 });
    items.value = response.items;
    total.value = response.total;
    selectedIds.value = [];
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}
```

### 4.5 队列表格（`AcceptanceQueueTable.vue`）

**列定义**：

| 列 | 宽度 | 内容 |
|---|---|---|
| 选择 | 40px | `el-checkbox`，全选在表头，单选在行内 |
| 任务编号 | 100px | `item.taskNo`，等宽字体 |
| 标题 | 自适应 | `item.title` |
| 负责人 | 100px | `item.ownerName` |
| 类别 | 80px | `item.category` |
| 提交时间 | 110px | `item.submittedAt?.slice(0, 10) ?? '—'` |
| 证据字数 | 80px | `[...item.evidenceText].length` |
| 抽检 | 70px | `el-tag`：`sampled ? '抽中' : '未抽中'`，颜色 `warning` / `info` |
| 状态 | 90px | 小圆点 + 文字（见下） |
| 操作 | 120px | 「查看证据」按钮 + 「更多」下拉 |

**状态小圆点**：
- 圆点直径 8px，`border-radius: 50%`，行内块，与文字间距 6px
- 颜色映射（用 CSS 变量）：
  - 待验收（`status === 'pending'`）：`var(--warn)` 琥珀色
  - 已通过（`status === 'accepted'`）：`var(--success)` 绿色
  - 已驳回（`status === 'rejected'`）：`var(--danger)` 红色
- 文字：待验收 / 已通过 / 已驳回

**逾期标红**：
- 判断：`item.dueAt && item.dueAt < 今天日期 && status === 'pending'`
- 今天日期用 `new Date().toISOString().slice(0, 10)`（前端取当前时间用这个封装，不要用 `new Date()` 直接比较）
- 逾期时：任务编号、标题、提交时间三列文字颜色 `var(--danger)`，加粗

**行内操作**：
- 「查看证据」：`el-button size="small"`，点击 `emit('viewEvidence', item.taskId)`
- 「更多」：`el-dropdown`，触发方式 `click`，菜单项：
  - 「通过」：点击 `emit('pass', item.taskId)`
  - 「驳回」：点击 `emit('reject', item.taskId)`

**复选框**：
- 全选：`el-checkbox` 在表头，`v-model` 绑定 `allSelected` computed，`@change="toggleAll"`
- 单选：`el-checkbox` 在行内，`v-model` 绑定 `selected.has(item.taskId)`，`@change="toggleOne(item.taskId, $event)"`
- `toggleAll` 和 `toggleOne` 逻辑保持现有实现不变

**表格样式**：
- `el-table` 加 `size="small"`（行高约 40px）
- 表头浅灰底（`--surface-2`），行悬停浅底
- 数字列（证据字数）右对齐

### 4.6 证据抽屉（`EvidenceDialog.vue` 重写为 el-drawer）

**结构**：
```
┌──────────────────────────────────────┐
│ 证据详情                    [关闭 X]  │
├──────────────────────────────────────┤
│ 任务信息区                           │
│  任务编号 / 标题 / 负责人 / 提交时间  │
├──────────────────────────────────────┤
│ 证据说明                             │
│  [证据文本，pre-wrap，可滚动]         │
├──────────────────────────────────────┤
│ 附件列表                             │
│  [文件名] [大小] [下载按钮]          │
│  或 el-empty「暂无附件」             │
├──────────────────────────────────────┤
│ 底部固定操作栏                       │
│  [打回 danger] [通过 primary]        │
└──────────────────────────────────────┘
```

**props 不变**：`canReview`、`visible`、`evidence`

**emit 不变**：`update:visible`、`pass`、`reject`

**任务信息区**：需要从父组件传入任务信息。**新增 prop**：
```ts
task?: AcceptanceQueueItem | null;
```
父组件 `AcceptanceView.vue` 传入 `:task="evidenceTask"`，其中 `evidenceTask` 是新增 ref，在 `openEvidence` 时设置。

**附件下载**：`downloadAttachment(attachment.id)`，保持现有实现。

**底部操作栏**：
- `v-if="canReview"` 时显示
- 「打回」：`el-button type="danger"`，点击 `emit('reject')`
- 「通过」：`el-button type="primary"`，点击 `emit('pass')`
- 操作栏 `position: sticky; bottom: 0; background: var(--surface); border-top: 1px solid var(--border); padding: 12px 0;`

### 4.7 驳回弹窗（`RejectDialog.vue` 重写为 el-dialog + el-form）

**结构**：
```
┌──────────────────────────────┐
│ 驳回验收                     │
├──────────────────────────────┤
│ 任务：{taskTitle}            │
│ 驳回原因 *                   │
│ [el-input type="textarea"]   │
│ 驳回原因不能为空（错误提示）  │
│ 至少 N 字（错误提示）        │
├──────────────────────────────┤
│ [取消] [确认驳回 danger]     │
└──────────────────────────────┘
```

**props 不变**：`visible`、`taskTitle`

**emit 不变**：`confirm`、`cancel`

**校验规则**：
- 必填：`trimmed.length === 0` 时禁用「确认驳回」，显示「驳回原因不能为空」
- 最少字数：`trimmed.length < MIN_REJECT_REASON_LENGTH` 时禁用，显示「驳回原因至少 N 字」
- `MIN_REJECT_REASON_LENGTH` 常量：**现有规则最少字数**。从现有代码看，`RejectDialog.vue` 只校验非空，没有最少字数。**待确认问题**：现有规则的最少字数是多少？如果需求里没有明确数字，建议设为 5 字（与常见规则一致），并在规格中写明。

**按钮**：
- 「取消」：`el-button`，点击 `emit('cancel')`
- 「确认驳回」：`el-button type="danger"`，`:disabled="invalid"`，点击 `confirm()`

### 4.8 确认弹窗（通过 / 批量通过）

**通过确认**：使用 `confirmAction`（主色确认按钮）：
```ts
async function openPassConfirm(taskId: string): Promise<void> {
  actionError.value = '';
  const target = visibleItems.value.find((item) => item.taskId === taskId) ?? null;
  if (!target) return;
  const confirmed = await confirmAction(
    `确认通过任务 ${target.taskNo} ${target.title} 的验收？`,
    { title: '通过验收', confirmText: '确认通过', cancelText: '取消' },
  );
  if (confirmed) {
    await executePass(target.taskId);
  }
}
```

**批量通过确认**：使用 `confirmAction`：
```ts
async function openBatchConfirm(): Promise<void> {
  if (selectedIds.value.length === 0) return;
  actionError.value = '';
  const ids = [...selectedIds.value];
  const confirmed = await confirmAction(
    `确认批量通过已选的 ${ids.length} 项任务？`,
    { title: '批量通过验收', confirmText: '确认通过', cancelText: '取消' },
  );
  if (confirmed) {
    await executeBatchPass(ids);
  }
}
```

**移除**：`passConfirmVisible`、`passConfirmTarget`、`batchConfirmVisible`、`pendingBatchIds` 四个 ref 不再需要。

### 4.9 成功/失败提示

- 成功：`ElMessage.success(notice.value)`，在 `executePass`、`executeBatchPass`、`confirmReject` 成功后调用
- 失败：`ElMessage.error(actionError.value)`，在 catch 中调用
- 移除页面内的 `notice` 和 `actionError` 的 `<p>` 标签展示，改用 ElMessage

---

## 5 权限矩阵

| 操作/区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 验收中心入口按钮 | 不显示 | 不显示 | 显示 | 显示 | 显示 |
| 页面内容（表格、筛选、分页） | 不显示（显示无权限空状态） | 不显示（显示无权限空状态） | 显示 | 显示 | 显示 |
| 行内「查看证据」 | — | — | 显示 | 显示 | 显示 |
| 行内「更多」→「通过」 | — | — | 显示 | 显示 | 显示 |
| 行内「更多」→「驳回」 | — | — | 显示 | 显示 | 显示 |
| 批量通过按钮 | — | — | 显示 | 显示 | 显示 |
| 证据抽屉「通过」 | — | — | 显示（仅待验收） | 显示（仅待验收） | 显示（仅待验收） |
| 证据抽屉「打回」 | — | — | 显示（仅待验收） | 显示（仅待验收） | 显示（仅待验收） |
| 复选框（批量选择） | — | — | 显示 | 显示 | 显示 |

**实现**：
- `canReview = hasPermission('acceptance.review')` 控制所有操作按钮的 `v-if`
- 无权限时：`AcceptanceView.vue` 显示 `el-empty`，描述「没有验收权限，无法访问验收中心」
- 证据抽屉的「通过」「打回」额外受 `canReviewEvidence` 控制（`canReview && status === 'pending' && 当前任务在列表中`）

---

## 6 业务规则与边界情况

### 6.1 驳回原因最少字数

- 常量 `MIN_REJECT_REASON_LENGTH = 5`（**待确认**：现有规则的最少字数是多少？）
- 校验：`trimmed.length < MIN_REJECT_REASON_LENGTH` 时禁用「确认驳回」按钮，显示「驳回原因至少 5 字」

### 6.2 逾期判断

- `item.dueAt` 格式为 `YYYY-MM-DD`（字符串）
- 今天日期：`new Date().toISOString().slice(0, 10)`
- 逾期：`item.dueAt < 今天日期 && status === 'pending'`
- 字符串比较即可（ISO 格式字典序等于时间序）

### 6.3 批量通过

- 选中 0 项时「批量通过」按钮禁用
- 确认后调用 `batchPass(ids)` 一次
- 成功后提示「已通过 X 项，已排除 Y 项自己的任务」，然后 `load()` 刷新
- 刷新后清空 `selectedIds`

### 6.4 分页

- `pageSize` 固定 20
- 切换状态筛选时重置 `page = 1`
- 搜索只过滤当前页数据（前端过滤，不发请求）

### 6.5 证据抽屉

- `openEvidence` 失败时：`ElMessage.error(messageOf(cause))`，不打开抽屉
- 证据文本为空时显示「暂无证据文本」
- 附件为空时显示 `el-empty`「暂无附件」
- 附件大小格式化：`formatSize` 保持现有实现

### 6.6 空状态

- 无权限：`el-empty`「没有验收权限，无法访问验收中心」
- 有权限但队列为空：`el-empty`「没有待验收的任务」+ 小字「工程师提交验收后会出现在这里」

---

## 7 必须新增或更新的测试用例清单

### 7.1 更新现有用例（保留用例名）

| 现有 describe/it | 更新内容 |
|---|---|
| `batch exclude notice > 批量通过后提示已排除自己的任务数` | 适配 el-table 复选框、el-dropdown、confirmAction mock |
| `batch exclude notice > 点击批量通过未确认不调用 batchPass，确认后调用一次` | 适配 confirmAction mock |
| `pass confirmation > 点击行内通过未确认不调用 passTask，确认后调用一次` | 适配 el-dropdown 菜单、confirmAction mock |
| `reject reason > 驳回原因为空时禁用，填写后调用 rejectTask` | 适配 el-dialog、el-form、最少字数校验 |
| `acceptance api request body > accept 请求体为 {}` | 不变 |

### 7.2 新增用例

```ts
describe('pass confirmation', () => {
  it('点击通过弹确认框，确认后调用 passTask 一次', async () => {
    // 前置：mock confirmAction 返回 true
    // 触发：打开行内「更多」菜单，点击「通过」
    // 断言：confirmAction 被调用；passTask 被调用一次
  });

  it('点击通过弹确认框，取消后不调用 passTask', async () => {
    // 前置：mock confirmAction 返回 false
    // 触发：打开行内「更多」菜单，点击「通过」
    // 断言：confirmAction 被调用；passTask 未被调用
  });
});

describe('reject reason', () => {
  it('驳回原因少于最少字数时禁用，达到最少字数后可用', async () => {
    // 前置：打开驳回弹窗
    // 触发：输入 3 字
    // 断言：确认驳回按钮 disabled；显示「驳回原因至少 5 字」
    // 触发：输入 5 字
    // 断言：确认驳回按钮可用
  });
});

describe('batch pass confirmation', () => {
  it('批量通过确认后调用 batchPass 一次', async () => {
    // 前置：mock confirmAction 返回 true；选中 2 项
    // 触发：点击「批量通过」
    // 断言：confirmAction 被调用；batchPass 被调用一次，参数为 ['1', '2']
  });
});

describe('permission', () => {
  it('无验收权限时显示无权限空状态，不渲染表格', async () => {
    // 前置：store.$patch({ permissions: [] })
    // 触发：挂载 AcceptanceView
    // 断言：wrapper.text() 包含「没有验收权限」；不包含 el-table
  });
});

describe('overdue highlight', () => {
  it('逾期任务的任务编号标红', async () => {
    // 前置：mock getQueue 返回 dueAt 为昨天的任务
    // 触发：挂载 AcceptanceView
    // 断言：任务编号单元格有 danger 样式类
  });
});
```

### 7.3 测试注意事项

- `confirmAction` / `confirmDanger` 用 `vi.mock('@/utils/confirm')` 或相对路径 mock
- Element Plus 组件在 jsdom 中需要 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
- `el-dialog` / `el-drawer` / `el-message-box` 会 teleport 到 body，测试用 `attachTo: document.body` 并从 `document.body` 查元素，或 `global.stubs` 给 teleport 打桩
- 不得用 `skip` / `only` / `todo`

---

## 8 明确不准动的地方

- `apps/web/src/api/` 目录（包括 `client.ts`、`evidence.ts`）
- `apps/web/src/components/acceptance/acceptanceApi.ts`
- `apps/web/src/router/`
- `apps/web/src/stores/`
- 其他 views（除 `AcceptanceView.vue`）
- 其他 components（除 `AcceptanceQueueTable.vue`、`RejectDialog.vue`、`EvidenceDialog.vue`）
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/styles/tokens.css`
- 后端接口、请求参数、返回字段

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `AcceptanceView.vue` 中不再 import `BaseButton`、`BaseEmpty`、`BaseError`、`BaseLoading`、`BaseModal`（grep 验证）
2. `AcceptanceQueueTable.vue` 中不再 import `BaseEmpty`、`BaseLoading`、`BaseTag`（grep 验证）
3. `RejectDialog.vue` 中不再 import `BaseButton`、`BaseModal`、`FormTextarea`（grep 验证）
4. `EvidenceDialog.vue` 中不再 import `BaseButton`、`BaseEmpty`、`BaseModal`（grep 验证）
5. 所有确认弹窗使用 `confirmAction` 或 `confirmDanger`，无 `window.confirm` / `window.prompt` / `window.alert`（grep 验证）
6. 所有提示使用 `ElMessage`，无页面内 `<p>` 标签展示 notice/actionError（grep 验证）
7. `acceptanceApi.ts` 文件内容与迁移前完全一致（git diff 验证）
8. `acceptance.spec.ts` 中所有现有 describe/it 名称保留，新增用例存在，无 `skip` / `only` / `todo`（grep 验证）
9. 运行 `pnpm test` 全部通过（命令验证）
10. 运行 `pnpm build` 无类型错误（命令验证）
11. 权限矩阵：无 `acceptance.review` 权限时，页面显示无权限空状态，不渲染表格和操作按钮（浏览器验证）
12. 逾期任务在待验收状态下任务编号、标题、提交时间标红（浏览器验证）
13. 驳回弹窗：意见为空或少于最少字数时「确认驳回」按钮禁用（浏览器验证）
14. 批量通过：选中 0 项时按钮禁用；选中后点击弹确认框，确认后调用一次 `batchPass`（浏览器验证）
15. 证据抽屉：底部「通过」「打回」按钮仅在 `canReview && status === 'pending'` 时显示（浏览器验证）