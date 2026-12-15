# EP-10 第 0 轮 product 原始回复（2026-12-16 00:14:48 北京时间）

# TeamPlanView 迁移到 Element Plus 详细规格

## 1 目标与范围

把团队计划页 `apps/web/src/views/TeamPlanView.vue` 及其三个子组件从手写基础组件迁移到 Element Plus，保持现有数据加载、权限判断、接口调用逻辑不变。视觉上按 Plane 观感重做：中性灰底、白卡片、细边框、圆角、无阴影、紧凑列表。

**范围**：
- 改 4 个文件：`TeamPlanView.vue`、`LockPlanButton.vue`、`PlanTaskList.vue`、`TeamLoadList.vue`
- 改 4 个 spec 文件：对应上述组件的测试
- 预计改动 ≤ 400 行

**不准动**：`apps/web/src/api/**`、`apps/web/src/router/**`、`apps/web/src/stores/**`、`apps/web/src/layout/**`、我的计划页（`MyWorkView.vue`、`MyPlanTab.vue`）、其他页面。

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/TeamPlanView.vue`（改）

| 改动点 | 具体内容 |
|---|---|
| 移除 import | 删除 `BaseCard`、`BaseEmpty`、`BaseError`、`BaseLoading`、`BaseTag` 的 import |
| 新增 import | `import { ElMessage } from 'element-plus'`；`import { confirmAction } from '../utils/confirm'` |
| 月份选择 | 用 `<el-date-picker type="month" v-model="month" value-format="YYYY-MM" format="YYYY-MM" :clearable="false" @change="handleMonthChange" />` 替换现有静态月份文本 |
| 新增函数 | `function handleMonthChange(): void { void load(); }` |
| 加载态 | `<el-skeleton v-if="loading" :rows="6" animated />` |
| 错误态 | `<el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error"><template #extra><el-button type="primary" @click="load">重试</el-button></template></el-result>` |
| 空态 | `<el-empty v-else-if="plans.length === 0 && visibleLoads.length === 0" description="暂无团队计划数据" />` |
| 状态标签 | `<el-tag :type="statusTagType">{{ statusLabel }}</el-tag>`，新增 computed `statusTagType`：`confirmed → 'success'`，`locked → 'info'`，`draft → 'warning'` |
| 锁定按钮区域 | 保留 `v-if="canLock"` 包裹 `<LockPlanButton>`，props 不变 |
| 阻塞列表 | 用 `<el-card shadow="never">` 替换 `BaseCard`，标题用 `<template #header>`；列表项用 `<el-alert type="error" :closable="false" show-icon>` 或普通 `<ul>` 保留红色文字 |
| 成员负荷卡片 | `<el-card shadow="never">` + `<template #header>成员负荷</template>` + `<TeamLoadList :items="visibleLoads" />` |
| 计划任务卡片 | `<el-card shadow="never">` + `<template #header>计划与任务</template>` + `<PlanTaskList :items="tasks" />` |
| 锁定成功提示 | `handleLock` 成功后加 `ElMessage.success('计划已锁定')` |
| 锁定确认 | `handleLock` 开头调用 `confirmAction`：`const ok = await confirmAction(\`确定锁定 ${lockTargetName} 的计划吗？\`, { title: '锁定计划', confirmText: '锁定' }); if (!ok) return;` |
| 样式 | 用 CSS 变量（`--bg`、`--surface`、`--border`、`--r-lg`、`--space-*`、`--text-*`、`--muted`），不写硬编码色值 |

### 2.2 `apps/web/src/components/team/LockPlanButton.vue`（改）

| 改动点 | 具体内容 |
|---|---|
| 移除 import | 删除 `BaseButton` |
| 模板 | `<el-button type="primary" size="small" :disabled="disabled" :loading="loading" @click="emit('lock')">{{ memberName ? \`锁定计划（${memberName}）\` : '锁定计划' }}</el-button>` |
| 阻塞原因 | 保留 `<ul class="lock-reasons">`，样式用 `--state-danger` |
| props/emit | 不变 |

### 2.3 `apps/web/src/components/team/PlanTaskList.vue`（改）

