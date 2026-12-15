# EP-13 第 0 轮 product 原始回复（2026-12-16 00:14:44 北京时间）

# EP-13 工作建议页与消息中心迁移到 Element Plus 详细规格

## 1 目标与范围

把「工作建议」页和「消息中心」页从手写组件迁移到 Element Plus，保持现有接口、跳转、权限不变。

**范围内：**
- `apps/web/src/views/SuggestionsView.vue`
- `apps/web/src/components/suggestions/SuggestionList.vue`
- `apps/web/src/components/suggestions/SuggestionCard.vue`
- `apps/web/src/components/suggestions/suggestions.spec.ts`
- `apps/web/src/views/NotificationsView.vue`
- `apps/web/src/components/notify/NotificationItem.vue`
- `apps/web/src/components/notify/NotificationItem.spec.ts`
- `apps/web/src/views/NotificationsView.spec.ts`

**范围外（不准动）：**
- `apps/web/src/api/**`（suggestions.ts、notifications.ts、client.ts 等全部不动）
- `apps/web/src/router/**`
- `apps/web/src/stores/**`
- `apps/web/src/layout/**`
- `apps/web/src/components/base/**`、`apps/web/src/components/form/**`、`apps/web/src/components/table/**`（文件本身不删，只是本页不再引用）
- 后端 `apps/api/**`、`packages/shared/**`

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/SuggestionsView.vue`（改）

- 删除对 `BaseLoading`、`BaseError` 的 import。
- 加载态改用 `<el-skeleton :rows="3" animated />`。
- 错误态改用 `<el-alert type="error" :closable="false">` + 一个「重试」`<el-button>`。
- 标题行保留 `<h1>工作建议</h1>` 和副标题，样式微调为 Element Plus 风格（字号、颜色用 CSS 变量）。
- 数据加载逻辑（`load`、`messageOf`、`onMounted(load)`）保持不变。

### 2.2 `apps/web/src/components/suggestions/SuggestionList.vue`（改）

- 删除对 `BaseEmpty` 的 import。
- 空态改用 `<el-empty description="暂无工作建议" />`。
- 排序逻辑（`RANK`、`sorted` computed）保持不变。
- 卡片容器改为 `<div class="suggestion-list">`，内部用 `v-for` 渲染 `SuggestionCard`，`@acted` 继续向上转发。

### 2.3 `apps/web/src/components/suggestions/SuggestionCard.vue`（改）

- 删除对 `BaseButton`、`BaseTag` 的 import。
- 卡片外层从 `<article class="suggestion-card">` 改为 `<el-card class="suggestion-card" shadow="never">`。
- 来源标签（AI/规则）改用 `<el-tag size="small" type="info">`。
- 优先级标签改用 `<el-tag size="small" :type="priorityTagType">`，映射：
  - P0 → `danger`
  - P1 → `warning`
  - P2 → `primary`
  - P3 → `info`
- 「去处理」按钮：`<el-button type="primary" size="small" :loading="acting" @click="act('goto')">去处理</el-button>`。
- 「稍后」「本周不再提示」「忽略」按钮：`<el-button size="small" :disabled="acting" @click="act(...)">`。
- `act` 函数逻辑保持不变（`goto` 时先调 `actOnSuggestion` 再 `router.push`，其他 action 调 `actOnSuggestion` 后 `emit('acted')`）。
- 样式：卡片用 CSS 变量 `--surface`、`--border`、`--r-lg`，无阴影（`shadow="never"`）。

### 2.4 `apps/web/src/components/suggestions/suggestions.spec.ts`（改）

- mount 时加 `global.plugins: [ElementPlus]`。
- 保留全部现有用例名与断言意图。
- 按钮查找方式从 `wrapper.findAll('button')` 改为能匹配 Element Plus 按钮的选择器（见第 7 节）。

### 2.5 `apps/web/src/views/NotificationsView.vue`（改）

- 删除对 `BaseButton`、`BaseEmpty`、`BaseError`、`BaseLoading`、`Pagination` 的 import。
- 加载态改用 `<el-skeleton :rows="5" animated />`。
- 错误态改用 `<el-alert type="error" :closable="false">` + 「重试」`<el-button>`。
- 空态改用 `<el-empty description="暂无消息" />`。
- 「全部已读」按钮：`<el-button size="small" :disabled="unreadCount === 0 || marking" :loading="marking" @click="handleReadAll">全部已读</el-button>`。
- 分页改用 `<el-pagination>`：
  ```html
  <el-pagination
    :current-page="page"
    :page-size="pageSize"
    :total="total"
    layout="prev, pager, next"
    @current-change="handlePageChange"
  />
  ```
- 数据加载、未读轮询、已读处理逻辑全部保持不变。

### 2.6 `apps/web/src/components/notify/NotificationItem.vue`（改）

- 外层从 `<button type="button" class="notification-item">` 改为 `<el-card class="notification-item" :class="{ 'notification-item--unread': unread }" shadow="never" @click="handleClick">`。
- 未读小圆点保留 `<span v-if="unread" class="notification-dot" aria-label="未读"></span>`。
- 内容区保留标题、正文、时间三个 `<span>`，样式微调。
- `formatTime` 函数保持不变（用 `Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', ... })`）。
- `handleClick` 逻辑保持不变（`emit('read', props.notification.id)`）。

