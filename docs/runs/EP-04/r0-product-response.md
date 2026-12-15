# EP-04 第 0 轮 product 原始回复（2026-12-15 16:34:03 北京时间）

# EP-04 支持中心列表与新建支持单迁移到 Element Plus —— 详细规格

## 1 目标与范围

把「支持中心」列表页和「新建支持单」页从手写组件迁移到 Element Plus，保持现有后端接口、请求参数、返回字段、路由、权限规则完全不变。

**本任务只改 5 个文件：**

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/support/SupportListView.vue` | 手写表格/筛选/分页/标签 → Element Plus |
| `apps/web/src/views/support/SupportNewView.vue` | 手写表单/按钮/Toast → Element Plus |
| `apps/web/src/components/support/SupportStatusTag.vue` | BaseTag → el-tag |
| `apps/web/src/components/support/SupportPriorityTag.vue` | BaseTag → el-tag |
| `apps/web/src/components/support/SupportTierTag.vue` | BaseTag → el-tag |
| `apps/web/src/components/support/SupportTags.spec.ts` | 更新选择器断言 |

**明确不做：** 不改 SupportDetailView、SupportActions、SupportTimeline、api、router、stores；不改后端接口；不改权限逻辑；不改路由路径。

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/support/SupportListView.vue`

**整体替换** `<script setup>` 和 `<template>` 与 `<style scoped>`。

- 移除所有 `components/base/*`、`components/table/Pagination.vue` 的 import。
- 新增 import：`ElMessage`（来自 `'element-plus'`）。
- 保留 import：`useRouter`、`usePermission`、`useSessionStore`、`ApiError`、`listSupportTickets`、`SupportTicket` 类型、三个 Tag 组件。
- 模板结构：
  - 页面头部：标题「支持中心」+ 副标题「客户支持单提交、处理与验收」+ 右侧主按钮「提交支持单」（`v-if="canCreate"`，`type="primary"`，点击 `router.push('/support/new')`）。
  - 无权限时：`<el-alert type="error" :closable="false" title="无权限访问支持中心（403）" />`。
  - 有权限时：
    - `<el-tabs v-model="activeTab" @tab-change="switchTab">`，两个 `<el-tab-pane>`：
      - `name="mine"` label「我提交的支持单」
      - `name="all"` label「内部支持」，**仅当 `!isSales` 时渲染**（用 `v-if` 包住这个 tab-pane）。
    - 筛选条：`<el-input v-model="keyword" placeholder="搜索单号/客户/型号" clearable @keyup.enter="load" @clear="load" />` + `<el-select v-model="statusFilter" placeholder="全部状态" clearable @change="load">`（7 个状态 option）+ `<el-select v-model="priorityFilter" placeholder="全部优先级" clearable @change="load">`（P0–P3）。
    - 四态：
      - 加载中：`<el-skeleton :rows="6" animated />`
      - 错误：`<el-alert type="error" :closable="false" :title="error">` + `<el-button size="small" @click="load">重试</el-button>`
      - 空：`<el-empty description="暂无支持单">` + 说明文字「提交支持单后会显示在这里」+ 若有 `canCreate` 显示 `<el-button type="primary" @click="router.push('/support/new')">提交支持单</el-button>`
      - 有数据：`<el-table :data="items" size="small">` + `<el-pagination>`
    - 表格列（按现有顺序）：单号、客户、型号、问题摘要、档位、优先级、状态、期望时间、提交人、操作。
      - 单号列：等宽字体样式（保留 `.ticket-no` 类）。
      - 问题摘要列：`show-overflow-tooltip`。
      - 档位/优先级/状态列：分别用三个 Tag 组件。
      - 操作列：`<el-button link type="primary" size="small" @click="openDetail(row.id)">查看详情</el-button>`。
    - 分页：`<el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" @current-change="handlePageChange" />`。

**script 逻辑保持现有：** `activeTab` 初始值 `isSales.value ? 'mine' : 'all'`；`switchTab` 里 `page.value = 1` 后 `load()`；`load()` 的请求参数、错误处理、`messageOf` 全部保留。

### 2.2 `apps/web/src/views/support/SupportNewView.vue`

**整体替换** `<script setup>` 和 `<template>` 与 `<style scoped>`。