| 改动点 | 具体内容 |
|---|---|
| 移除 import | 删除 `BaseEmpty`、`BaseError`、`BaseLoading`、`BaseTag` |
| 加载态 | `<el-skeleton v-if="loading" :rows="4" animated />` |
| 错误态 | `<el-alert v-else-if="error" type="error" :title="error" :closable="false" show-icon />` |
| 空态 | `<el-empty v-else-if="items.length === 0" description="暂无计划任务" />` |
| 表格 | `<el-table :data="items" size="small" border>`，列：任务编号（`taskNo`，用 `--font-mono`）、标题（`title`）、负责人（`ownerName`）、状态（`status`，用 `<el-tag :type="statusTagType(item.status)" size="small">{{ statusLabel(item.status) }}</el-tag>`）、计划人天（`planDays`）、截止日期（`dueDate`） |
| 新增函数 | `function statusLabel(status: string): string`（返回中文）；`function statusTagType(status: string): 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'`（映射 el-tag type） |
| 状态映射 | `draft → 草稿/info`、`todo → 待开始/info`、`active → 进行中/success`、`blocked → 阻塞/danger`、`pending → 待验收/warning`、`accepted → 已验收/success`、`rejected → 已驳回/danger`、`cancelled → 已取消/info`，未知状态显示原文/`info` |
| 样式 | 表格外层用 `--border` 边框、`--r-lg` 圆角、`--surface` 背景 |

### 2.4 `apps/web/src/components/team/TeamLoadList.vue`（改）

| 改动点 | 具体内容 |
|---|---|
| 移除 import | 删除 `BaseEmpty`、`BaseError`、`BaseLoading` |
| 加载态 | `<el-skeleton v-if="loading" :rows="4" animated />` |
| 错误态 | `<el-alert v-else-if="error" type="error" :title="error" :closable="false" show-icon />` |
| 空态 | `<el-empty v-else-if="items.length === 0" description="暂无成员负荷数据" />` |
| 表格 | `<el-table :data="items" size="small" border>`，列：姓名（`userName`）、组别（`orgUnit`）、可用容量（`capacity`）、已分配人天（`plannedDays`）、负荷率（`loadRate`，用 `<template #default="{ row }">` 渲染 `{{ row.loadRate }}%`，`row.loadRate > 110` 时加 class `text-danger`） |
| 样式 | 表格外层用 `--border` 边框、`--r-lg` 圆角、`--surface` 背景；`.text-danger { color: var(--state-danger); font-weight: 600; }` |

### 2.5 测试文件（改）

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/TeamPlanView.spec.ts` | 保留全部用例名；mount 时 `global.plugins` 加 `ElementPlus`；`vi.mock('@/utils/confirm')` 或相对路径 mock `confirmAction` 返回 `true`；断言从 `tbody tr` 改为 `.el-table__row`；加载态断言从 `团队计划加载中` 改为 `.el-skeleton` 存在；错误态断言从 `加载失败，请稍后重试` 改为 `el-result` 存在且文本包含错误信息 |
| `apps/web/src/components/team/LockPlanButton.spec.ts` | 保留全部用例名；mount 时 `global.plugins` 加 `ElementPlus`；`button` 选择器改为 `.el-button`；loading 断言从 `btn-loading` class 改为 `.is-loading` class |
| `apps/web/src/components/team/PlanTaskList.spec.ts` | 保留全部用例名；mount 时 `global.plugins` 加 `ElementPlus`；`.tag` 选择器改为 `.el-tag`；`tag-success`/`tag-warning` 改为 `.el-tag--success`/`.el-tag--warning`；空态断言保留 |
| `apps/web/src/components/team/TeamLoadList.spec.ts` | 保留全部用例名；mount 时 `global.plugins` 加 `ElementPlus`；`tbody td` 改为 `.el-table__row td`；`.text-danger` 断言保留；空态断言保留 |

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/plans.ts`）

```ts
export interface TeamPlan {
  id: number;
  userId: number;
  userName: string;
  month: string;
  status: PlanStatus;  // 'draft' | 'confirmed' | 'locked'
  plannedDays: number;
  loadRatePercent: number;
}

export async function getTeamPlans(month: string): Promise<TeamPlan[]>

export interface TeamPlanTask {
  id: number;
  taskNo: string;
  title: string;
  ownerName: string;
  status: string;
  planDays: number;
  dueDate: string;
}

export async function getPlanTasks(month: string): Promise<TeamPlanTask[]>

export function lockPlan(planId: number): Promise<unknown>

export interface PlanIssue {
  code: string;
  severity: string;
  message: string;
}

export async function validatePlan(planId: number): Promise<{
  hardBlocks: PlanIssue[];
  warnings: PlanIssue[];
  infos: PlanIssue[];
}>
```