### 2.7 `apps/web/src/components/notify/NotificationItem.spec.ts`（改）

- mount 时加 `global.plugins: [ElementPlus]`。
- 保留全部现有用例名与断言意图。
- 点击触发方式从 `wrapper.trigger('click')` 改为 `wrapper.find('.notification-item').trigger('click')`（el-card 根元素）。

### 2.8 `apps/web/src/views/NotificationsView.spec.ts`（改）

- mount 时加 `global.plugins: [ElementPlus]`。
- 保留全部现有用例名与断言意图。
- 按钮查找方式适配 Element Plus（见第 7 节）。
- 分页相关断言适配 `el-pagination`。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/suggestions.ts`）

```ts
export type SuggestionSource = 'rule' | 'ai';
export type SuggestionAction = 'goto' | 'later' | 'snooze_week' | 'ignore';
export type SuggestionPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface Suggestion {
  id: string;
  source: SuggestionSource;
  ruleCode: string;
  title: string;
  detail: string;
  confidence: number;
  priority: SuggestionPriority;
  expectedPoints: number;
  createdAt: string;
  link?: string;
}

export async function listSuggestions(): Promise<Suggestion[]>

export async function actOnSuggestion(
  id: string,
  action: SuggestionAction,
): Promise<void>
```

### 3.2 API 函数签名（出处：`apps/web/src/api/notifications.ts`）

```ts
export interface NotificationItem {
  id: string;
  event: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface UnreadCountResponse {
  count: number;
}

export async function listNotifications(params: {
  page?: number;
  pageSize?: number;
} = {}): Promise<NotificationListResponse>

export function markNotificationRead(id: string): Promise<void>

export function markAllNotificationsRead(): Promise<void>

export function getUnreadCount(): Promise<UnreadCountResponse>
```

### 3.3 现有 props/emit（出处：`apps/web/src/components/suggestions/SuggestionList.vue`）

```ts
const props = defineProps<{
  suggestions: Suggestion[];
}>();

const emit = defineEmits<{
  acted: [];
}>();
```

### 3.4 现有 props/emit（出处：`apps/web/src/components/suggestions/SuggestionCard.vue`）

```ts
const props = defineProps<{
  suggestion: Suggestion;
}>();

const emit = defineEmits<{
  acted: [];
}>();
```

### 3.5 现有 props/emit（出处：`apps/web/src/components/notify/NotificationItem.vue`）

```ts
const props = defineProps<{
  notification: NotificationItem;
}>();

const emit = defineEmits<{
  read: [id: string];
}>();
```

### 3.6 现有状态→操作规则（出处：`apps/web/src/views/NotificationsView.vue`）

- `loading`：`loadList` 开始时 `true`，`finally` 中 `false`。
- `error`：`loadList` 开始时清空，`catch` 中赋值为 `messageOf(cause)`。
- `items`：`loadList` 成功后赋值为 `response.items`。
- `total`：`loadList` 成功后赋值为 `response.total`。
- `unreadCount`：`refreshUnread` 成功后赋值为 `response.count`；`handleRead` 成功后减 1（最小 0）；`handleReadAll` 成功后置 0。
- `marking`：`handleRead` / `handleReadAll` 开始时 `true`，`finally` 中 `false`。
- `page`：`handlePageChange` 中赋值为 `next` 后调 `loadList`。
- 轮询：`onMounted` 中 `setInterval(refreshUnread, 30000)`，`onUnmounted` 中 `clearInterval`。

### 3.7 现有排序规则（出处：`apps/web/src/components/suggestions/SuggestionList.vue`）

```ts
const RANK: Record<string, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

const sorted = computed(() =>
  [...props.suggestions].sort(
    (left, right) => (RANK[left.priority] ?? 9) - (RANK[right.priority] ?? 9),
  ),
);
```

### 3.8 现有忽略按钮规则（出处：`apps/web/src/components/suggestions/SuggestionCard.vue`）

```ts
const canIgnore = computed(
  () =>
    props.suggestion.priority === 'P2' || props.suggestion.priority === 'P3',
);
```

### 3.9 现有时间格式化（出处：`apps/web/src/components/notify/NotificationItem.vue`）

```ts
function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
```

---

## 4 页面与交互定义

### 4.1 工作建议页（SuggestionsView）

#### 四态判断

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="3" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error" :closable="false" :title="error" />` + `<el-button size="small" @click="load">重试</el-button>` |
| 空 | `loading === false && error === '' && suggestions.length === 0` | `<el-empty description="暂无工作建议" />` |
| 有数据 | `loading === false && error === '' && suggestions.length > 0` | `<SuggestionList :suggestions="suggestions" @acted="load" />` |

判断顺序：先 `loading`，再 `error`，再空/有数据。

#### 按钮清单（SuggestionCard 内）

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 去处理 | 卡片底部操作区 | 去处理 | 始终显示 | 调 `actOnSuggestion(id, 'goto')`，成功后若有 `link` 则 `router.push(link)`，然后 `emit('acted')` | 无（直接跳转） | 无（`act` 函数不 catch，错误由上层处理） |
| 稍后 | 卡片底部操作区 | 稍后 | 始终显示 | 调 `actOnSuggestion(id, 'later')`，成功后 `emit('acted')` | 无 | 无 |
| 本周不再提示 | 卡片底部操作区 | 本周不再提示 | 始终显示 | 调 `actOnSuggestion(id, 'snooze_week')`，成功后 `emit('acted')` | 无 | 无 |
| 忽略 | 卡片底部操作区 | 忽略 | 仅 `priority === 'P2'` 或 `'P3'` | 调 `actOnSuggestion(id, 'ignore')`，成功后 `emit('acted')` | 无 | 无 |

所有按钮在 `acting === true` 时禁用（`去处理` 用 `:loading="acting"`，其余用 `:disabled="acting"`）。

### 4.2 消息中心页（NotificationsView）

#### 四态判断

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="5" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error" :closable="false" :title="error" />` + `<el-button size="small" @click="loadList">重试</el-button>` |
| 空 | `loading === false && error === '' && items.length === 0` | `<el-empty description="暂无消息" />` |
| 有数据 | `loading === false && error === '' && items.length > 0` | 列表 + `<el-pagination>` |

判断顺序：先 `loading`，再 `error`，再空/有数据。

#### 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 全部已读 | 页头右侧 | 全部已读 | `unreadCount > 0 && marking === false` 时可点；`unreadCount === 0` 或 `marking === true` 时禁用 | 调 `markAllNotificationsRead()`，成功后把当前页所有 `readAt === null` 的项设为当前时间，`unreadCount` 置 0 | 无 | `error` 赋值为 `messageOf(cause)`，显示错误 alert |

#### 消息项点击行为

- 点击未读消息（`readAt === null`）：调 `markNotificationRead(id)`，成功后本地更新 `readAt`，`unreadCount` 减 1，若有 `link` 则 `router.push(link)`。
- 点击已读消息（`readAt !== null`）：不调接口，不跳转（现有逻辑 `handleRead` 中 `if (!target || target.readAt !== null) return;`）。

#### 分页

- `el-pagination` 的 `current-page` 绑定 `page`，`page-size` 绑定 `pageSize`，`total` 绑定 `total`。
- `layout="prev, pager, next"`。
- `@current-change="handlePageChange"`，`handlePageChange` 中 `page.value = next` 后调 `loadList()`。

---

## 5 权限矩阵

本任务涉及的两个页面**没有角色差异**：所有角色（销售、工程师、组长、经理、BOSS）看到的内容和可执行的操作完全一致。后端接口本身已有权限控制，前端不做角色判断。

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 工作建议页 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 去处理 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 稍后 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 本周不再提示 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 忽略（P2/P3） | 显示 | 显示 | 显示 | 显示 | 显示 |
| 消息中心页 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 全部已读 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 消息项点击已读 | 可点 | 可点 | 可点 | 可点 | 可点 |

---

## 6 业务规则与边界情况

1. **建议排序**：P0 在最前，P1 次之，P2 再次，P3 最后；未知优先级排最后（`RANK[priority] ?? 9`）。
2. **忽略按钮**：仅 P2、P3 显示；P0、P1 不显示。
3. **置信度显示**：`Math.round(confidence * 100)` + `%`，如 `0.85` → `85%`。
4. **来源标签**：`source === 'ai'` 显示「AI」，否则显示「规则」。
5. **优先级标签颜色**：P0 → `danger`（红），P1 → `warning`（橙），P2 → `primary`（蓝），P3 → `info`（灰）。
6. **消息未读判断**：`readAt === null` 为未读，显示小圆点；否则已读，不显示小圆点。
7. **全部已读**：`unreadCount === 0` 时按钮禁用；`marking === true` 时按钮禁用并显示 loading。
8. **消息点击**：已读消息点击不调接口、不跳转；未读消息点击调接口，成功后跳转（若有 link）。
9. **轮询**：每 30 秒调 `getUnreadCount()`，失败静默处理（不显示错误）。
10. **时间显示**：用 `Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', ... })` 格式化为 `YYYY-MM-DD HH:mm`（如 `2026-12-13 10:00`）。
11. **分页**：`pageSize` 固定 20，`page` 从 1 开始；`total` 为后端返回的总条数。
12. **错误处理**：`ApiError` 显示 `cause.message`，其他错误显示兜底文案（工作建议：「加载工作建议失败，请稍后重试」；消息：「加载消息失败，请稍后重试」）。
13. **并发防抖**：`acting` / `marking` 防止重复点击。
14. **组件卸载**：`onUnmounted` 中清除轮询定时器。

---

## 7 必须新增或更新的测试用例清单

### 7.1 `apps/web/src/components/suggestions/suggestions.spec.ts`

**mount 配置：**
```ts
import ElementPlus from 'element-plus';

function mountView() {
  return mount(SuggestionsView, {
    global: { plugins: [ElementPlus] },
  });
}
```

**按钮查找辅助函数（适配 Element Plus）：**
```ts
function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().trim() === text);
}
```

**保留的用例（名称不变，断言意图不变）：**

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| suggestions page | renders source tag and rule code | `mockedList.mockResolvedValue([suggestion()])` | `mountView()` + `flushPromises()` | `wrapper.text()` 包含「规则」和「R1」 |
| suggestions page | shows confidence as percentage | 同上 | 同上 | `wrapper.text()` 包含「85%」 |
| suggestions page | P0/P1 has no ignore button | `mockedList.mockResolvedValue([suggestion({ priority: 'P1' })])` | 同上 | `buttonByText(wrapper, '忽略')` 为 `undefined` |
| suggestions page | P2/P3 shows ignore button | `mockedList.mockResolvedValue([suggestion({ priority: 'P2' })])` | 同上 | `buttonByText(wrapper, '忽略')` 存在 |
| suggestions page | click goto calls action and navigates | 默认 | `buttonByText(wrapper, '去处理')?.trigger('click')` + `flushPromises()` | `mockedAct` 被调 `('sug-1', 'goto')`；`pushMock` 被调 `('/my-work')` |
| suggestions page | click later calls action | 默认 | `buttonByText(wrapper, '稍后')?.trigger('click')` + `flushPromises()` | `mockedAct` 被调 `('sug-1', 'later')` |
| suggestions page | click snooze week calls action | 默认 | `buttonByText(wrapper, '本周不再提示')?.trigger('click')` + `flushPromises()` | `mockedAct` 被调 `('sug-1', 'snooze_week')` |
| suggestions page | empty list shows empty state | `mockedList.mockResolvedValue([])` | `mountView()` + `flushPromises()` | `wrapper.text()` 包含「暂无工作建议」 |
| suggestions page | error state shows retry | `mockedList.mockRejectedValueOnce(new Error('boom'))` | `mountView()` + `flushPromises()`；然后 `mockedList.mockResolvedValue([suggestion()])`，`buttonByText(wrapper, '重试')?.trigger('click')` + `flushPromises()` | 第一次 `wrapper.text()` 包含「加载工作建议失败」；重试后包含「补 A 完成率」 |

### 7.2 `apps/web/src/components/notify/NotificationItem.spec.ts`

**mount 配置：**
```ts
import ElementPlus from 'element-plus';

function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}
```

**保留的用例：**

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| NotificationItem | 未读样式与点击 emit read | `item`（readAt: null） | `mountItem({ notification: item })`；`wrapper.find('.notification-item').trigger('click')` | `wrapper.classes()` 包含 `notification-item--unread`；`.notification-dot` 存在；文本包含「证据提醒」和「2026-12-13 10:00」；`emitted('read')?.[0]` 等于 `['9']` |
| NotificationItem | 已读不显示未读标记 | `{ ...item, readAt: '2026-12-13T03:00:00Z' }` | `mountItem(...)` | `wrapper.classes()` 不包含 `notification-item--unread`；`.notification-dot` 不存在 |

### 7.3 `apps/web/src/views/NotificationsView.spec.ts`

**mount 配置：**
```ts
import ElementPlus from 'element-plus';

function mountView() {
  return mount(NotificationsView, {
    global: { plugins: [ElementPlus] },
  });
}
```

**保留的用例：**

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| notifications | 渲染列表、点击已读、全部已读、空态与轮询 | 默认 mock | `mountView()` + `flushPromises()`；`wrapper.find('.notification-item').trigger('click')` + `flushPromises()`；`wrapper.findAll('button').find(b => b.text().trim() === '全部已读')?.trigger('click')` + `flushPromises()`；`mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 })` 后 `mount(NotificationsView, { global: { plugins: [ElementPlus] } })` + `flushPromises()` | 文本包含「证据提交提醒」「周期变更待审批」；`.notification-item--unread` 数量为 2；`mockedRead` 被调 `('1')`；`mockedUnread` 被调 1 次；`pushMock` 被调 `('/tasks/1')`；`mockedReadAll` 被调；文本包含「未读 0 条」；空态文本包含「暂无消息」 |
| notifications | 每 30 秒刷新未读计数 | 默认 mock | `vi.useFakeTimers()`；`mountView()`；`vi.advanceTimersByTimeAsync(0)`；`vi.advanceTimersByTimeAsync(30000)`；`wrapper.unmount()`；`vi.useRealTimers()` | `mockedUnread` 被调 1 次；之后被调 2 次 |

---

## 8 明确不准动的地方

1. **`apps/web/src/api/**`**：`suggestions.ts`、`notifications.ts`、`client.ts` 等所有 API 文件，不修改任何函数签名、请求参数、返回字段。
2. **`apps/web/src/router/**`**：不修改路由配置。
3. **`apps/web/src/stores/**`**：不修改任何 store。
4. **`apps/web/src/layout/**`**：不修改布局、面包屑、标签页。
5. **`apps/web/src/components/base/**`、`apps/web/src/components/form/**`、`apps/web/src/components/table/**`**：文件本身不删除、不修改（其他页面还在用），只是本任务涉及的页面不再引用它们。
6. **后端 `apps/api/**`、`packages/shared/**`**：不修改。
7. **`apps/web/src/utils/confirm.ts`**：本任务不需要二次确认弹窗，不引用、不修改。
8. **`apps/web/src/styles/tokens.css`**：不修改任何 CSS 变量。
9. **`apps/web/src/main.ts`**：Element Plus 已全量注册，不修改。
10. **其他页面**：不修改本任务范围外的任何页面。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `SuggestionsView.vue` 中不再 import `BaseLoading`、`BaseError`；加载态使用 `<el-skeleton>`，错误态使用 `<el-alert>` + `<el-button>重试</el-button>`。
2. `SuggestionList.vue` 中不再 import `BaseEmpty`；空态使用 `<el-empty description="暂无工作建议" />`；排序逻辑 `RANK` 和 `sorted` 保持不变。
3. `SuggestionCard.vue` 中不再 import `BaseButton`、`BaseTag`；卡片使用 `<el-card shadow="never">`；「去处理」为 `<el-button type="primary">`，其余为普通 `<el-button>`；`canIgnore` 逻辑保持不变。
4. `NotificationsView.vue` 中不再 import `BaseButton`、`BaseEmpty`、`BaseError`、`BaseLoading`、`Pagination`；加载态使用 `<el-skeleton>`，错误态使用 `<el-alert>` + 重试按钮，空态使用 `<el-empty description="暂无消息" />`，分页使用 `<el-pagination>`。
5. `NotificationItem.vue` 中卡片使用 `<el-card shadow="never">`，未读小圆点保留，`formatTime` 函数保持不变。
6. 所有页面中不出现 `window.prompt`、`window.confirm`、`window.alert`。
7. 所有页面中不出现硬编码色值（如 `#fff`、`#000`），颜色只用 CSS 变量。
8. 所有页面中不出现英文枚举码（如 `P0`、`rule`、`ai` 等作为 UI 文案直接显示；`P0` 作为优先级标签可以显示，但来源显示为「AI」或「规则」）。
9. 三个 spec 文件全部保留原有用例名与断言意图，mount 时均加 `global.plugins: [ElementPlus]`，无 `skip`/`only`/`todo`。
10. 运行 `pnpm --filter web test` 全部通过，无失败用例。
11. 运行 `pnpm --filter web lint` 无新增错误。
12. 浏览器中 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）访问工作建议页和消息中心页，页面正常渲染，无控制台报错。