- 移除 `BaseButton`、`BaseError`、`BaseToast`、`FormInput`、`FormTextarea` 的 import。
- 新增 import：`ElMessage`（来自 `'element-plus'`）。
- 保留 import：`useRouter`、`usePermission`、`ApiError`、`createSupportTicket`、`SupportTicketPriority`。
- 模板结构：
  - 页面头部：标题「新建支持单」+ 副标题「提交客户问题，进入支持流程」。
  - 无权限时：`<el-alert type="error" :closable="false" title="无权限提交支持单（403）" />`。
  - 有权限时：`<el-form ref="formRef" :model="form" label-position="top" @submit.prevent="submit">`
    - 字段（全部 `label-position="top"`，必填项 label 后加红星）：
      - 客户：`<el-form-item label="客户" required prop="customer">` + `<el-input v-model="form.customer" />` + 错误 `<p class="field-error">`
      - 型号：同上
      - 固件版本：同上
      - 期望时间：`<el-form-item label="期望时间" required prop="expected_at">` + `<el-date-picker v-model="form.expected_at" type="date" value-format="YYYY-MM-DD" :disabled-date="disabledDate" />` + 错误
      - 联系人：同上
      - 优先级：`<el-form-item label="优先级" required>` + `<el-select v-model="form.priority">`（P0–P3）
      - 档位：`<el-form-item label="档位" required>` + `<el-select v-model="form.tier">`（S1/S2/S2L/项目支持，value 分别为 `'S1' | 'S2' | 'S2L' | 'project'`）
      - 问题描述：`<el-form-item label="问题描述" required prop="issue">` + `<el-input v-model="form.issue" type="textarea" :rows="4" />` + 错误
      - 复现步骤：`<el-form-item label="复现步骤">` + `<el-input v-model="form.repro" type="textarea" :rows="3" />`
    - 提交错误：`<el-alert v-if="submitError" type="error" :closable="false" :title="submitError" />`
    - 底部操作区（右对齐）：
      - `<el-button @click="router.push('/support')">取消</el-button>`
      - `<el-button type="primary" :loading="submitting" :disabled="hasErrors" @click="submit">提交</el-button>`
- script 逻辑：
  - 保留 `form` reactive 对象、`submitting`、`submitError`、`requiredErrors`、`expectedAtError`、`hasErrors`、`validate`、`submit` 全部现有逻辑。
  - 删除 `toastVisible`、`toastMessage` 状态。
  - `submit` 成功分支改为：`ElMessage.success('提交成功'); await router.push(\`/support/${ticket.id}\`);`
  - `submit` 失败分支改为：`submitError.value = message; ElMessage.error(message);`
  - 新增 `disabledDate` 函数：`(date: Date) => date < new Date(new Date().setHours(0, 0, 0, 0))`，用于禁止选择今天之前的日期。
  - `today` 变量保留（用于 `expectedAtError` 比较）。

### 2.3 `apps/web/src/components/support/SupportStatusTag.vue`

- 移除 `BaseTag` import。
- 模板改为 `<el-tag :type="elType" size="small" effect="light">{{ meta.label }}</el-tag>`。
- 新增 computed `elType`，映射关系：
  - `default` → `'info'`
  - `primary` → `'primary'`
  - `success` → `'success'`
  - `warning` → `'warning'`
  - `danger` → `'danger'`
  - `info` → `'info'`
- 保留 `MAP` 和 `meta` computed 不变。

### 2.4 `apps/web/src/components/support/SupportPriorityTag.vue`

- 移除 `BaseTag` import。
- 模板改为 `<el-tag :type="elType" size="small" effect="light">{{ priority }}</el-tag>`。
- 新增 computed `elType`，映射：`danger` → `'danger'`，`warning` → `'warning'`，`primary` → `'primary'`，`default` → `'info'`。
- 保留 `COLOR` 和 `color` computed 不变（`color` 仍用于计算 `elType`）。

### 2.5 `apps/web/src/components/support/SupportTierTag.vue`

- 移除 `BaseTag` import。
- 模板改为 `<el-tag :type="elType" size="small" effect="light">{{ meta.label }}</el-tag>`。
- 新增 computed `elType`，映射：`danger` → `'danger'`，`warning` → `'warning'`，`primary` → `'primary'`，`info` → `'info'`。
- 保留 `MAP` 和 `meta` computed 不变。

### 2.6 `apps/web/src/components/support/SupportTags.spec.ts`