### 3.2 API 函数签名（出处：`apps/web/src/api/dashboard.ts`）

```ts
export interface TeamLoad {
  userId: number;
  userName: string;
  orgUnit: string;
  capacity: number;
  plannedDays: number;
  loadRate: number;
  wipCount: number;
  overdueCount: number;
}

export async function getTeamLoad(month: string): Promise<TeamLoad[]>
```

### 3.3 确认工具（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>  // 主色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
```

### 3.4 现有 props/emit（出处：`apps/web/src/components/team/LockPlanButton.vue`）

```ts
withDefaults(
  defineProps<{
    disabled?: boolean;
    blockingReasons?: string[];
    loading?: boolean;
    memberName?: string;
  }>(),
  { disabled: false, blockingReasons: () => [], loading: false, memberName: '' },
);

const emit = defineEmits<{
  lock: [];
}>();
```

### 3.5 现有 props（出处：`apps/web/src/components/team/PlanTaskList.vue` 和 `TeamLoadList.vue`）

```ts
// PlanTaskList
withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

// TeamLoadList
withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);
```

### 3.6 现有状态→操作规则（出处：`apps/web/src/views/TeamPlanView.vue`）

```ts
const isGroupLeader = computed(
  () =>
    sessionStore.roles.includes('group_leader') &&
    !sessionStore.roles.includes('manager') &&
    !sessionStore.roles.includes('boss'),
);
const canLock = computed(() => hasPermission('plan.lock'));
const visibleLoads = computed(() => {
  if (!isGroupLeader.value || loads.value.length === 0) {
    return loads.value;
  }
  const group = loads.value[0]?.orgUnit;
  return loads.value.filter((item) => item.orgUnit === group);
});
const planStatus = computed(() => {
  if (plans.value.some((plan) => plan.status === 'draft')) return 'draft';
  if (plans.value.some((plan) => plan.status === 'confirmed')) return 'confirmed';
  if (plans.value.length > 0) return 'locked';
  return 'draft';
});
const lockTarget = computed(
  () =>
    plans.value.find(
      (plan) =>
        plan.status === 'confirmed' &&
        (planHardBlocks.value[plan.id]?.length ?? 0) === 0,
    ) ?? null,
);
const lockDisabled = computed(() => !lockTarget.value || locking.value);
```

---

## 4 页面与交互定义

### 4.1 页面整体结构

```
┌─────────────────────────────────────────────┐
│ 计划与任务（团队/本组）          [月份选择器] │
│ 2026-12 · 成员负荷与计划任务      [状态标签]  │
├─────────────────────────────────────────────┤
│ [锁定计划按钮区域（仅 canLock 时显示）]      │
│ [计划阻塞列表（有阻塞时显示）]               │
│ ┌─ 成员负荷 ─────────────────────────────┐  │
│ │ el-table                              │  │
│ └────────────────────────────────────────┘  │
│ ┌─ 计划与任务 ───────────────────────────┐  │
│ │ el-table                              │  │
│ └────────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

