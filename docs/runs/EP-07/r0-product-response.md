# EP-07 第 0 轮 product 原始回复（2026-12-15 16:33:57 北京时间）

# EP-07 结算页迁移到 Element Plus 规格

## 1 目标与范围

把结算中心页面（SettlementView.vue）从手写基础组件迁移到 Element Plus，并实现「默认显示最近一个有数据的月份」。

**范围**：
- 改 3 个文件：`SettlementView.vue`、`SettlementTable.vue`、`SettlementActions.vue`
- 改 2 个测试文件：`SettlementView.spec.ts`、`settlement.spec.ts`
- 预计改动 ≤ 400 行

**不改**：api 目录、MyPointsView 及 points 组件、router、stores。

**口径**：
- 后端接口、请求参数、返回字段一律不变
- 所有 HTTP 只走 `apps/web/src/api/*.ts`，页面里不得直接 fetch
- 组件用 Element Plus（已全量注册，含中文 locale）
- 提示用 `ElMessage`（从 `'element-plus'` 导入）
- 图标从 `'@element-plus/icons-vue'` 按需导入
- 不再 import `components/base` 与 `components/form` 里的手写组件
- 颜色只用 CSS 变量，不写硬编码色值
- 危险操作红色 + `confirmDanger` 二次确认
- 无权限按钮 `v-if` 隐藏，不显示灰色也不点了才报错
- 销售看不到该页（保持现状，路由层已控制）

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/SettlementView.vue`（重写 script + template + style）

**script 改动**：
1. 删除所有 `components/base/*` 的 import。
2. 新增 import：
   ```ts
   import { ElMessage } from 'element-plus';
   import { confirmDanger } from '../utils/confirm';
   ```
3. 新增状态：
   ```ts
   const month = ref('');                    // 初始为空，由 resolveDefaultMonth 填充
   const userPickedMonth = ref(false);       // 用户是否手动选过月份
   const resolvingDefault = ref(false);      // 是否正在回溯查找默认月份
   ```
4. 新增函数 `resolveDefaultMonth()`（签名见 6.1 节）。
5. `onMounted` 改为先调 `resolveDefaultMonth()`，再调 `load()`。
6. 月份选择器 `@change` 事件里先设 `userPickedMonth = true`，再调 `load()`。
7. `handlePublish` 改为 async，先 `await confirmDanger(...)`，确认后才执行。
8. `handleGenerate`、`handleCheck`、`handleNewVersion`、`handleCreatePeriod` 保持逻辑不变，只把 `notice` 改为 `ElMessage.success`，`error` 改为 `ElMessage.error`。
9. 删除 `notice` ref，改用 `ElMessage`。

**template 改动**：
1. 头部月份选择器：`<input type="month">` → `<el-date-picker type="month" v-model="month" value-format="YYYY-MM" format="YYYY-MM" :clearable="false" @change="onMonthChange" />`
2. 加载态：`<BaseLoading>` → `<el-skeleton :rows="6" animated />`
3. 错误态：`<BaseError>` → `<el-result icon="error" title="加载失败" :sub-title="error">` + `<el-button type="primary" @click="load">重试</el-button>`
4. 期间不存在：`<BaseEmpty>` → `<el-empty description="该月期间尚未创建" />`；`<BaseButton>` → `<el-button>`
5. 批次信息卡：`<BaseTag>` → `<el-tag :type="batch.status === 'published' ? 'success' : 'info'">`
6. 操作区：用 `<SettlementActions>` 组件（改造后），传 `batchStatus`、`canPublish`、`loading`，监听 `generate-draft`、`check`、`publish`、`new-version` 事件。
7. 空批次：`<BaseEmpty>` → `<el-empty description="该期间暂无结算批次" />`
8. 成功提示：删除 `<p class="settlement-notice">`，改用 `ElMessage`。
9. 表格：`<SettlementTable :rows="rows" :loading="loading" />` 保持调用方式不变。

**style 改动**：
1. 删除手写按钮、输入框、表格相关样式。
2. 保留页面布局样式（`.settlement-view`、`.settlement-head`、`.settlement-batch` 等），改用 CSS 变量。
3. 卡片样式：白底 + 1px 细边框 + 圆角 12px + 无阴影。

### 2.2 `apps/web/src/components/settlement/SettlementTable.vue`（重写）

**script 改动**：
1. 删除 `BaseEmpty`、`BaseLoading` import。
2. props 保持不变：`rows: SettlementRow[]`、`loading?: boolean`。

**template 改动**：
1. 加载态：`<BaseLoading>` → `<el-skeleton :rows="5" animated />`
2. 空态：`<BaseEmpty>` → `<el-empty description="暂无结算行" />`
3. 表格：手写 `<table>` → `<el-table :data="rows" size="small" border>`
4. 列定义：
   - 用户：`<el-table-column prop="userId" label="用户" width="80" />`
   - A 分：`<el-table-column prop="aPoints" label="A 分" width="80" align="right" />`
   - B 分：`<el-table-column prop="bPoints" label="B 分" width="80" align="right" />`
   - C 分：`<el-table-column prop="cPoints" label="C 分" width="80" align="right" />`
   - D 分：`<el-table-column prop="dPoints" label="D 分" width="80" align="right" />`
   - 总分：`<el-table-column prop="totalPoints" label="总分" width="90" align="right" />`（加粗）
   - A 完成率：`<el-table-column label="A 完成率" width="100" align="right">`，模板 `{{ row.aRate }}%`
   - A 占比：`<el-table-column label="A 占比" width="90" align="right">`，模板 `{{ row.aShare }}%`
   - 反馈：`<el-table-column prop="feedback" label="反馈" width="90" />`
   - KPI 原始：`<el-table-column prop="kpiRaw" label="KPI 原始" width="100" align="right" />`
   - KPI 封顶：`<el-table-column prop="kpiCapped" label="KPI 封顶" width="100" align="right" />`
   - KPI 结算：`<el-table-column prop="kpiScore" label="KPI 结算" width="100" align="right" />`
   - 规则版本：`<el-table-column prop="ruleVersionNo" label="规则版本" width="90" />`

**style 改动**：
1. 删除手写表格样式。
2. 保留容器样式（白底卡片 + 细边框 + 圆角）。

### 2.3 `apps/web/src/components/settlement/SettlementActions.vue`（重写）

**script 改动**：
1. 删除 `BaseButton` import。
2. props 保持不变：`batchStatus: SettlementStatus`、`canPublish?: boolean`、`loading?: boolean`。
3. emit 保持不变：`generate-draft`、`check`、`publish`、`new-version`。

**template 改动**：
1. 草稿状态：
   - 主按钮「发布」：`<el-button type="primary" size="small" :disabled="!canPublish || loading" :loading="loading" @click="emit('publish')">发布</el-button>`
   - 更多菜单（`<el-dropdown>`）：
     - 「生成草稿」：`<el-button type="primary" size="small" :disabled="!canPublish || loading" :loading="loading" @click="emit('generate-draft')">生成草稿</el-button>`
     - 「检查异常」：`<el-button size="small" :disabled="!canPublish || loading" @click="emit('check')">检查异常</el-button>`
2. 已发布状态：
   - 主按钮「生成新版本」：`<el-button type="primary" size="small" :disabled="!canPublish || loading" :loading="loading" @click="emit('new-version')">生成新版本</el-button>`
3. 无 `canPublish` 时，所有按钮 `v-if` 隐藏。

**style 改动**：
1. 删除手写按钮样式。
2. 保留容器样式（flex 布局 + gap）。

### 2.4 `apps/web/src/views/SettlementView.spec.ts`（更新）

1. 更新 mock：新增 `vi.mock('../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }))`
2. 更新 `mountView`：`global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
3. 更新月份选择器交互：`input[type="month"]` → `.el-date-picker input` 或直接操作组件
4. 更新按钮查找：`button` 文本查找改为 `.el-button` 文本查找
5. 新增用例（见第 7 节）

### 2.5 `apps/web/src/components/settlement/settlement.spec.ts`（更新）

1. 更新 mock：新增 `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }))`
2. 更新 `mountView`：`global.plugins` 加 `ElementPlus`
3. 更新月份选择器交互
4. 更新按钮查找
5. 新增用例（见第 7 节）

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/settlement.ts`）

```ts
export async function getSettlement(periodId: number): Promise<{
  batch: SettlementBatch;
  rows: SettlementRow[];
}> {
  const response = await get<{ batch: BatchApiRow; rows: RowApiRow[] }>(
    `/settlement/${periodId}`,
  );
  return {
    batch: toBatch(response.batch),
    rows: (response.rows ?? []).map(toRow),
  };
}

export function generateDraft(periodId: number): Promise<unknown> {
  return post('/settlement/draft', { body: { periodId } });
}

export async function checkSettlement(periodId: number): Promise<{
  blocked: boolean;
  reason?: string;
  unacceptedCount?: number;
}> {
  return get('/settlement/check', { query: { periodId } });
}

export function publishSettlement(periodId: number): Promise<unknown> {
  return post('/settlement/publish', { body: { periodId } });
}

export function createNewVersion(periodId: number): Promise<unknown> {
  return post('/settlement/new-version', { body: { periodId } });
}
```

### 3.2 API 函数签名（来源：`apps/web/src/api/period.ts`）

```ts
export async function getPeriodByMonth(
  month: string,
): Promise<PeriodInfo | null> {
  try {
    return await get<PeriodInfo>(`/periods/${encodeURIComponent(month)}`);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      return null;
    }
    throw cause;
  }
}

export function ensurePeriod(month: string): Promise<PeriodCreateResult> {
  return post('/periods', { body: { month } });
}
```

### 3.3 类型定义（来源：`apps/web/src/api/settlement.ts`）

```ts
export type SettlementStatus = 'draft' | 'published';

export interface SettlementBatch {
  id: number;
  periodId: number;
  status: SettlementStatus;
  version: number;
  publishedBy: number | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface SettlementRow {
  id: number;
  batchId: number;
  userId: number;
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aRate: number;
  aShare: number;
  feedback: string;
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  ruleVersionNo: string;
}
```

### 3.4 类型定义（来源：`apps/web/src/api/period.ts`）

```ts
export interface PeriodInfo {
  id: number;
  month: string;
  status: string;
}

export interface PeriodCreateResult extends PeriodInfo {
  created: boolean;
}
```

### 3.5 确认弹窗函数（来源：`apps/web/src/utils/confirm.ts`，EP-00 新增）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.6 权限判断（来源：`apps/web/src/stores/session.ts`）

```ts
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
}
```

### 3.7 现有 SettlementActions props/emit（来源：`apps/web/src/components/settlement/SettlementActions.vue`）

```ts
withDefaults(
  defineProps<{
    batchStatus: SettlementStatus;
    canPublish?: boolean;
    loading?: boolean;
  }>(),
  { canPublish: false, loading: false },
);

const emit = defineEmits<{
  'generate-draft': [];
  check: [];
  publish: [];
  'new-version': [];
}>();
```

### 3.8 现有状态→操作规则（来源：`apps/web/src/views/SettlementView.vue`）

- `canPublish = sessionStore.permissions.includes('settlement.publish')`
- `canCreatePeriod = sessionStore.permissions.includes('config.admin')`
- `canOperate = periodId !== null`
- `actionDisabled = !canOperate || submitting`
- 草稿状态显示：生成草稿、检查异常、发布
- 已发布状态显示：生成新版本
- 期间不存在时：有 `config.admin` 显示「创建期间」
- 批次不存在时：有 `settlement.publish` 显示「生成草稿」

---

## 4 页面与交互定义

### 4.1 页面结构

```
┌─────────────────────────────────────────────┐
│ 结算中心                    期间 [月份选择器] │
│ 月度结算批次与个人结算行                      │
├─────────────────────────────────────────────┤
│ [批次信息卡]                                 │
│ 2026-12 [草稿/已发布] v1 发布于 2026-12-14   │
│ [操作区：主按钮 + 更多菜单]                   │
├─────────────────────────────────────────────┤
│ [结算行表格]                                 │
└─────────────────────────────────────────────┘
```

### 4.2 数据四态

| 数据块 | 加载中 | 错误 | 空 | 有数据 |
|---|---|---|---|---|
| 默认月份回溯 | `resolvingDefault === true` 时显示 `<el-skeleton>` | 回溯中某次请求非 404 报错 → 显示 `<el-result>` + 重试 | 回溯 12 个月全部无数据 → `month` 设为当月，显示空状态 | 找到有数据月份 → `month` 设为该月，正常加载 |
| 期间信息 | `loading === true` 时显示 `<el-skeleton>` | `error !== ''` 时显示 `<el-result>` + 重试 | `periodMissing === true` 时显示 `<el-empty>` + 创建期间按钮 | `periodId !== null` 时正常显示 |
| 批次信息 | `loading === true` 时显示 `<el-skeleton>` | `error !== ''` 时显示 `<el-result>` + 重试 | `batch === null` 时显示 `<el-empty>` + 生成草稿按钮 | `batch !== null` 时显示批次卡 |
| 结算行表格 | `loading === true` 时显示 `<el-skeleton>` | `error !== ''` 时显示 `<el-result>` + 重试 | `rows.length === 0` 时显示 `<el-empty description="暂无结算行" />` | `rows.length > 0` 时显示 `<el-table>` |

**判断顺序**：`loading` → `error` → `periodMissing` → `batch === null` → 正常显示。

### 4.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 月份选择器 | 头部右侧 | 当前月份（YYYY-MM） | 始终显示 | 设置 `userPickedMonth = true`，调 `load()` | 无 | `ElMessage.error` |
| 创建期间 | 期间不存在空态下方 | 创建期间 | `periodMissing && canCreatePeriod` | 调 `ensurePeriod(month)`，成功后 `load()` | `ElMessage.success('期间已创建')` | `ElMessage.error` |
| 生成草稿 | 批次不存在空态下方 | 生成草稿 | `batch === null && canPublish` | 调 `generateDraft(periodId)`，成功后 `load()` | `ElMessage.success('草稿已生成')` | `ElMessage.error` |
| 发布 | 操作区主按钮 | 发布 | `batch?.status === 'draft' && canPublish` | `await confirmDanger('发布后结算结果将对外可见，确定发布吗？', { title: '发布结算', confirmText: '发布' })`，确认后调 `publishSettlement(periodId)`，成功后 `load()` | `ElMessage.success('发布成功')` | `ElMessage.error` |
| 生成草稿（更多） | 更多菜单 | 生成草稿 | `batch?.status === 'draft' && canPublish` | 调 `generateDraft(periodId)`，成功后 `load()` | `ElMessage.success('草稿已生成')` | `ElMessage.error` |
| 检查异常（更多） | 更多菜单 | 检查异常 | `batch?.status === 'draft' && canPublish` | 调 `checkSettlement(periodId)` | 有阻断：`ElMessage.warning`；无异常：`ElMessage.success('检查完成，无异常')` | `ElMessage.error` |
| 生成新版本 | 操作区主按钮 | 生成新版本 | `batch?.status === 'published' && canPublish` | 调 `createNewVersion(periodId)`，成功后 `load()` | `ElMessage.success('新版本已生成')` | `ElMessage.error` |

---

## 5 权限矩阵

| 按钮/区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 不显示（路由层控制） | 显示 | 显示 | 显示 | 显示 |
| 月份选择器 | - | 显示 | 显示 | 显示 | 显示 |
| 创建期间 | - | 隐藏 | 隐藏 | 隐藏 | 显示（`config.admin`） |
| 生成草稿 | - | 隐藏 | 隐藏 | 显示（`settlement.publish`） | 显示（`settlement.publish`） |
| 检查异常 | - | 隐藏 | 隐藏 | 显示（`settlement.publish`） | 显示（`settlement.publish`） |
| 发布 | - | 隐藏 | 隐藏 | 显示（`settlement.publish`） | 显示（`settlement.publish`） |
| 生成新版本 | - | 隐藏 | 隐藏 | 显示（`settlement.publish`） | 显示（`settlement.publish`） |
| 结算行表格 | - | 只读 | 只读 | 只读 | 只读 |

**说明**：
- 工程师和组长有 `settlement.view` 权限，可以看到页面和表格，但没有 `settlement.publish` 权限，所以看不到任何操作按钮。
- 经理和 BOSS 有 `settlement.publish` 权限，可以看到所有操作按钮。
- BOSS 额外有 `config.admin` 权限，可以看到「创建期间」按钮。
- 销售没有 `settlement.view` 权限，路由层已控制不显示该页。

---

## 6 业务规则与边界情况

### 6.1 默认月份回溯算法

**函数签名**：

```ts
async function resolveDefaultMonth(): Promise<void>
```

**算法**：
1. 取当前月份 `currentMonth = new Date().toISOString().slice(0, 7)`（格式 `YYYY-MM`）。
2. 从当前月份开始，向前回溯最多 12 个月（含当月）。
3. 对每个月：
   a. 调 `getPeriodByMonth(month)`。
   b. 如果返回 `null`（期间不存在），继续回溯下一个月。
   c. 如果返回 `PeriodInfo`，调 `getSettlement(info.id)`。
      - 如果成功且 `rows.length > 0`，则 `month = 该月`，停止回溯，返回。
      - 如果成功但 `rows.length === 0`，继续回溯下一个月。
      - 如果 `ApiError.status === 404`（批次不存在），继续回溯下一个月。
      - 其他错误：抛出，由 `load()` 的 catch 处理。
4. 如果 12 个月全部无数据，`month = currentMonth`，显示当月空状态。

**并发上限**：1（逐月串行调用，不并发）。

**算例 1**：当月 2026-12 无数据，2026-11 有数据
- 输入：`getPeriodByMonth('2026-12')` 返回 `{ id: 1, month: '2026-12', status: 'active' }`，`getSettlement(1)` 返回 `{ batch: {...}, rows: [] }`
- `getPeriodByMonth('2026-11')` 返回 `{ id: 2, month: '2026-11', status: 'active' }`，`getSettlement(2)` 返回 `{ batch: {...}, rows: [{...}] }`
- 输出：`month = '2026-11'`，页面显示 2026-11 的结算数据

**算例 2**：12 个月全部无数据
- 输入：`getPeriodByMonth` 对 12 个月都返回 `null`，或 `getSettlement` 都返回 `rows: []` 或 404
- 输出：`month = '2026-12'`（当月），页面显示当月空状态

**算例 3**：当月有数据
- 输入：`getPeriodByMonth('2026-12')` 返回 `{ id: 1, ... }`，`getSettlement(1)` 返回 `{ batch: {...}, rows: [{...}] }`
- 输出：`month = '2026-12'`，页面显示当月数据，不再回溯

### 6.2 用户手动选月后不回溯

- 用户通过月份选择器选择月份后，设置 `userPickedMonth = true`。
- 之后 `load()` 只加载用户选择的月份，不再调 `resolveDefaultMonth()`。
- 页面刷新后 `userPickedMonth` 重置为 `false`，重新回溯。

### 6.3 边界情况

| 情况 | 处理 |
|---|---|
| 回溯中某次 `getPeriodByMonth` 返回非 404 错误 | 抛出，`load()` 的 catch 显示错误 |
| 回溯中某次 `getSettlement` 返回非 404 错误 | 抛出，`load()` 的 catch 显示错误 |
| 期间不存在 | 显示 `<el-empty description="该月期间尚未创建" />`，有 `config.admin` 显示「创建期间」 |
| 批次不存在（404） | 显示 `<el-empty description="该期间暂无结算批次" />`，有 `settlement.publish` 显示「生成草稿」 |
| 批次存在但 `rows` 为空 | 显示 `<el-empty description="暂无结算行" />` |
| 发布确认弹窗取消 | 不调 `publishSettlement`，不显示任何提示 |
| 发布确认弹窗确认 | 调 `publishSettlement`，成功后 `ElMessage.success('发布成功')` |
| 操作进行中（`submitting === true`） | 所有操作按钮禁用 |
| 月份选择器清空 | `clearable` 设为 `false`，不允许清空 |

---

## 7 必须新增或更新的测试用例清单

### 7.1 `apps/web/src/views/SettlementView.spec.ts`

**更新现有用例**：
1. `选月后用解析出的数字 id 调 getSettlement`：月份选择器交互改为 Element Plus 组件。
2. `期间不存在时不显示生成/检查/发布按钮`：按钮查找改为 `.el-button`。
3. `有 config.admin 时创建期间后重新加载`：按钮查找改为 `.el-button`。

**新增用例**：

```ts
describe('settlement view default month', () => {
  it('当月无数据回溯到上月', async () => {
    // 前置：mock getPeriodByMonth 对 2026-12 返回 { id: 1 }，对 2026-11 返回 { id: 2 }
    // mock getSettlement 对 1 返回 { batch, rows: [] }，对 2 返回 { batch, rows: [ROW] }
    // 触发：mountView(['settlement.view', 'settlement.publish'])
    // 断言：getPeriodByMonth 被调用至少 2 次；getSettlement 被调用至少 2 次；
    //       month 显示为 2026-11；页面显示结算行
  });

  it('全部无数据显示当月空状态', async () => {
    // 前置：mock getPeriodByMonth 对 12 个月都返回 null
    // 触发：mountView(['settlement.view', 'settlement.publish'])
    // 断言：getPeriodByMonth 被调用 12 次；month 显示为当月；
    //       页面显示「该月期间尚未创建」
  });

  it('手动选月份后不回溯', async () => {
    // 前置：mock getPeriodByMonth 对 2026-12 返回 { id: 1 }，getSettlement 对 1 返回 { batch, rows: [ROW] }
    // 触发：mountView → 等默认加载完成 → 选择月份 2026-10 → 等加载完成
    // 断言：getPeriodByMonth 被调用次数不增加（或只增加 1 次，即用户选的月份）
    //       getSettlement 被调用次数不增加（或只增加 1 次）
  });
});

describe('settlement view publish confirmation', () => {
  it('发布需要二次确认', async () => {
    // 前置：mock confirmDanger 返回 false
    // 触发：mountView(['settlement.view', 'settlement.publish']) → 点击「发布」
    // 断言：publishSettlement 未被调用
  });

  it('确认后发布成功', async () => {
    // 前置：mock confirmDanger 返回 true
    // 触发：mountView(['settlement.view', 'settlement.publish']) → 点击「发布」
    // 断言：publishSettlement 被调用；ElMessage.success 被调用
  });
});
```

### 7.2 `apps/web/src/components/settlement/settlement.spec.ts`

**更新现有用例**：
1. `生成草稿→检查异常→发布流程`：按钮查找改为 `.el-button`；发布前 mock `confirmDanger` 返回 true。
2. `组长看不到发布按钮`：按钮查找改为 `.el-button`。
3. `发布后行只读，修改入口生成新版本`：按钮查找改为 `.el-button`。

**新增用例**：

```ts
describe('settlement actions element plus', () => {
  it('草稿状态显示发布主按钮和更多菜单', async () => {
    // 前置：mock getSettlement 返回 draft batch
    // 触发：renderView(['settlement.view', 'settlement.publish'])
    // 断言：页面有「发布」主按钮；「生成草稿」「检查异常」在更多菜单中
  });

  it('已发布状态显示生成新版本主按钮', async () => {
    // 前置：mock getSettlement 返回 published batch
    // 触发：renderView(['settlement.view', 'settlement.publish'])
    // 断言：页面有「生成新版本」主按钮；没有「发布」按钮
  });

  it('无权限时操作按钮隐藏', async () => {
    // 前置：mock getSettlement 返回 draft batch
    // 触发：renderView(['settlement.view'])
    // 断言：页面没有「发布」「生成草稿」「检查异常」按钮
  });
});
```

---

## 8 明确不准动的地方

1. **`apps/web/src/api/` 目录**：所有 API 文件（`settlement.ts`、`period.ts`、`client.ts` 等）不得修改。
2. **`apps/web/src/views/MyPointsView.vue`** 及 `apps/web/src/components/points/` 目录：不得修改。
3. **`apps/web/src/router/`**：不得修改路由配置。
4. **`apps/web/src/stores/`**：不得修改 stores。
5. **`apps/web/src/components/base/`** 和 **`apps/web/src/components/form/`**：文件本身不删，其他页面还在用。
6. **`apps/web/src/utils/confirm.ts`**：不得修改，只调用。
7. **后端接口、请求参数、返回字段**：一律不变。
8. **已有测试用例**：不得删除，不得用 `skip`/`only`/`todo`。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`SettlementView.vue`、`SettlementTable.vue`、`SettlementActions.vue` 中不再 import `components/base/*` 或 `components/form/*` 的任何组件。
2. **Element Plus 使用**：三个文件中使用了 `<el-button>`、`<el-table>`、`<el-date-picker>`、`<el-empty>`、`<el-skeleton>`、`<el-dropdown>`、`<el-tag>`、`<el-result>` 等 Element Plus 组件。
3. **提示方式**：所有成功/失败提示使用 `ElMessage`（从 `'element-plus'` 导入），页面中无 `<p class="settlement-notice">`。
4. **危险操作确认**：`handlePublish` 中调用了 `confirmDanger`，且确认后才调 `publishSettlement`。
5. **默认月份回溯**：`SettlementView.vue` 中有 `resolveDefaultMonth` 函数，从当月向前回溯最多 12 个月，逐月串行调用 `getPeriodByMonth` + `getSettlement`，遇到有数据的月份停止。
6. **手动选月不回溯**：月份选择器 `@change` 事件中设置 `userPickedMonth = true`，之后 `load()` 不再调 `resolveDefaultMonth`。
7. **权限隐藏**：无 `settlement.publish` 权限时，操作按钮不渲染（`v-if` 隐藏），不是 disabled。
8. **测试通过**：`pnpm test` 全部通过，无 `skip`/`only`/`todo`。
9. **测试覆盖**：新增用例覆盖「当月无数据回溯到上月」「全部无数据显示当月空状态」「手动选月份后不回溯」「发布需二次确认」四个场景。
10. **视觉规范**：颜色只用 CSS 变量（`var(--bg)`、`var(--surface)`、`var(--border)`、`var(--accent)` 等），无硬编码色值；卡片白底 + 1px 细边框 + 圆角 12px + 无阴影。
11. **不改动范围**：`api/`、`router/`、`stores/`、`MyPointsView.vue`、`components/points/`、`components/base/`、`components/form/`、`utils/confirm.ts` 均无改动。