- 保留 describe 名 `'support tags'` 和 it 名 `'状态/优先级/档位文案与颜色正确'`。
- 断言从 `.tag` 类改为 `.el-tag` 类：
  - `status.find('.el-tag').classes()` 应包含 `el-tag--info`（原 `not.toContain('tag-danger')` 改为 `toContain('el-tag--info')`）。
  - `closed.find('.el-tag').classes()` 应包含 `el-tag--success`。
  - `p0.find('.el-tag').classes()` 应包含 `el-tag--danger`。
  - `p2.find('.el-tag').classes()` 应包含 `el-tag--primary`。
  - `s1.find('.el-tag').classes()` 应包含 `el-tag--danger`。
  - `project.find('.el-tag').classes()` 应包含 `el-tag--info`。
- mount 时需 `global.plugins: [ElementPlus]`（import ElementPlus from 'element-plus'）。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/support.ts`）

```ts
export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse>

export interface SupportTicketListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  priority?: string;
  tier?: string;
  keyword?: string;
  scope?: 'mine' | 'all';
}

export interface SupportTicketListResponse {
  items: SupportTicket[];
  page: number;
  pageSize: number;
  total: number;
}

export function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket>

export interface CreateSupportTicketInput {
  customer: string;
  model: string;
  fw_version: string;
  issue: string;
  repro: string;
  expected_at: string;
  contact: string;
  priority: SupportTicketPriority;
  tier: 'S1' | 'S2' | 'S2L' | 'project';
}

export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  // ... 其余字段
  submitterName: string;
  createdAt: string;
  updatedAt: string;
}
```

### 3.2 权限判断（来源：`apps/web/src/composables/usePermission.ts` 与 `apps/web/src/stores/session.ts`）

```ts
// usePermission.ts
export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);
  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }
  return { hasPermission, permissions };
}

// session.ts
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
}
```

### 3.3 现有状态→操作规则（来源：`SupportListView.vue` 原文）

```ts
const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));
const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');