### 4.2 页面级四态

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="6" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-result icon="error" title="加载失败" :sub-title="error">` + 重试按钮 |
| 空 | `loading === false && error === '' && plans.length === 0 && visibleLoads.length === 0` | `<el-empty description="暂无团队计划数据" />` |
| 有数据 | 以上都不满足 | 正常渲染锁定按钮、阻塞列表、两个卡片 |

**判断顺序**：先 `loading`，再 `error`，再空态，最后有数据。

### 4.3 月份选择器

- **位置**：页面头部右侧，状态标签旁边
- **组件**：`<el-date-picker type="month" v-model="month" value-format="YYYY-MM" format="YYYY-MM" :clearable="false" @change="handleMonthChange" />`
- **行为**：用户选择月份后触发 `handleMonthChange` → `load()` 重新加载所有数据
- **初始值**：`new Date().toISOString().slice(0, 7)`（保持现有逻辑）

### 4.4 状态标签

- **位置**：页面头部右侧，月份选择器旁边
- **组件**：`<el-tag :type="statusTagType">{{ statusLabel }}</el-tag>`
- **映射**：
  - `confirmed` → `已确认` / `success`
  - `locked` → `已锁定` / `info`
  - `draft` → `草稿` / `warning`

### 4.5 锁定计划按钮

- **位置**：页面头部下方，右对齐
- **显示条件**：`canLock === true`（有 `plan.lock` 权限）
- **文案**：`lockTargetName` 非空时显示 `锁定计划（${lockTargetName}）`，否则显示 `锁定计划`
- **禁用条件**：`lockDisabled === true`（无锁定目标或正在锁定中）
- **点击行为**：
  1. 调用 `confirmAction(\`确定锁定 ${lockTargetName} 的计划吗？\`, { title: '锁定计划', confirmText: '锁定' })`
  2. 用户取消 → 不执行任何操作
  3. 用户确认 → 调用 `lockPlan(lockTarget.id)` → 成功后 `ElMessage.success('计划已锁定')` → `load()` 刷新
  4. 失败 → `ElMessage.error(messageOf(cause))`
- **阻塞原因**：`disabled === true && blockingReasons.length > 0` 时在按钮下方显示红色列表

### 4.6 计划阻塞列表

- **显示条件**：`blockingItems.length > 0 && (lockTarget || !canLock)`
- **组件**：`<el-card shadow="never">` + `<template #header>计划阻塞</template>`
- **内容**：`<ul>` 列表，每项格式 `${userName}：${message}`，红色文字（`--state-danger`）

### 4.7 成员负荷表（TeamLoadList）

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="4" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error" :title="error" :closable="false" show-icon />` |
| 空 | `loading === false && error === '' && items.length === 0` | `<el-empty description="暂无成员负荷数据" />` |
| 有数据 | 以上都不满足 | `<el-table :data="items" size="small" border>` |

**列定义**：

| 列名 | 字段 | 特殊处理 |
|---|---|---|
| 姓名 | `userName` | 无 |
| 组别 | `orgUnit` | 无 |
| 可用容量 | `capacity` | 无 |
| 已分配人天 | `plannedDays` | 无 |
| 负荷率 | `loadRate` | 显示 `{{ row.loadRate }}%`；`row.loadRate > 110` 时加 `text-danger` class |

### 4.8 计划任务表（PlanTaskList）

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true` | `<el-skeleton :rows="4" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error" :title="error" :closable="false" show-icon />` |
| 空 | `loading === false && error === '' && items.length === 0` | `<el-empty description="暂无计划任务" />` |
| 有数据 | 以上都不满足 | `<el-table :data="items" size="small" border>` |

**列定义**：

| 列名 | 字段 | 特殊处理 |
|---|---|---|
| 任务编号 | `taskNo` | `--font-mono` 字体 |
| 标题 | `title` | 无 |
| 负责人 | `ownerName` | 无 |
| 状态 | `status` | `<el-tag :type="statusTagType(item.status)" size="small">{{ statusLabel(item.status) }}</el-tag>` |
| 计划人天 | `planDays` | 无 |
| 截止日期 | `dueDate` | 无 |

**状态映射**：

| 状态值 | 中文 | el-tag type |
|---|---|---|
| `draft` | 草稿 | `info` |
| `todo` | 待开始 | `info` |
| `active` | 进行中 | `success` |
| `blocked` | 阻塞 | `danger` |
| `pending` | 待验收 | `warning` |
| `accepted` | 已验收 | `success` |
| `rejected` | 已驳回 | `danger` |
| `cancelled` | 已取消 | `info` |
| 未知 | 原文 | `info` |

---

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 隐藏（无 `team_plan.view`） | 隐藏（无 `team_plan.view`） | 显示 | 显示 | 显示 |
| 月份选择器 | 不显示 | 不显示 | 显示 | 显示 | 显示 |
| 状态标签 | 不显示 | 不显示 | 显示 | 显示 | 显示 |
| 锁定计划按钮 | 不显示 | 不显示 | 不显示（无 `plan.lock`） | 显示 | 显示 |
| 计划阻塞列表 | 不显示 | 不显示 | 显示（有阻塞时） | 显示（有阻塞时） | 显示（有阻塞时） |
| 成员负荷表 | 不显示 | 不显示 | 显示（仅本组） | 显示（全部） | 显示（全部） |
| 计划任务表 | 不显示 | 不显示 | 显示 | 显示 | 显示 |

**说明**：
- 权限判断沿用现有逻辑：`hasPermission('team_plan.view')` 控制页面访问（由路由守卫处理），`hasPermission('plan.lock')` 控制锁定按钮。
- 组长（`group_leader` 且非 `manager` 非 `boss`）的成员负荷表只显示本组数据（`visibleLoads` 过滤逻辑不变）。
- 无权限的按钮用 `v-if` 隐藏，不显示灰色按钮。

---

## 6 业务规则与边界情况

1. **锁定目标选择**：取第一个 `status === 'confirmed'` 且 `planHardBlocks[plan.id]` 为空或长度为 0 的计划。如果所有 confirmed 计划都有硬阻塞，按钮禁用并显示阻塞原因。
2. **锁定确认**：点击锁定按钮后必须弹确认框（`confirmAction`），用户取消则不执行。
3. **锁定成功**：`ElMessage.success('计划已锁定')`，然后 `load()` 刷新数据。
4. **锁定失败**：`ElMessage.error(messageOf(cause))`，不刷新数据。
5. **月份切换**：切换月份后重新加载所有数据（负荷、计划、任务、校验结果）。
6. **加载失败**：显示 `el-result` 错误态，带重试按钮，点击重试调用 `load()`。
7. **空数据**：`plans.length === 0 && visibleLoads.length === 0` 时显示页面级空态；子组件各自处理自己的空态。
8. **负荷率超 110%**：红色加粗显示。
9. **状态显示中文**：所有状态枚举值显示中文，不显示英文枚举码。
10. **月份格式**：`YYYY-MM`（如 `2026-12`），用 `value-format="YYYY-MM"` 保证 v-model 值是字符串。
11. **并发锁定**：`locking` 为 `true` 时按钮禁用，防止重复提交。
12. **阻塞列表显示条件**：`blockingItems.length > 0 && (lockTarget || !canLock)`——有阻塞且（有可锁定目标或当前用户无锁定权限）时显示。

---

## 7 必须新增或更新的测试用例清单

### 7.1 `apps/web/src/views/TeamPlanView.spec.ts`

保留全部现有用例名，更新断言：

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| team scope view | 组长只显示本组成员，经理显示全部，locked 显示已锁定 | mock 数据同现有 | `mountView(['group_leader'], ['team_plan.view'])` + `flushPromises()` | `.el-table__row` 数量为 2；文本不含 `王五`；文本含 `已锁定`；经理 mount 后 `.el-table__row` 数量为 3 |
| team scope view | 加载中显示 BaseLoading，错误显示 BaseError | `mockedLoads.mockReturnValue(new Promise(() => undefined))` | mount | `.el-skeleton` 存在；`mockedLoads.mockRejectedValue(new Error('boom'))` 后 mount + `flushPromises()`，`.el-result` 存在且文本含 `加载失败` |
| team plan lock target | 锁定目标取第一个已确认且无硬阻塞的计划，并列出阻塞原因 | mock `PLANS_WITH_TARGET`，`validatePlan` 对 planId 12 返回硬阻塞 | mount + `flushPromises()`；`wrapper.find('.el-button')` + `trigger('click')` + `flushPromises()` | 按钮 `disabled` 属性为 undefined；按钮文本含 `王五`；`mockedLockPlan` 被调用 1 次且参数为 13；文本含 `李四：A 类任务缺少 DoD` |
| team plan lock target | 全部未锁定计划都有硬阻塞时按钮禁用并显示原因 | mock `PLANS_ALL_BLOCKED`，`validatePlan` 全部返回硬阻塞 | mount + `flushPromises()` | 按钮 `disabled` 属性已定义；文本含 `李四：计划未确认` 和 `王五：计划未确认`；`mockedLockPlan` 未被调用 |

**新增 mock**：`vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn().mockResolvedValue(true) }))`

**mount 配置**：`global: { plugins: [pinia, ElementPlus] }`

### 7.2 `apps/web/src/components/team/LockPlanButton.spec.ts`

保留全部现有用例名，更新断言：

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| lock plan | 无阻断时可点击并触发 lock | props: `{ disabled: false, blockingReasons: [], loading: false }` | mount + `wrapper.find('.el-button')` + `trigger('click')` | 按钮 `disabled` 属性为 undefined；`wrapper.emitted('lock')` 长度为 1 |
| lock plan | 有硬阻断时禁用并显示原因；loading 时禁用显示加载 | props 同现有 | mount | 按钮 `disabled` 属性已定义；文本含 `A 类任务缺少 DoD` 和 `跨月分摊不合法`；loading 时按钮 `disabled` 已定义且 class 含 `is-loading` |

**mount 配置**：`global: { plugins: [ElementPlus] }`

### 7.3 `apps/web/src/components/team/PlanTaskList.spec.ts`

保留全部现有用例名，更新断言：

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| plan task list | 状态列渲染标签颜色，空数据显示空态 | props 同现有 | mount | `.el-tag` 第一个 class 含 `el-tag--success`，第二个含 `el-tag--warning`；空态 mount 后文本含 `暂无计划任务` |

**mount 配置**：`global: { plugins: [ElementPlus] }`

### 7.4 `apps/web/src/components/team/TeamLoadList.spec.ts`

保留全部现有用例名，更新断言：

| describe | it | 前置 | 触发方式 | 断言 |
|---|---|---|---|---|
| team load list | 负荷率超过 110% 显示红色，空数据显示空态 | props 同现有 | mount | `.el-table__row td` 中文本为 `131.6%` 的 cell class 含 `text-danger`；文本为 `52.6%` 的 cell class 不含 `text-danger`；空态 mount 后文本含 `暂无成员负荷数据` |

**mount 配置**：`global: { plugins: [ElementPlus] }`

---

## 8 明确不准动的地方

1. **`apps/web/src/api/**`**：所有 API 文件、函数签名、请求参数、返回字段一律不改。
2. **`apps/web/src/router/**`**：路由配置不改。
3. **`apps/web/src/stores/**`**：Pinia store 不改。
4. **`apps/web/src/layout/**`**：模板外框不改。
5. **我的计划页**：`MyWorkView.vue`、`MyPlanTab.vue` 不改。
6. **其他页面**：除本任务指定的 4 个文件外，其他页面不改。
7. **手写基础组件文件**：`components/base/**`、`components/form/**` 文件本身不删（其他页面还在用），只是本页不再引用。
8. **`apps/web/src/utils/confirm.ts`**：不改。
9. **`apps/web/src/styles/tokens.css`**：不改。
10. **后端**：`apps/api/**`、`packages/shared/**` 不改。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `TeamPlanView.vue` 中不再 import `components/base/**` 或 `components/form/**` 下的任何组件。
2. `TeamPlanView.vue` 中使用 `<el-date-picker type="month">` 且 `value-format="YYYY-MM"`，切换月份触发 `load()`。
3. `TeamPlanView.vue` 中加载态使用 `<el-skeleton>`，错误态使用 `<el-result>` + 重试按钮，空态使用 `<el-empty>`。
4. `TeamPlanView.vue` 中状态标签使用 `<el-tag>`，`confirmed → success/已确认`、`locked → info/已锁定`、`draft → warning/草稿`。
5. `TeamPlanView.vue` 中锁定按钮点击前调用 `confirmAction`，确认后调用 `lockPlan`，成功后 `ElMessage.success('计划已锁定')` 并 `load()`。
6. `LockPlanButton.vue` 中使用 `<el-button type="primary">`，不再 import `BaseButton`。
7. `PlanTaskList.vue` 中使用 `<el-table>`，状态列用 `<el-tag>` 显示中文，不再 import `BaseTag`/`BaseEmpty`/`BaseError`/`BaseLoading`。
8. `TeamLoadList.vue` 中使用 `<el-table>`，负荷率 > 110 时加 `text-danger` class，不再 import `BaseEmpty`/`BaseError`/`BaseLoading`。
9. 所有 4 个 spec 文件的现有用例名全部保留，无 `skip`/`only`/`todo`。
10. 所有 spec 文件 mount 时 `global.plugins` 包含 `ElementPlus`。
11. `TeamPlanView.spec.ts` 中 mock 了 `@/utils/confirm` 的 `confirmAction`。
12. 运行 `pnpm --filter @rdw/web test` 全部通过。
13. 页面中不出现英文枚举码（如 `draft`、`confirmed`、`locked`、`active`、`pending` 等），状态一律显示中文。
14. 样式中不出现硬编码色值（如 `#fff`、`#000`、`rgb(...)`），全部使用 CSS 变量。
15. 页面中不出现 `window.confirm`、`window.alert`、`window.prompt`。