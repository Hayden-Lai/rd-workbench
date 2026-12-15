# EP-18 第 0 轮 product 原始回复（2026-12-16 00:14:52 北京时间）

# 设置页迁移到 Element Plus：规则参数与工作日历

## 1 目标与范围

把 `ParamsView.vue`（规则参数）和 `CalendarView.vue`（工作日历）两个设置页从手写组件迁移到 Element Plus，按 Plane 观感重做交互。后端接口、请求参数、返回字段一律不变。

**范围内文件（4 个）：**
- `apps/web/src/views/settings/ParamsView.vue`
- `apps/web/src/views/settings/ParamsView.spec.ts`
- `apps/web/src/views/settings/CalendarView.vue`
- `apps/web/src/views/settings/CalendarView.spec.ts`

**明确不准动：**
- `apps/web/src/api/**`（params.ts、calendar.ts、client.ts 等全部不动）
- `apps/web/src/router/**`
- `apps/web/src/stores/**`
- `apps/web/src/layout/**`
- 其他设置页
- `components/base/**`、`components/form/**` 里的手写组件文件本身（不删，只是本页不再引用）

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/settings/ParamsView.vue`（重写）

**改动内容：**
1. 删除所有 `components/base/**`、`components/form/**` 的 import，改用 Element Plus 组件。
2. 参数列表从手写 `div` 网格改为 `el-table`，每行一个参数。
3. 可编辑参数用 `el-input-number` 替代原生 `input[type=number]`。
4. 不可编辑参数（`editable === false`）显示为只读文本。
5. 修改原因用 `el-input type="textarea"` 替代 `FormTextarea`。
6. 二次确认勾选用 `el-checkbox` 替代原生 checkbox。
7. 保存按钮用 `el-button type="primary"`。
8. 加载态用 `el-skeleton`，错误态用 `el-result` + 重试按钮，空态用 `el-empty`。
9. 成功提示用 `ElMessage.success`（从 `'element-plus'` 导入），替代 `BaseToast`。
10. 无权限提示用 `el-result` 展示 403。
11. 样式全部改用 CSS 变量（`--bg`、`--surface`、`--border`、`--accent` 等），不写硬编码色值。

**保留不变的逻辑：**
- `canManage` 权限判断（`hasPermission('config.admin')`）
- `load()`、`save()` 的 API 调用与参数组装
- `paramError()` 校验逻辑
- `changedKeys`、`hasInvalid`、`canSave` 计算逻辑
- 修改原因至少 10 字、必须勾选确认才能保存

### 2.2 `apps/web/src/views/settings/ParamsView.spec.ts`（更新）

**改动内容：**
1. mount 时 `global.plugins` 加 `ElementPlus`。
2. 选择器从原生 `input[aria-label]` 改为 Element Plus 组件选择器。
3. 保留全部现有用例名与断言意图。
4. 新增 el-input-number 相关交互测试。

### 2.3 `apps/web/src/views/settings/CalendarView.vue`（重写）

**改动内容：**
1. 删除所有 `components/base/**`、`components/form/**` 的 import，改用 Element Plus 组件。
2. 月份选择用 `el-date-picker type="month"` 替代原生 `select`。
3. 日历网格保留 7 列布局，但单元格改用 `el-button` 或 `div` + 点击事件，状态标签用 `el-tag`。
4. 编辑弹窗用 `el-dialog` 替代 `BaseModal`。
5. 日期类型选择用 `el-radio-group` + `el-radio` 替代原生 radio。
6. 备注用 `el-input type="textarea"` 替代 `FormTextarea`。
7. 导入 CSV 用 `el-upload` 或保留隐藏 `input[type=file]` + `el-button` 触发。
8. 保存/取消按钮用 `el-button`。
9. 加载态用 `el-skeleton`，错误态用 `el-result` + 重试按钮，空态用 `el-empty`。
10. 成功提示用 `ElMessage.success`，替代 `BaseToast`。
11. 样式全部改用 CSS 变量。

**保留不变的逻辑：**
- `monthOptions` 计算（前后 12 个月）
- `monthCells()` 日历格子生成逻辑
- `load()`、`saveDay()`、`handleFile()` 的 API 调用
- `KIND_LABEL`、`KIND_COLOR` 映射

### 2.4 `apps/web/src/views/settings/CalendarView.spec.ts`（更新）

**改动内容：**
1. mount 时 `global.plugins` 加 `ElementPlus`。
2. 移除 `TeleportStub`，改用 `attachTo: document.body` 并从 `document.body` 查元素（按 T-9 第 10 条，不要 stub Teleport）。
3. 选择器从原生元素改为 Element Plus 组件选择器。
4. 保留全部现有用例名与断言意图。
5. 新增 el-date-picker 月份切换测试。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/params.ts`）

```typescript
export interface ParamItem {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  isWindow?: boolean;
  editable?: boolean;
}

export interface ParamGroup {
  key: string;
  label: string;
  params: ParamItem[];
}

export interface ParamsResponse {
  effectiveMonth: string;
  nextEffectiveMonth: string;
  groups: ParamGroup[];
}

export interface UpdateParamsRequest {
  changes: Array<{ key: string; value: number | string }>;
  reason: string;
  confirm: boolean;
}

export async function getParams(month?: string): Promise<ParamsResponse>

export function updateParams(
  payload: UpdateParamsRequest,
): Promise<{ versionNo: number; effectiveMonth: string }>
```

### 3.2 API 函数签名（来源：`apps/web/src/api/calendar.ts`）

```typescript
export type CalendarKind = 'work' | 'rest' | 'adjust_work';

export interface CalendarDay {
  day: string;
  kind: CalendarKind;
  note?: string | null;
}

export interface CalendarMonth {
  month: string;
  days: CalendarDay[];
}

export interface CalendarCsvImportResult {
  imported: number;
  errors: Array<{ line: number; message: string }>;
}

export async function getCalendarMonth(month: string): Promise<CalendarMonth>

export function updateCalendarDay(
  day: string,
  kind: CalendarKind,
  note?: string,
): Promise<CalendarDay>

export async function importCalendarCsv(
  file: File,
): Promise<CalendarCsvImportResult>
```

### 3.3 确认弹窗工具（来源：`apps/web/src/utils/confirm.ts`）

```typescript
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 主色确认按钮，其余同上
```

### 3.4 权限判断（来源：`apps/web/src/views/settings/ParamsView.vue` 现有代码）

```typescript
import { usePermission } from '../../composables/usePermission';
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));
```

### 3.5 现有状态→操作规则（来源：`apps/web/src/views/settings/ParamsView.vue` 现有代码）

```typescript
const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);
```

### 3.6 现有日历格子生成逻辑（来源：`apps/web/src/views/settings/CalendarView.vue` 现有代码）

```typescript
function monthCells(): Array<{ day: string; kind: CalendarKind; note: string | null }> {
  const [year, monthPart] = month.value.split('-').map(Number);
  const total = new Date(Date.UTC(year ?? 2026, monthPart ?? 1, 0)).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, 1),
  ).getUTCDay();
  const offset = (firstWeekday + 6) % 7;
  const byDay = new Map(days.value.map((day) => [day.day, day]));
  const cells: Array<{ day: string; kind: CalendarKind; note: string | null }> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push({ day: '', kind: 'work', note: null });
  }
  for (let dayNumber = 1; dayNumber <= total; dayNumber += 1) {
    const day = `${month.value}-${String(dayNumber).padStart(2, '0')}`;
    const stored = byDay.get(day);
    const weekday = new Date(
      Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, dayNumber),
    ).getUTCDay();
    cells.push({
      day,
      kind: stored?.kind ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work'),
      note: stored?.note ?? null,
    });
  }
  return cells;
}
```

### 3.7 现有月份选项生成逻辑（来源：`apps/web/src/views/settings/CalendarView.vue` 现有代码）

```typescript
const monthOptions = computed(() => {
  const [year, monthPart] = month.value.split('-').map(Number);
  const baseYear = Number.isFinite(year)
    ? (year as number)
    : now.getUTCFullYear();
  const baseMonth = Number.isFinite(monthPart) ? (monthPart as number) : 1;
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
    options.push(date.toISOString().slice(0, 7));
  }
  return options;
});
```

---

## 4 页面与交互定义

### 4.1 ParamsView.vue（规则参数）

#### 4.1.1 页面布局

```
┌─────────────────────────────────────────────┐
│ 规则参数                                     │
│ 当前生效月份 2026-12 · 修改将于 2027-01 生效  │
├─────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ │
│ │ 目标                                     │ │
│ │ ┌──────────────┬──────────────────────┐ │ │
│ │ │ A 类目标分    │ {"engineer":45}      │ │ │
│ │ │ 按角色配置    │                      │ │ │
│ │ └──────────────┴──────────────────────┘ │ │
│ └─────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────┐ │
│ │ 窗口                                     │ │
│ │ ┌──────────────┬──────────────────────┐ │ │
│ │ │ 证据截止      │ [3] 工作日            │ │ │
│ │ │ 锁定日后第 N  │ 范围：1-10 工作日     │ │ │
│ │ │ 个工作日      │                      │ │ │
│ │ └──────────────┴──────────────────────┘ │ │
│ │ ...（验收窗口、结算日、申诉窗口）          │ │
│ └─────────────────────────────────────────┘ │
│ ...（抽检、跨月、缓冲、周期变更）             │
├─────────────────────────────────────────────┤
│ [有修改时显示]                               │
│ 修改原因：[textarea]                         │
│ 原因至少 10 个字                             │
│ [✓] 我确认修改规则参数，将于下月生效          │
│                              [保存修改]      │
└─────────────────────────────────────────────┘
```

#### 4.1.2 数据四态

| 状态 | 判断条件 | 展示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton` 多行占位 |
| 错误（无数据） | `error !== '' && data === null` | `el-result` icon="error" + 重试按钮 |
| 空 | `data !== null && data.groups.length === 0` | `el-empty` description="暂无参数配置" |
| 有数据 | `data !== null && data.groups.length > 0` | 分组表格 |

**判断顺序：** 先判断 `!canManage`（403），再判断 `loading`，再判断 `error && !data`，再判断空，最后渲染数据。

#### 4.1.3 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 参数 | 自适应 | `item.label` + `item.description`（小字灰色） |
| 范围 | 自适应 | `item.isWindow` 时显示「范围：min-max unit」 |
| 值 | 200px | 可编辑：`el-input-number`；不可编辑：只读文本 |

**el-input-number 配置：**
- `v-model` 绑定 `edits[item.key]`（需要是 number 类型，用 `Number()` 转换）
- `:min="item.min"`、`:max="item.max"`、`:step="item.step"`
- `:precision` 根据 step 判断：step < 1 时 precision=2，否则 precision=0
- `size="small"`
- `:aria-label="item.label"`（保留，测试用）

**不可编辑参数（`editable === false`）：**
- 显示 `item.value` 原文，用 `el-tag size="small"` 或纯文本
- 不显示输入框

#### 4.1.4 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 保存修改 | 页面底部确认区 | 保存修改 | `changedKeys.length > 0` | 调用 `save()` | `ElMessage.success('保存成功，将于下月生效')` | `ElMessage.error(messageOf(cause))` |
| 重试 | 错误态 | 重试 | `error !== '' && data === null` | 调用 `load()` | — | — |

**保存按钮禁用条件：** `!canSave`（即：无修改、原因不足 10 字、未勾选确认、有校验错误、保存中）

#### 4.1.5 修改原因与确认区

- 仅当 `changedKeys.length > 0` 时显示
- 原因输入：`el-input type="textarea" :rows="3"`，placeholder="请输入修改原因（至少 10 个字）"
- 字数提示：`reason.trim().length > 0 && reason.trim().length < 10` 时显示红色提示「修改原因至少 10 个字」
- 确认勾选：`el-checkbox v-model="confirmed"`，文案「我确认修改规则参数，将于下月生效」

---

### 4.2 CalendarView.vue（工作日历）

#### 4.2.1 页面布局

```
┌─────────────────────────────────────────────┐
│ 工作日历                                     │
│ 维护每日工作日、休息日与调休                   │
│                          [月份选择器] [导入CSV]│
├─────────────────────────────────────────────┤
│ 周一  周二  周三  周四  周五  周六  周日       │
│ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ │
│ │ 1 │ │ 2 │ │ 3 │ │ 4 │ │ 5 │ │ 6 │ │ 7 │ │
│ │工作│ │工作│ │工作│ │工作│ │工作│ │休息│ │调休│ │
│ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ │
│ ...                                         │
└─────────────────────────────────────────────┘
```

#### 4.2.2 数据四态

| 状态 | 判断条件 | 展示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton` 多行占位 |
| 错误 | `error !== ''` | `el-result` icon="error" + 重试按钮 |
| 空 | `!hasData`（`days.length === 0`） | `el-empty` description="暂无日历数据" |
| 有数据 | `hasData` | 日历网格 |

**判断顺序：** 先判断 `loading`，再判断 `error`，再判断空，最后渲染日历。

#### 4.2.3 月份选择器

- 用 `el-date-picker type="month"` 
- `v-model` 绑定 `month`（格式 `YYYY-MM`）
- `:clearable="false"`
- `:disabled-date` 限制前后 12 个月（可选，如果 el-date-picker 的默认范围不够）
- 切换月份时触发 `load()`

**注意：** `el-date-picker type="month"` 的 v-model 值是 `Date` 对象，需要转换。建议用一个中间变量：

```typescript
const monthDate = ref<Date>(new Date());
// watch monthDate，变化时更新 month 字符串并 load()
```

或者用 `value-format="YYYY-MM"` 直接绑定字符串。

#### 4.2.4 日历格子

- 7 列 grid，每格显示：日期数字 + 类型标签（`el-tag`）+ 备注（如有）
- 类型标签颜色：
  - `work`：`el-tag type="success"` 或默认
  - `rest`：`el-tag type="info"`
  - `adjust_work`：`el-tag type="warning"`
- 点击格子打开编辑弹窗
- 空格子（`!cell.day`）不可点击

#### 4.2.5 编辑弹窗（el-dialog）

| 元素 | 组件 | 说明 |
|---|---|---|
| 标题 | `el-dialog title="编辑日期"` | |
| 日期显示 | 纯文本 | `editingDay` |
| 类型选择 | `el-radio-group v-model="editKind"` | 三个 `el-radio`：工作日/休息日/调休 |
| 备注 | `el-input type="textarea" :rows="2"` | 可选 |
| 取消按钮 | `el-button` | 关闭弹窗 |
| 保存按钮 | `el-button type="primary" :loading="saving"` | 调用 `saveDay()` |

#### 4.2.6 导入 CSV

- 用 `el-upload` 组件，配置：
  - `:auto-upload="false"`
  - `:show-file-list="false"`
  - `accept=".csv"`
  - `:on-change="handleFile"`
- 或者保留隐藏 `input[type=file]` + `el-button` 触发
- 导入结果显示：`ElMessage.success('导入 N 条')` + 错误列表（如有）
- 导入错误列表用 `el-alert type="warning"` 或列表展示

#### 4.2.7 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 导入 CSV | 页面头部右侧 | 导入 CSV | 始终显示 | 触发文件选择 | `ElMessage.success('导入 N 条')` | `ElMessage.error(messageOf(cause))` |
| 重试 | 错误态 | 重试 | `error !== ''` | 调用 `load()` | — | — |
| 保存（弹窗内） | 编辑弹窗底部 | 保存 | 弹窗打开时 | 调用 `saveDay()` | `ElMessage.success('保存成功')` | `ElMessage.error(messageOf(cause))` |
| 取消（弹窗内） | 编辑弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |

---

## 5 权限矩阵

### 5.1 ParamsView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 不显示（403） | 不显示（403） | 不显示（403） | 不显示（403） | 显示 |
| 参数表格 | — | — | — | — | 显示 |
| 参数编辑 | — | — | — | — | 可编辑 |
| 修改原因 | — | — | — | — | 可输入 |
| 确认勾选 | — | — | — | — | 可勾选 |
| 保存修改 | — | — | — | — | 显示（满足条件时可点击） |

**说明：** `canManage = hasPermission('config.admin')`。无权限时整个页面显示 403，不发起 `getParams` 请求。

### 5.2 CalendarView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 月份切换 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 日历查看 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 点击日期编辑 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 导入 CSV | 显示 | 显示 | 显示 | 显示 | 显示 |

**说明：** CalendarView 现有代码没有权限判断，所有角色均可访问和操作。迁移后保持此行为不变。

---

## 6 业务规则与边界情况

### 6.1 ParamsView.vue

1. **修改原因长度**：`reason.trim().length >= 10` 才能保存；不足 10 字时保存按钮禁用并显示提示。
2. **二次确认**：必须勾选「我确认修改规则参数，将于下月生效」才能保存。
3. **数值校验**：
   - 非数字：显示「请输入数字」
   - 小于 min：显示「不能小于 {min}」
   - 大于 max：显示「不能大于 {max}」
   - 步进不符：显示「需按 {step} 步进」
4. **不可编辑参数**：`editable === false` 的参数（如 `a_target`）不显示输入框，不参与修改。
5. **保存成功后**：清空原因和确认勾选，重新加载数据。
6. **保存失败**：显示错误信息，保留用户已输入的内容。
7. **空分组**：`groups.length === 0` 时显示空态。
8. **el-input-number 精度**：step < 1 时 precision=2（如 0.05 → 2 位小数），step >= 1 时 precision=0。

### 6.2 CalendarView.vue

1. **月份范围**：前后 12 个月（共 25 个月可选）。
2. **空格子**：月初/月末的空白格子不可点击。
3. **默认类型**：没有后端数据的日期，周末（周六/周日）默认「休息日」，工作日默认「工作日」。
4. **备注可选**：备注为空时保存不传 `note` 字段（`undefined`）。
5. **保存中防重复**：`saving === true` 时保存按钮禁用。
6. **导入 CSV**：导入成功后重新加载当前月份数据；导入失败显示错误信息。
7. **导入结果错误列表**：`importResult.errors` 非空时展示每行错误。
8. **el-date-picker 月份格式**：用 `value-format="YYYY-MM"` 确保绑定字符串格式与 API 一致。

---

## 7 必须新增或更新的测试用例清单

### 7.1 ParamsView.spec.ts

**保留现有用例（更新选择器）：**

| 现有用例名 | 更新内容 |
|---|---|
| `params page > 渲染六个分组与下月生效提示，修改需原因和二次确认` | 选择器改为 Element Plus 组件 |
| `params page > 窗口参数可编辑，超范围报错且保存禁用` | 选择器改为 Element Plus 组件 |
| `params page > 无 config.admin 权限显示 403` | 断言改为 `el-result` 的 403 文案 |
| `window params form > 窗口参数显示范围提示且全部可编辑` | 选择器改为 Element Plus 组件 |

**新增用例：**

```typescript
describe('params page el-input-number', () => {
  it('el-input-number 修改值后触发变更检测', async () => {
    // 前置：mock getParams 返回 buildParams()
    // 触发：找到抽检比例的 el-input-number，用 setValue 或直接修改内部 input
    // 断言：changedKeys 包含 sample_rate，确认区显示
  });

  it('el-input-number 超范围时显示校验错误', async () => {
    // 前置：mock getParams 返回 buildParams()
    // 触发：设置证据截止为 99
    // 断言：显示「不能大于 10」，保存按钮禁用
  });
});
```

**Element Plus 组件测试注意事项：**
- mount 时 `global.plugins: [pinia, ElementPlus]`
- `el-input-number` 的值修改：找到内部 `input` 元素，`setValue` 后 `trigger('input')` 和 `trigger('change')`
- `el-checkbox` 勾选：`wrapper.find('.el-checkbox').trigger('click')` 或找到内部 input 后 `setValue(true)`
- `el-input textarea`：`wrapper.find('textarea').setValue('...')`

### 7.2 CalendarView.spec.ts

**保留现有用例（更新选择器）：**

| 现有用例名 | 更新内容 |
|---|---|
| `calendar page > renders month view with days` | 选择器改为 Element Plus 组件 |
| `calendar page > click day opens edit dialog and saves` | 弹窗从 `document.body` 查元素 |
| `calendar page > csv import shows errors` | 选择器改为 Element Plus 组件 |
| `calendar page > shows loading and error states with retry` | 选择器改为 Element Plus 组件 |

**新增用例：**

```typescript
describe('calendar page el-date-picker', () => {
  it('切换月份后重新加载数据', async () => {
    // 前置：mock getCalendarMonth 返回 2026-12 数据
    // 触发：打开 el-date-picker，选择 2026-11
    // 断言：getCalendarMonth 被调用，参数为 '2026-11'
  });
});

describe('calendar page el-dialog', () => {
  it('编辑弹窗中切换类型并保存', async () => {
    // 前置：mock getCalendarMonth 返回数据
    // 触发：点击日期格子，在弹窗中选「休息日」，点保存
    // 断言：updateCalendarDay 被调用，参数正确
  });
});
```

**Element Plus 组件测试注意事项：**
- mount 时 `global.plugins: [ElementPlus]`，`attachTo: document.body`
- **不要** stub Teleport（T-9 第 10 条）
- `el-dialog` 内容从 `document.body` 查询
- `el-date-picker` 月份选择：点击输入框打开面板，从 `document.body` 查面板中的月份选项
- `el-radio` 选择：`wrapper.find('input[type="radio"][value="rest"]').setValue(true)` 或找到对应 label 点击

---

## 8 明确不准动的地方

1. **`apps/web/src/api/**`**：params.ts、calendar.ts、client.ts 等全部不动，不新增 API 函数，不修改请求参数和返回字段。
2. **`apps/web/src/router/**`**：路由配置不动。
3. **`apps/web/src/stores/**`**：stores 不动。
4. **`apps/web/src/layout/**`**：布局不动。
5. **`components/base/**`、`components/form/**`**：手写组件文件本身不删、不改（其他页面还在用），只是本页不再引用。
6. **其他设置页**：不动。
7. **`apps/web/src/utils/confirm.ts`**：不动，直接使用。
8. **`apps/web/src/styles/tokens.css`**：不动，直接使用 CSS 变量。
9. **后端接口**：请求参数、返回字段、HTTP 方法、URL 全部不变。
10. **现有测试用例名**：不得改名、不得删除、不得 skip/only/todo。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`ParamsView.vue` 和 `CalendarView.vue` 中不再 import `components/base/**` 或 `components/form/**` 的任何组件；grep 确认无 `BaseButton`、`BaseModal`、`BaseToast`、`BaseLoading`、`BaseError`、`BaseEmpty`、`BaseTag`、`FormTextarea` 等引用。

2. **Element Plus 使用**：两个页面中使用了 `el-button`、`el-table`（ParamsView）、`el-input-number`（ParamsView）、`el-dialog`（CalendarView）、`el-date-picker`（CalendarView）、`el-tag`（CalendarView）、`el-radio-group`（CalendarView）、`el-skeleton`、`el-result`、`el-empty` 等组件；`ElMessage` 从 `'element-plus'` 导入。

3. **API 不变**：`git diff apps/web/src/api/` 为空；页面中无直接 `fetch` 调用。

4. **权限不变**：ParamsView 仍用 `hasPermission('config.admin')` 判断，无权限时显示 403 且不调用 `getParams`；CalendarView 无权限判断，所有角色可访问。

5. **按钮规则**：每个区域只有一个 `type="primary"` 按钮；无权限按钮用 `v-if` 隐藏；无灰色禁用按钮（除保存中/条件不满足的禁用）。

6. **弹窗规则**：无 `window.prompt` / `window.confirm` / `window.alert`；编辑弹窗用 `el-dialog`。

7. **测试通过**：`cd apps/web && npx vitest run src/views/settings/ParamsView.spec.ts src/views/settings/CalendarView.spec.ts` 全部通过，无 skip/only/todo。

8. **测试用例保留**：现有 spec 中所有 `it('...')` 名称在更新后的 spec 中仍存在，断言意图不变。

9. **样式规范**：两个页面的 `<style scoped>` 中只使用 CSS 变量（`var(--xxx)`），无硬编码色值（如 `#fff`、`rgb()` 等）。

10. **类型安全**：`npx vue-tsc --noEmit` 无新增类型错误。

11. **视觉验收**：总管在浏览器中以 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图确认页面正常渲染，无样式错乱。