async function load(): Promise<void> {
  if (!canView.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await listSupportTickets({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(priorityFilter.value ? { priority: priorityFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
      scope: activeTab.value === 'all' ? 'all' : 'mine',
    });
    items.value = response.items;
    total.value = response.total;
    page.value = response.page;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}
```

### 3.4 现有表单校验规则（来源：`SupportNewView.vue` 原文）

```ts
const requiredErrors = computed(() => ({
  customer: form.customer.trim() ? '' : '该字段为必填项',
  model: form.model.trim() ? '' : '该字段为必填项',
  fw_version: form.fw_version.trim() ? '' : '该字段为必填项',
  issue: form.issue.trim() ? '' : '该字段为必填项',
  expected_at: form.expected_at ? '' : '该字段为必填项',
  contact: form.contact.trim() ? '' : '该字段为必填项',
}));

const expectedAtError = computed(() => {
  if (!form.expected_at) return '';
  return form.expected_at < today ? '期望时间不能早于今天' : '';
});

const hasErrors = computed(
  () =>
    Object.values(requiredErrors.value).some((message) => message !== '') ||
    expectedAtError.value !== '',
);
```

### 3.5 现有 Tag 组件 props（来源：三个 Tag 组件原文）

```ts
// SupportStatusTag.vue
const props = defineProps<{ status: SupportTicketStatus | string }>();

// SupportPriorityTag.vue
const props = defineProps<{ priority: string }>();

// SupportTierTag.vue
const props = defineProps<{ tier: string }>();
```

---

## 4 页面与交互定义

### 4.1 SupportListView 四态判断

| 状态 | 判断条件（按顺序） | 渲染 |
|---|---|---|
| 无权限 | `!canView` | `<el-alert type="error">` 无权限访问支持中心（403） |
| 加载中 | `loading === true` | `<el-skeleton :rows="6" animated />` |
| 错误 | `loading === false && error !== ''` | `<el-alert type="error">` + 重试按钮 |
| 空 | `loading === false && error === '' && items.length === 0` | `<el-empty>` + 说明 + 提交按钮（若有权限） |
| 有数据 | `loading === false && error === '' && items.length > 0` | `<el-table>` + `<el-pagination>` |

### 4.2 SupportListView 按钮清单

| 按钮 | 位置 | 文案 | 显示条件 | 点击行为 | 成功/失败反馈 |
|---|---|---|---|---|---|
| 提交支持单 | 页面头部右侧 | 提交支持单 | `canCreate === true` | `router.push('/support/new')` | 无（跳转） |
| 查看详情 | 表格操作列 | 查看详情 | 每行都有 | `router.push(\`/support/${id}\`)` | 无（跳转） |
| 重试 | 错误提示下方 | 重试 | `error !== ''` | 调用 `load()` | 成功进入加载态；失败保持错误态 |

### 4.3 SupportNewView 按钮清单

| 按钮 | 位置 | 文案 | 显示条件 | 点击行为 | 成功/失败反馈 |
|---|---|---|---|---|---|
| 取消 | 表单底部右侧 | 取消 | 始终（有权限时） | `router.push('/support')` | 无（跳转） |
| 提交 | 表单底部右侧 | 提交 | 始终（有权限时） | 调用 `submit()` | 成功：`ElMessage.success('提交成功')` + 跳转详情；失败：`ElMessage.error(message)` + 表单上方 `<el-alert>` |

### 4.4 表单字段与校验

| 字段 | 组件 | 必填 | 校验规则 | 错误提示 |
|---|---|---|---|---|
| 客户 | el-input | 是 | trim 后非空 | 该字段为必填项 |
| 型号 | el-input | 是 | trim 后非空 | 该字段为必填项 |
| 固件版本 | el-input | 是 | trim 后非空 | 该字段为必填项 |
| 期望时间 | el-date-picker (type="date") | 是 | 非空；不能早于今天 | 该字段为必填项 / 期望时间不能早于今天 |
| 联系人 | el-input | 是 | trim 后非空 | 该字段为必填项 |
| 优先级 | el-select | 是 | 默认 P2 | 无 |
| 档位 | el-select | 是 | 默认 S2 | 无 |
| 问题描述 | el-input (textarea) | 是 | trim 后非空 | 该字段为必填项 |
| 复现步骤 | el-input (textarea) | 否 | 无 | 无 |

**提交按钮禁用规则：** `hasErrors === true || submitting === true` 时禁用。

---

## 5 权限矩阵

| 功能/区块 | 销售（sales_ops） | 工程师（engineer） | 组长（group_leader） | 经理（manager） | BOSS |
|---|---|---|---|---|---|
| 「内部支持」页签 | **不显示** | 显示 | 显示 | 显示 | 显示 |
| 「我提交的支持单」页签 | 显示（默认选中） | 显示 | 显示 | 显示 | 显示 |
| 「提交支持单」按钮 | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） |
| 列表数据请求 | 发请求（scope=mine） | 发请求（scope=all 或 mine） | 发请求 | 发请求 | 发请求 |
| 无 support.view 权限 | 显示 403 alert，不发请求 | 同左 | 同左 | 同左 | 同左 |
| 新建页访问 | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） | 显示（若有 support.create） |
| 新建页无权限 | 显示 403 alert | 同左 | 同左 | 同左 | 同左 |

**说明：** 权限判断完全沿用现有 `hasPermission('support.view')` 和 `hasPermission('support.create')`，不新增权限码，不改变权限逻辑。

---

## 6 业务规则与边界情况

1. **默认页签**：销售（`roles` 包含 `sales_ops`）默认「我提交的支持单」；其他角色默认「内部支持」。这是现有规则，保持不变。
2. **销售不显示「内部支持」页签**：`v-if="!isSales"` 包住 `name="all"` 的 tab-pane。
3. **切换页签重置分页**：`switchTab` 中 `page.value = 1` 后再 `load()`。
4. **筛选变化立即加载**：状态/优先级 `@change="load"`；搜索框 `@keyup.enter="load"` 和 `@clear="load"`。
5. **空状态文案**：不能只写「暂无数据」。列表空状态写「暂无支持单」+ 说明「提交支持单后会显示在这里」+ 下一步按钮（若有权限）。
6. **错误提示**：`ApiError` 的 `message` 直接展示；非 `ApiError` 显示「加载支持单失败，请稍后重试」。
7. **提交成功跳转**：`createSupportTicket` 返回的 `ticket.id` 用于跳转 `/support/${ticket.id}`。
8. **提交失败**：`ApiError.message` 展示在表单上方 alert 和 ElMessage.error；非 `ApiError` 显示「提交失败，请稍后重试」。
9. **期望时间边界**：`el-date-picker` 的 `disabled-date` 禁止选择今天之前的日期；`expectedAtError` 仍保留字符串比较兜底。
10. **提交中防重复**：`submitting === true` 时按钮 loading 且禁用，`submit()` 开头也有 `if (submitting.value) return` 兜底。
11. **el-tag 类型映射**：Element Plus 的 `type` 支持 `'primary' | 'success' | 'warning' | 'danger' | 'info'`，没有 `'default'`，所以原 `default` 映射为 `'info'`。
12. **el-tabs 事件**：Element Plus 的 `el-tabs` 用 `@tab-change`（新 API），不是 `@tab-click`。`tab-change` 回调参数是 tab 的 `name` 值。

---

## 7 必须新增或更新的测试用例清单

### 7.1 `SupportTags.spec.ts`（更新现有用例）

**describe: `support tags`**

**it: `状态/优先级/档位文案与颜色正确`**
- 前置：mount 时 `global.plugins: [ElementPlus]`
- 触发：直接 mount 各组件并传 props
- 断言：
  - `SupportStatusTag` status=pending_evaluation：text 为「待评估」，`.el-tag` 类包含 `el-tag--info`
  - `SupportStatusTag` status=closed：text 为「已关闭」，`.el-tag` 类包含 `el-tag--success`
  - `SupportPriorityTag` priority=P0：text 为「P0」，`.el-tag` 类包含 `el-tag--danger`
  - `SupportPriorityTag` priority=P2：`.el-tag` 类包含 `el-tag--primary`
  - `SupportTierTag` tier=S1：text 为「S1」，`.el-tag` 类包含 `el-tag--danger`
  - `SupportTierTag` tier=PROJECT：text 为「项目支持」，`.el-tag` 类包含 `el-tag--info`

### 7.2 `SupportListView` 新增测试（新建 `apps/web/src/views/support/SupportListView.spec.ts`，若已存在则更新）

**describe: `SupportListView`**

**it: `销售默认显示「我提交的支持单」且不显示「内部支持」页签`**
- 前置：mock session store，roles 包含 `sales_ops`，permissions 包含 `support.view`；mock `listSupportTickets` 返回空列表
- 触发：mount 组件，`global.plugins: [ElementPlus]`
- 断言：`activeTab` 为 `'mine'`；页面上不存在「内部支持」tab；存在「我提交的支持单」tab

**it: `内部人员默认显示「内部支持」页签`**
- 前置：mock session store，roles 为 `engineer`，permissions 包含 `support.view`；mock `listSupportTickets` 返回空列表
- 触发：mount 组件，`global.plugins: [ElementPlus]`
- 断言：`activeTab` 为 `'all'`；页面上存在「内部支持」tab 和「我提交的支持单」tab

**it: `无 support.view 权限时显示 403 提示且不发请求`**
- 前置：mock session store，permissions 为空；spy `listSupportTickets`
- 触发：mount 组件
- 断言：页面显示「无权限访问支持中心（403）」；`listSupportTickets` 未被调用

**it: `加载中显示骨架屏`**
- 前置：mock `listSupportTickets` 返回 pending Promise
- 触发：mount 组件
- 断言：存在 `.el-skeleton`

**it: `加载失败显示错误和重试按钮，点击重试重新加载`**
- 前置：mock `listSupportTickets` 第一次 reject `new ApiError('加载失败')`，第二次 resolve 空列表
- 触发：mount 组件，等待错误显示，点击「重试」按钮
- 断言：错误 alert 显示「加载失败」；点击重试后 `listSupportTickets` 被调用两次

**it: `空列表显示空状态和提交按钮`**
- 前置：mock session store，permissions 包含 `support.view` 和 `support.create`；mock `listSupportTickets` 返回 `{ items: [], total: 0, page: 1, pageSize: 20 }`
- 触发：mount 组件
- 断言：存在 `.el-empty`；存在「提交支持单」按钮

### 7.3 `SupportNewView` 新增测试（新建 `apps/web/src/views/support/SupportNewView.spec.ts`，若已存在则更新）

**describe: `SupportNewView`**

**it: `必填字段为空时提交按钮禁用`**
- 前置：mock session store，permissions 包含 `support.create`
- 触发：mount 组件，`global.plugins: [ElementPlus]`
- 断言：提交按钮 `disabled` 属性为 true

**it: `填写必填字段后提交按钮可用`**
- 前置：同上
- 触发：mount 后，给 customer/model/fw_version/issue/expected_at/contact 输入值
- 断言：提交按钮 `disabled` 属性为 false

**it: `提交成功显示成功提示并跳转详情`**
- 前置：mock `createSupportTicket` resolve `{ id: '123' }`；mock router.push
- 触发：填写必填字段后点击提交
- 断言：`ElMessage.success` 被调用（或 spy）；`router.push` 被调用，参数为 `/support/123`

**it: `提交失败显示错误提示`**
- 前置：mock `createSupportTicket` reject `new ApiError('提交失败')`
- 触发：填写必填字段后点击提交
- 断言：`ElMessage.error` 被调用（或 spy）；表单上方 alert 显示「提交失败」

**it: `无 support.create 权限时显示 403 提示`**
- 前置：mock session store，permissions 为空
- 触发：mount 组件
- 断言：页面显示「无权限提交支持单（403）」

---

## 8 明确不准动的地方

| 文件/目录 | 说明 |
|---|---|
| `apps/web/src/api/support.ts` | 不改任何函数签名、请求参数、返回字段 |
| `apps/web/src/api/client.ts` | 不改 |
| `apps/web/src/router/**` | 不改路由 |
| `apps/web/src/stores/session.ts` | 不改 |
| `apps/web/src/composables/usePermission.ts` | 不改 |
| `apps/web/src/views/support/SupportDetailView.vue` | 不改 |
| `apps/web/src/components/support/SupportActions.vue` | 不改（若存在） |
| `apps/web/src/components/support/SupportTimeline.vue` | 不改（若存在） |
| `apps/web/src/components/base/**` | 不删文件，其他页面还在用 |
| `apps/web/src/components/form/**` | 不删文件，其他页面还在用 |
| `apps/web/src/components/table/Pagination.vue` | 不删文件，其他页面还在用 |
| `apps/api/**` | 不改后端 |
| `packages/shared/**` | 不改 |

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `SupportListView.vue` 中不再 import `components/base/*`、`components/table/Pagination.vue`；模板中不再出现 `<BaseButton>`、`<BaseEmpty>`、`<BaseError>`、`<BaseLoading>`、`<Pagination>`。
2. `SupportListView.vue` 模板中出现 `<el-tabs>`、`<el-table>`、`<el-pagination>`、`<el-skeleton>`、`<el-empty>`、`<el-alert>`、`<el-input>`、`<el-select>`。
3. `SupportListView.vue` 中「内部支持」tab-pane 被 `v-if="!isSales"` 包裹。
4. `SupportListView.vue` 中 `activeTab` 初始值为 `isSales.value ? 'mine' : 'all'`。
5. `SupportListView.vue` 中 `switchTab` 函数内 `page.value = 1` 在 `load()` 之前。
6. `SupportNewView.vue` 中不再 import `BaseButton`、`BaseError`、`BaseToast`、`FormInput`、`FormTextarea`；模板中不再出现这些组件。
7. `SupportNewView.vue` 模板中出现 `<el-form>`、`<el-form-item>`、`<el-input>`、`<el-select>`、`<el-date-picker>`；底部有「取消」和「提交」两个按钮，提交按钮 `type="primary"` 且 `:loading="submitting"` `:disabled="hasErrors"`。
8. `SupportNewView.vue` 中 `submit` 成功分支调用 `ElMessage.success('提交成功')` 并 `router.push(\`/support/${ticket.id}\`)`；失败分支调用 `ElMessage.error(message)`。
9. `SupportNewView.vue` 中不再有 `toastVisible`、`toastMessage` 状态，不再渲染 `BaseToast`。
10. 三个 Tag 组件模板中使用 `<el-tag>`，不再 import `BaseTag`；`SupportTags.spec.ts` 断言从 `.tag` 改为 `.el-tag`，且 mount 时 `global.plugins: [ElementPlus]`。
11. 运行 `pnpm --filter web test` 全部通过，无 skip/only/todo。
12. 运行 `pnpm --filter web lint` 无新增错误。
13. 浏览器中 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）访问支持中心：销售默认「我提交的支持单」且无「内部支持」页签；其他角色默认「内部支持」；列表、筛选、分页、新建表单、提交跳转均正常。