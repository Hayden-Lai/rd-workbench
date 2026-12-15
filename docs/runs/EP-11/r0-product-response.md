# EP-11 第 0 轮 product 原始回复（2026-12-16 00:14:54 北京时间）

# 新建任务页迁移到 Element Plus 详细规格

## 1 目标与范围

把 `apps/web/src/views/NewTaskView.vue` 从手写组件迁移到 Element Plus，同时迁移它依赖的两个子组件 `DodEditor.vue` 和 `MonthAlloc.vue`。

**范围**：
- 改 3 个文件：`NewTaskView.vue`、`DodEditor.vue`、`MonthAlloc.vue`
- 改 1 个测试文件：`NewTaskView.spec.ts`

**不改**：
- `api/` 目录下所有文件
- `router/`、`stores/`、`AppShell`
- 任务详情页
- 其他任何页面和组件

**保留**：
- 现有校验规则（`canSubmit`、`dodInvalid`、`allocInvalid` 的计算逻辑）
- 提交接口 `createTask` 的调用参数和返回处理
- 提交成功后跳转 `/tasks/${task.id}`
- 现有 spec 的全部用例名与断言意图

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/NewTaskView.vue`（重写）

**改动内容**：
1. 删除所有 `components/base/*` 和 `components/form/*` 的 import。
2. 新增 import：`ElMessage`（来自 `'element-plus'`）。
3. 模板中：
   - `<BaseButton>` → `<el-button>`
   - `<BaseLoading>` → `<el-skeleton>` 或 `<el-skeleton :rows="6" animated />`
   - `<BaseEmpty>` → `<el-empty>`
   - `<BaseError>` → `<el-alert type="error">` + 重试按钮
   - `<FormInput>` → `<el-input>` 包在 `<el-form-item>` 里
   - `<FormSelect>` → `<el-select>` + `<el-option>` 包在 `<el-form-item>` 里
   - `<FormTextarea>` → `<el-input type="textarea">` 包在 `<el-form-item>` 里
   - `<DateRangePicker>` → `<el-date-picker type="daterange">` 包在 `<el-form-item>` 里
   - `<DodEditor>` 和 `<MonthAlloc>` 保持组件引用不变（组件内部自己迁移）
4. 表单外层用 `<el-form label-position="top">`。
5. 新增 `submitAttempted` ref，控制必填错误只在提交后显示。
6. 新增 `fieldErrors` computed，计算每个必填字段的错误文案。
7. 日期范围用 `dateRange` ref（`[string, string] | null`），替代 `startDate` 和 `dueDate` 两个独立 ref；保留 `startDate` 和 `dueDate` 作为 computed 从 `dateRange` 派生，避免改动 `months`、`isCrossMonth`、`onDatesChange` 等现有逻辑。
8. 提交按钮：`<el-button type="primary" native-type="submit" :loading="submitting" :disabled="!canSubmit">创建任务</el-button>`。
9. 返回按钮：`<el-button @click="router.back()">返回</el-button>`。
10. 提交成功后 `ElMessage.success('创建成功')`，失败后 `ElMessage.error(message)`。

### 2.2 `apps/web/src/components/tasks/DodEditor.vue`（重写）

**改动内容**：
1. 删除 `BaseButton`、`FormInput` 的 import。
2. 模板中：
   - `<BaseButton>` → `<el-button>`
   - `<FormInput>` → `<el-input>` 包在 `<el-form-item>` 里
3. 保留 props、emit、`updateItem`、`addItem`、`removeItem`、`restoreTemplate` 的逻辑不变。
4. 删除按钮用 `<el-button type="danger" text>`，点击时调用 `confirmDanger` 二次确认。
5. 空状态用 `<el-empty description="暂无 DoD 条目，请添加或恢复模板" :image-size="60" />`。

### 2.3 `apps/web/src/components/tasks/MonthAlloc.vue`（重写）

**改动内容**：
1. 模板中手写 `<input type="number">` → `<el-input-number :min="0" :step="0.5" :precision="1" />`。
2. 保留 props、emit、`months`、`values`、`total`、`invalid`、`setValue` 的逻辑不变。
3. `setValue` 的签名改为接收 `(month: string, value: number | undefined)`，因为 `el-input-number` 的 `update:modelValue` 传的是 number。
4. 错误提示用 `<el-alert type="error" :closable="false">` 或保留 `<p>` 加样式。

### 2.4 `apps/web/src/views/NewTaskView.spec.ts`（更新）

**改动内容**：
1. mount 时 `global.plugins` 加 `ElementPlus`。
2. 所有 `wrapper.findAll('select')` 改为通过 `el-select` 的交互方式操作（见测试清单）。
3. 所有 `wrapper.find('input')` 改为更精确的选择器。
4. `DateRangePicker` 的测试辅助函数改为操作 `el-date-picker`。
5. 保留全部 4 个 describe/it 的名称和断言意图。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/tasks.ts`）

```typescript
export interface CreateTaskInput {
  title: string;
  category: string;
  workTypeCode: string;
  priority: string;
  ownerId: number;
  startDate: string;
  dueDate: string;
  planDays: number;
  dod: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  isCrossMonth: boolean;
  monthAllocs?: Array<{ month: string; planDays: number }>;
}

export function createTask(input: CreateTaskInput): Promise<Task>

export async function listOwnerOptions(): Promise<TaskOwnerOption[]>

export interface TaskOwnerOption {
  id: number;
  displayName: string;
  orgUnitName: string | null;
  roles: string[];
}
```

### 3.2 API 函数签名（来源：`apps/web/src/api/work-types.ts`）

```typescript
export async function listWorkTypeOptions(): Promise<WorkType[]>

export interface WorkType {
  id: number;
  code: string;
  name: string;
  category: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
  dodTemplate: DodTemplateItem[];
  isSystem?: boolean;
  isActive?: boolean;
}

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}
```

### 3.3 DodEditor 的 props/emit（来源：`apps/web/src/components/tasks/DodEditor.vue`）

```typescript
export interface DodItem {
  id?: string;
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: DodItem[];
    template?: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  }>(),
  { template: () => [] },
);

const emit = defineEmits<{
  'update:modelValue': [value: DodItem[]];
}>();
```

### 3.4 MonthAlloc 的 props/emit（来源：`apps/web/src/components/tasks/MonthAlloc.vue`）

```typescript
export interface MonthAllocItem {
  month: string;
  planDays: number;
}

const props = defineProps<{
  modelValue: MonthAllocItem[];
  totalDays: number;
  startDate: string;
  dueDate: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: MonthAllocItem[]];
  invalid: [value: boolean];
}>();
```

### 3.5 现有状态→操作规则（来源：`apps/web/src/views/NewTaskView.vue`）

```typescript
const canSubmit = computed(
  () =>
    title.value.trim().length > 0 &&
    selectedType.value !== null &&
    ownerId.value !== '' &&
    startDate.value.length > 0 &&
    dueDate.value.length > 0 &&
    Number(planDays.value) > 0 &&
    !dodInvalid.value &&
    !allocInvalid.value &&
    !submitting.value,
);

const dodInvalid = computed(
  () =>
    dod.value.length === 0 ||
    dod.value.some(
      (item) =>
        !item.deliverable.trim() || !item.criteria.trim() || !item.evidenceReq.trim(),
    ),
);

const allocInvalid = computed(
  () =>
    isCrossMonth.value &&
    Math.abs(allocTotal.value - Number(planDays.value || 0)) > 1e-9,
);

const isCrossMonth = computed(() => months.value.length > 1);
```

### 3.6 确认弹窗工具（来源：`apps/web/src/utils/confirm.ts`）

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

### 3.7 参考页面（来源：`apps/web/src/views/support/SupportNewView.vue`）

SupportNewView 是已迁移到 Element Plus 的参考页面，展示了：
- `el-form label-position="top"` 的用法
- `submitAttempted` 控制必填错误显示时机的模式
- `requiredErrors` computed 的写法
- `el-date-picker` 的 `value-format="YYYY-MM-DD"` 用法
- `ElMessage.success/error` 的用法
- 按钮布局：取消在左，主按钮在右

---

## 4 页面与交互定义

### 4.1 页面整体结构

```
┌─────────────────────────────────────────────┐
│ 新建任务                     [返回]          │  ← header
│ 填写任务信息与 DoD 验收标准                   │
├─────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ │
│ │ el-form (label-position="top")          │ │
│ │                                         │ │
│ │ ┌───────────┐ ┌───────────┐ ┌────────┐ │ │
│ │ │ 任务标题   │ │ 工作类型   │ │ 优先级  │ │ │  ← 3 列 grid
│ │ └───────────┘ └───────────┘ └────────┘ │ │
│ │ ┌───────────┐ ┌───────────────────────┐ │ │
│ │ │ 负责人     │ │ 起止日期（daterange）  │ │ │
│ │ └───────────┘ └───────────────────────┘ │ │
│ │ ┌───────────┐                           │ │
│ │ │ 计划人天   │                           │ │
│ │ └───────────┘                           │ │
│ │                                         │ │
│ │ 固定分值 X · 默认人天 Y                   │ │  ← 类型提示
│ │                                         │ │
│ │ 任务描述（textarea）                      │ │
│ │                                         │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │ DoD 验收标准          [恢复模板][添加]│ │ │
│ │ │ ...                                 │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ │                                         │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │ 跨月分摊（仅跨月时显示）              │ │ │
│ │ │ ...                                 │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ │                                         │ │
│ │ [提交错误 alert]                         │ │
│ │                    [创建任务]            │ │  ← footer 右对齐
│ └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

### 4.2 页面级数据四态

页面加载时并行请求 `listWorkTypeOptions()` 和 `listOwnerOptions()`。

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `typesLoading \|\| ownersLoading` 为 true | `<el-skeleton :rows="6" animated />` |
| 403 无权限 | `forbidden` 为 true（types 请求返回 403） | `<el-empty description="没有获取工作类型的权限" />` |
| 加载错误 | `typesError \|\| ownersError` 非空 | `<el-alert type="error" :title="typesError \|\| ownersError" />` + `<el-button @click="loadOptions">重试</el-button>` |
| 空工作类型 | `workTypes.length === 0` | `<el-empty description="暂无可选工作类型" />` |
| 空负责人 | `ownerOptions.length === 0` | `<el-empty description="暂无可选负责人" />` |
| 有数据 | 以上都不满足 | 渲染表单 |

**判断顺序**：加载中 → 403 → 错误 → 空工作类型 → 空负责人 → 有数据。

### 4.3 表单字段清单

| 字段 | 组件 | 必填 | 校验规则 | 错误文案 |
|---|---|---|---|---|
| 任务标题 | `el-input` | 是 | `title.trim().length > 0` | 该字段为必填项 |
| 工作类型 | `el-select` | 是 | `selectedType !== null` | 该字段为必填项 |
| 优先级 | `el-select` | 是 | 始终有默认值 P2 | — |
| 负责人 | `el-select` | 是 | `ownerId !== ''` | 该字段为必填项 |
| 起止日期 | `el-date-picker type="daterange"` | 是 | `startDate && dueDate` 非空 | 该字段为必填项 |
| 计划人天 | `el-input-number` | 是 | `Number(planDays) > 0` | 该字段为必填项 |
| 任务描述 | `el-input type="textarea"` | 否 | — | — |
| DoD | `DodEditor` | 是 | `!dodInvalid` | 请先完善 DoD 验收标准 |
| 跨月分摊 | `MonthAlloc` | 条件必填 | `!allocInvalid`（仅跨月时） | 各月分摊人天合计必须等于总人天 |

### 4.4 必填错误显示时机

- 页面打开时不显示任何必填错误。
- 用户点击「创建任务」按钮后（`submitAttempted = true`），所有必填错误立即显示。
- 用户修改某个字段后，该字段的错误立即消失（因为 `fieldErrors` 是 computed，实时计算）。
- 提交成功后跳转，不显示错误。

### 4.5 按钮清单

| 按钮 | 位置 | 文案 | 类型 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|---|
| 返回 | header 右侧 | 返回 | `el-button`（默认） | 始终显示 | `router.back()` | — | — |
| 恢复模板 | DodEditor 头部 | 恢复模板 | `el-button`（默认，小） | 始终显示 | 用 `template` 覆盖 `dod` | — | — |
| 添加一行 | DodEditor 头部 | 添加一行 | `el-button`（默认，小） | 始终显示 | 追加空 DodItem | — | — |
| 删除 | DodEditor 每行 | 删除 | `el-button type="danger" text` | 始终显示 | 弹 `confirmDanger` 确认后删除该行 | — | 用户取消则不删 |
| 创建任务 | 表单底部右侧 | 创建任务 | `el-button type="primary" native-type="submit"` | 始终显示 | 校验通过后调 `createTask`，成功后跳转 | `ElMessage.success('创建成功')` | `ElMessage.error(message)` |

### 4.6 日期范围选择器

- 组件：`<el-date-picker type="daterange" v-model="dateRange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="截止日期" style="width: 100%" />`
- `dateRange` 类型：`ref<[string, string] | null>(null)`
- `startDate` 和 `dueDate` 改为 computed：

```typescript
const startDate = computed(() => dateRange.value?.[0] ?? '');
const dueDate = computed(() => dateRange.value?.[1] ?? '');
```

- 删除 `onStartDateChange` 和 `onEndDateChange`，改为 watch `dateRange`：

```typescript
watch(dateRange, () => {
  onDatesChange();
});
```

- `onDatesChange` 逻辑不变。

### 4.7 计划人天输入

- 组件：`<el-input-number v-model="planDays" :min="1" :step="1" :precision="0" style="width: 100%" />`
- `planDays` 类型保持 `ref(1)`，`el-input-number` 的 v-model 直接绑定 number。

### 4.8 工作类型选择

- 组件：`<el-select v-model="workTypeCode" style="width: 100%" @change="onTypeChange">`
- 选项：`workTypes.map(item => ({ value: item.code, label: `${item.name}（${item.code}）` }))`
- `onTypeChange` 签名改为 `(value: string)`，因为 `el-select` 的 change 事件传的是选中的值。

### 4.9 负责人选择

- 组件：`<el-select v-model="ownerId" style="width: 100%">`
- 选项：`ownerOptions.map(item => ({ value: item.id, label: ownerLabel(item) }))`
- `ownerId` 类型保持 `ref<number | ''>('')`。
- 删除 `onOwnerChange`，`el-select` 的 v-model 直接绑定。

### 4.10 优先级选择

- 组件：`<el-select v-model="priority" style="width: 100%">`
- 选项：P0、P1、P2、P3。

---

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个新建任务页 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 返回按钮 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 创建任务按钮 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 工作类型下拉 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 负责人下拉 | 显示 | 显示 | 显示 | 显示 | 显示 |
| DoD 编辑器 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 跨月分摊 | 条件显示（跨月时） | 同左 | 同左 | 同左 | 同左 |

**说明**：
- 本页面不做角色级权限控制，所有能访问该路由的角色看到相同界面。
- 后端 403 时（`listWorkTypeOptions` 返回 403），显示「没有获取工作类型的权限」空状态，不显示表单。
- 路由级权限由现有 router 配置控制，本任务不改。

---

## 6 业务规则与边界情况

### 6.1 日期范围

- 开始日期和截止日期都必须选择，否则必填错误。
- 开始日期可以等于截止日期（单日任务）。
- 开始日期晚于截止日期时：`months` 返回空数组，`isCrossMonth` 为 false，不显示跨月分摊；提交按钮仍然可用（现有逻辑不校验日期先后，保持现状）。
- 日期格式统一为 `YYYY-MM-DD`（`value-format="YYYY-MM-DD"`）。

### 6.2 跨月分摊

- 仅当 `isCrossMonth` 为 true（月份跨度 > 1）时显示 `MonthAlloc`。
- 跨月时，`allocs` 自动按月份生成条目，每项 `planDays` 初始为 0。
- 各月分摊合计必须等于计划人天，误差容忍 `1e-9`。
- 不跨月时，`allocs` 清空，提交时不带 `monthAllocs` 字段。
- 日期变化导致从跨月变为不跨月时，`allocs` 清空。
- 日期变化导致从单月变为跨月时，`allocs` 按新月度列表生成，保留已有月份的值。

### 6.3 DoD 验收标准

- 选择工作类型后，`dod` 自动填充为该类型的 `dodTemplate` 副本。
- 切换工作类型时，`dod` 被新类型的模板覆盖。
- `dodInvalid` 为 true 的条件：`dod` 为空数组，或任一条目的 `deliverable`、`criteria`、`evidenceReq` 任一 trim 后为空。
- 「恢复模板」按钮用当前选中类型的模板覆盖 `dod`。
- 「添加一行」追加空条目。
- 「删除」需要 `confirmDanger` 二次确认。

### 6.4 提交

- `canSubmit` 为 false 时按钮 disabled。
- 点击提交后 `submitAttempted = true`，触发必填错误显示。
- 提交中 `submitting = true`，按钮 loading。
- 提交成功后 `ElMessage.success('创建成功')`，跳转 `/tasks/${task.id}`。
- 提交失败后 `ElMessage.error(message)`，`submitError` 显示在表单底部。
- 重复点击：`submitting` 为 true 时 `submit()` 直接 return。

### 6.5 负责人默认值

- 加载负责人选项后，如果当前登录用户（`sessionStore.user?.id`）在选项中，默认选中当前用户。
- 否则默认选中第一个选项。
- 如果负责人列表为空，显示空状态。

---

## 7 必须新增或更新的测试用例清单

### 7.1 测试环境变更

- `mountView()` 中 `global.plugins` 加 `ElementPlus`：

```typescript
import ElementPlus from 'element-plus';

return mount(NewTaskView, {
  global: { plugins: [pinia, ElementPlus] },
  attachTo: document.body,
});
```

- 删除 `DateRangePicker` 的 import 和 `pickDate`/`ensurePanelOpen` 辅助函数，改为操作 `el-date-picker`。

### 7.2 新增辅助函数

```typescript
async function setElSelectValue(
  wrapper: VueWrapper,
  selectIndex: number,
  value: string | number,
): Promise<void> {
  // 找到第 selectIndex 个 el-select 的触发元素并点击打开下拉
  const selects = wrapper.findAllComponents({ name: 'ElSelect' });
  const select = selects[selectIndex];
  if (!select) throw new Error(`找不到第 ${selectIndex} 个 el-select`);
  await select.find('.el-select__wrapper').trigger('click');
  await flushPromises();
  // 在 document.body 中找对应值的 option
  const options = document.body.querySelectorAll('.el-select-dropdown__item');
  const target = Array.from(options).find(
    (option) => option.textContent?.includes(String(value)),
  );
  if (!target) throw new Error(`下拉中没有选项 ${value}`);
  (target as HTMLElement).click();
  await flushPromises();
}

async function setDateRange(
  wrapper: VueWrapper,
  start: string,
  end: string,
): Promise<void> {
  const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
  if (!datePicker.exists()) throw new Error('找不到日期选择器');
  // 直接设置 v-model 值
  await datePicker.vm.$emit('update:modelValue', [start, end]);
  await flushPromises();
}
```

### 7.3 保留的测试用例（名称不变，断言意图不变）

#### describe('new task validation')

**it('优先级下拉包含 P0-P3，无 DoD 时禁用提交并提示')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS
- 触发：mount → flushPromises → 用 `setElSelectValue(wrapper, 0, 'B_S')` 选工作类型 → 用 `wrapper.find('input').setValue('支持任务')` 填标题 → 用 `setDateRange(wrapper, '2026-12-15', '2026-12-20')` 设日期
- 断言：
  - 优先级下拉包含 P0-P3（通过打开优先级 el-select 检查选项）
  - 页面文本包含「请先完善 DoD 验收标准」
  - 「创建任务」按钮 disabled

**it('选择工作类型带出 DoD；跨月合计正确后可提交')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS
- 触发：mount → flushPromises → `setElSelectValue(wrapper, 0, 'A_S')` → 填标题 → `setDateRange(wrapper, '2026-12-15', '2027-01-10')` → 设计划人天为 5 → 填两个月的分摊为 3 和 2 → 提交表单
- 断言：
  - DoD 输入框中有「代码」（模板带出）
  - 跨月分摊有两个输入框
  - 分摊填完后提交按钮不禁用
  - `mockedCreate` 被调用 1 次
  - `pushMock` 被调用 `/tasks/9`

#### describe('new task assignee')

**it('渲染负责人选项并默认选中当前登录人')**
- 前置：session.user.id = 7，mock 返回 OWNER_OPTIONS
- 触发：mount → flushPromises → 打开负责人 el-select
- 断言：
  - 选项包含「爱丽丝」和「鲍勃」
  - 当前选中值为 7（爱丽丝）

**it('选择另一人后提交，createTask 收到该人 id')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS
- 触发：mount → flushPromises → `setElSelectValue(wrapper, 0, 'A_S')` → 填标题 → `setDateRange(wrapper, '2026-12-15', '2026-12-20')` → `setElSelectValue(wrapper, 2, 8)` 选鲍勃 → 提交表单
- 断言：
  - `mockedCreate` 被调用，参数包含 `ownerId: 8`

### 7.4 新增测试用例

#### describe('new task field errors')

**it('页面打开时不显示必填错误，点击提交后显示')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS
- 触发：mount → flushPromises → 断言页面无「该字段为必填项」→ 点击「创建任务」按钮
- 断言：
  - 点击前页面文本不包含「该字段为必填项」
  - 点击后页面文本包含「该字段为必填项」（至少一处）
  - `mockedCreate` 未被调用

**it('填写必填字段后错误消失')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS
- 触发：mount → flushPromises → 点击「创建任务」→ 填标题 → 断言标题错误消失
- 断言：
  - 点击提交后标题下方显示「该字段为必填项」
  - 填写标题后该错误消失

#### describe('new task dod editor')

**it('删除 DoD 条目需要二次确认')**
- 前置：mock 返回 WORK_TYPES 和 OWNER_OPTIONS，`vi.mock('@/utils/confirm')` 使 `confirmDanger` 返回 false
- 触发：mount → flushPromises → `setElSelectValue(wrapper, 0, 'A_S')` → 点击删除按钮
- 断言：
  - `confirmDanger` 被调用
  - DoD 条目未被删除（因为确认返回 false）

---

## 8 明确不准动的地方

| 路径 | 说明 |
|---|---|
| `apps/web/src/api/**` | 所有 API 文件，包括 `tasks.ts`、`work-types.ts`、`client.ts` |
| `apps/web/src/router/**` | 路由配置 |
| `apps/web/src/stores/**` | Pinia stores |
| `apps/web/src/layout/**` | 布局组件 |
| `apps/web/src/components/base/**` | 手写基础组件（其他页面还在用） |
| `apps/web/src/components/form/**` | 手写表单组件（其他页面还在用） |
| `apps/web/src/views/TaskDetailView.vue` | 任务详情页 |
| `apps/web/src/utils/confirm.ts` | 确认弹窗工具 |
| `apps/web/src/styles/tokens.css` | 设计令牌 |
| `apps/web/src/main.ts` | 入口文件 |

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **文件清单**：`git diff --name-only` 只包含 `apps/web/src/views/NewTaskView.vue`、`apps/web/src/views/NewTaskView.spec.ts`、`apps/web/src/components/tasks/DodEditor.vue`、`apps/web/src/components/tasks/MonthAlloc.vue` 这 4 个文件。

2. **无手写组件引用**：`grep -n "components/base\|components/form" apps/web/src/views/NewTaskView.vue apps/web/src/components/tasks/DodEditor.vue apps/web/src/components/tasks/MonthAlloc.vue` 无输出。

3. **Element Plus 组件使用**：`grep -n "el-form\|el-input\|el-select\|el-date-picker\|el-button\|el-empty\|el-skeleton\|el-alert\|el-input-number" apps/web/src/views/NewTaskView.vue` 有输出。

4. **API 调用不变**：`grep -n "createTask\|listOwnerOptions\|listWorkTypeOptions" apps/web/src/views/NewTaskView.vue` 有输出，且调用参数与迁移前一致（对照第 3 节原文）。

5. **提交跳转不变**：`grep -n "router.push" apps/web/src/views/NewTaskView.vue` 输出包含 `` router.push(`/tasks/${task.id}`) ``。

6. **必填错误延迟显示**：`grep -n "submitAttempted" apps/web/src/views/NewTaskView.vue` 有输出，且模板中错误提示的条件包含 `submitAttempted`。

7. **测试全部通过**：`cd apps/web && npx vitest run src/views/NewTaskView.spec.ts` 退出码为 0，无 skip/only/todo。

8. **测试用例保留**：`grep -n "it(" apps/web/src/views/NewTaskView.spec.ts` 输出包含原有 4 个用例名称：「优先级下拉包含 P0-P3，无 DoD 时禁用提交并提示」「选择工作类型带出 DoD；跨月合计正确后可提交」「渲染负责人选项并默认选中当前登录人」「选择另一人后提交，createTask 收到该人 id」。

9. **无硬编码色值**：`grep -n "#[0-9a-fA-F]\{3,8\}" apps/web/src/views/NewTaskView.vue apps/web/src/components/tasks/DodEditor.vue apps/web/src/components/tasks/MonthAlloc.vue` 无输出（CSS 变量除外）。

10. **无 window.prompt/confirm/alert**：`grep -n "window\.\(prompt\|confirm\|alert\)" apps/web/src/views/NewTaskView.vue apps/web/src/components/tasks/DodEditor.vue apps/web/src/components/tasks/MonthAlloc.vue` 无输出。

11. **删除操作二次确认**：`grep -n "confirmDanger" apps/web/src/components/tasks/DodEditor.vue` 有输出。

12. **ElMessage 提示**：`grep -n "ElMessage" apps/web/src/views/NewTaskView.vue` 有输出，包含 success 和 error 两种调用。

13. **日期范围用 el-date-picker**：`grep -n "el-date-picker.*daterange\|type=\"daterange\"" apps/web/src/views/NewTaskView.vue` 有输出。

14. **跨月分摊用 el-input-number**：`grep -n "el-input-number" apps/web/src/components/tasks/MonthAlloc.vue` 有输出。

15. **测试挂载加 ElementPlus**：`grep -n "ElementPlus" apps/web/src/views/NewTaskView.spec.ts` 有输出，且 `global.plugins` 中包含 `ElementPlus`。