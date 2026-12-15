# EP-11 第 0 轮 product 提示词（2026-12-16 00:14:54 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个前端小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（要调用的 api 函数签名与类型、现有 props/emit、现有状态→操作规则，从下方参考资料中**原样复制**，标明出处文件）；4 页面与交互定义（每块数据的加载/错误/空/有数据四态与判断条件，按钮清单：位置、文案、何时显示、点击后行为、成功/失败提示）；5 权限矩阵（销售/工程师/组长/经理/BOSS 五列，每个按钮/区块写 显示/隐藏/只读）；6 业务规则与边界情况；7 必须新增或更新的测试用例清单（describe/it 名称 + 前置 + 触发方式 + 断言）；8 明确不准动的地方；9 DoD（每条可直接对照代码或命令判定）。
不要发明参考资料里没有的函数或文件；需要新函数就写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# EP-11 新建任务页迁移到 Element Plus
页面：views/NewTaskView.vue 与 NewTaskView.spec.ts，以及它用到的 components/tasks/DodEditor.vue、MonthAlloc.vue（如它们使用手写组件）。
要做：表单迁移到 el-form + el-form-item + el-input/el-select/el-input-number/el-date-picker；日期范围用 el-date-picker(type=daterange)；DoD 验收标准编辑器、跨月分配 MonthAlloc 也换成 Element Plus 控件；「创建任务」是唯一主按钮，「返回」为普通按钮。保留现有校验规则、提交接口、跳转。必填错误不要在页面一打开就显示，提交或失焦后再显示。
不准动：api 目录、router、stores、任务详情页。

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。
9. 【模板外框】外框已换成 pure-admin-thin 模板（docs/plan.md §19）。apps/web/src/layout/**、router/**、store/**、stores/** 一律不准动；顶部面包屑和标签页由模板提供，页面只写自己的标题行与内容。
10. 【测试环境】测试里**不要** stub Teleport（stubs: { Teleport: true } 或 teleport），否则 Element Plus 的 el-select/el-dropdown/el-dialog 在 jsdom 里递归更新或下拉不渲染（见 docs/specs/TEST-ENV-01.md）。el-dropdown 设了 persistent=false 时菜单点击后延迟渲染，测试打开菜单后要用等待（见 docs/specs/TEST-ENV-03.md）。
11. 【类型】el-table 插槽里的 row 类型是 DefaultRow，传给需要具体类型的函数时，在脚本里用接收 unknown 并做类型收窄的函数转换；不要在模板标签名上写泛型（如 <el-table<X>>，非法语法）。
12. Clock 规则只适用后端，前端可以直接 new Date()。
13. 迁移后页面上的状态、类别等一律显示中文，不显示英文枚举码。


## 参考资料（原文）
### apps/web/src/views/NewTaskView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import FormInput from '../components/form/FormInput.vue';
import FormSelect from '../components/form/FormSelect.vue';
import FormTextarea from '../components/form/FormTextarea.vue';
import DodEditor, { type DodItem } from '../components/tasks/DodEditor.vue';
import MonthAlloc, { type MonthAllocItem } from '../components/tasks/MonthAlloc.vue';
import { ApiError } from '../api/client';
import { createTask, listOwnerOptions, type TaskOwnerOption } from '../api/tasks';
import { listWorkTypeOptions, type WorkType } from '../api/work-types';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const sessionStore = useSessionStore();

const title = ref('');
const workTypeCode = ref('');
const priority = ref('P2');
const ownerId = ref<number | ''>('');
const startDate = ref('');
const dueDate = ref('');
const planDays = ref(1);
const description = ref('');
const dod = ref<DodItem[]>([]);
const allocs = ref<MonthAllocItem[]>([]);

const workTypes = ref<WorkType[]>([]);
const ownerOptions = ref<TaskOwnerOption[]>([]);
const typesLoading = ref(true);
const typesError = ref('');
const ownersLoading = ref(true);
const ownersError = ref('');
const forbidden = ref(false);
const submitting = ref(false);
const submitError = ref('');

const priorityOptions = [
  { value: 'P0', label: 'P0' },
  { value: 'P1', label: 'P1' },
  { value: 'P2', label: 'P2' },
  { value: 'P3', label: 'P3' },
];

const selectedType = computed(
  () => workTypes.value.find((item) => item.code === workTypeCode.value) ?? null,
);

const months = computed<string[]>(() => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.value) || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.value)) {
    return [];
  }
  if (startDate.value > dueDate.value) {
    return [];
  }
  const result: string[] = [];
  let year = Number(startDate.value.slice(0, 4));
  let month = Number(startDate.value.slice(5, 7));
  const endYear = Number(dueDate.value.slice(0, 4));
  const endMonth = Number(dueDate.value.slice(5, 7));
  while (year < endYear || (year === endYear && month <= endMonth)) {
    result.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return result;
});

const isCrossMonth = computed(() => months.value.length > 1);
const allocTotal = computed(() =>
  allocs.value.reduce((sum, item) => sum + Number(item.planDays || 0), 0),
);
const allocInvalid = computed(
  () =>
    isCrossMonth.value &&
    Math.abs(allocTotal.value - Number(planDays.value || 0)) > 1e-9,
);

const dodInvalid = computed(
  () =>
    dod.value.length === 0 ||
    dod.value.some(
      (item) =>
        !item.deliverable.trim() || !item.criteria.trim() || !item.evidenceReq.trim(),
    ),
);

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

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '请求失败，请稍后重试';
}

function ownerLabel(owner: TaskOwnerOption): string {
  return owner.orgUnitName ? `${owner.displayName}（${owner.orgUnitName}）` : owner.displayName;
}

function setDefaultOwner(): void {
  const currentUserId = sessionStore.user?.id;
  if (currentUserId && ownerOptions.value.some((item) => item.id === currentUserId)) {
    ownerId.value = currentUserId;
    return;
  }
  ownerId.value = ownerOptions.value[0]?.id ?? '';
}

async function loadTypes(): Promise<void> {
  typesLoading.value = true;
  typesError.value = '';
  forbidden.value = false;
  try {
    workTypes.value = await listWorkTypeOptions();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      typesError.value = messageOf(cause);
    }
  } finally {
    typesLoading.value = false;
  }
}

async function loadOwners(): Promise<void> {
  ownersLoading.value = true;
  ownersError.value = '';
  try {
    ownerOptions.value = await listOwnerOptions();
    setDefaultOwner();
  } catch (cause) {
    ownersError.value = messageOf(cause);
  } finally {
    ownersLoading.value = false;
  }
}

async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners()]);
}

function onTypeChange(value: string | number): void {
  workTypeCode.value = String(value);
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
}

function onOwnerChange(value: string | number): void {
  ownerId.value = typeof value === 'number' ? value : '';
}

function onDatesChange(): void {
  if (!isCrossMonth.value) {
    allocs.value = [];
    return;
  }
  allocs.value = months.value.map((month) => ({
    month,
    planDays: allocs.value.find((item) => item.month === month)?.planDays ?? 0,
  }));
}

function onStartDateChange(value: string): void {
  startDate.value = value;
  onDatesChange();
}

function onEndDateChange(value: string): void {
  dueDate.value = value;
  onDatesChange();
}

async function submit(): Promise<void> {
  if (!canSubmit.value || !selectedType.value) return;
  const ownerIdValue = ownerId.value;
  if (ownerIdValue === '') {
    submitError.value = '请选择负责人';
    return;
  }
  submitting.value = true;
  submitError.value = '';
  try {
    const task = await createTask({
      title: title.value.trim(),
      category: selectedType.value.category,
      workTypeCode: selectedType.value.code,
      priority: priority.value,
      ownerId: ownerIdValue,
      startDate: startDate.value,
      dueDate: dueDate.value,
      planDays: Number(planDays.value),
      dod: dod.value,
      isCrossMonth: isCrossMonth.value,
      ...(isCrossMonth.value ? { monthAllocs: allocs.value } : {}),
    });
    await router.push(`/tasks/${task.id}`);
  } catch (cause) {
    submitError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

onMounted(loadOptions);
</script>

<template>
  <section class="new-task">
    <header class="new-task-head">
      <div>
        <h1>新建任务</h1>
        <p class="new-task-subtitle">填写任务信息与 DoD 验收标准</p>
      </div>
      <BaseButton type="button" variant="ghost" size="sm" @click="router.back()">
        返回
      </BaseButton>
    </header>

    <BaseLoading v-if="typesLoading || ownersLoading" text="选项加载中..." />
    <BaseEmpty v-else-if="forbidden" description="没有获取工作类型的权限" />
    <BaseError
      v-else-if="typesError || ownersError"
      retryable
      :description="typesError || ownersError"
      @retry="loadOptions"
    />
    <BaseEmpty v-else-if="workTypes.length === 0" description="暂无可选工作类型" />
    <BaseEmpty v-else-if="ownerOptions.length === 0" description="暂无可选负责人" />

    <form v-else class="new-task-form" @submit.prevent="submit">
      <div class="new-task-grid">
        <FormInput v-model="title" label="任务标题" required placeholder="请输入任务标题" />
        <FormSelect
          :model-value="workTypeCode"
          label="工作类型"
          required
          :options="workTypes.map((item) => ({ value: item.code, label: `${item.name}（${item.code}）` }))"
          @update:model-value="onTypeChange"
        />
        <FormSelect v-model="priority" label="优先级" required :options="priorityOptions" />
        <FormSelect
          :model-value="ownerId"
          label="负责人"
          required
          :options="ownerOptions.map((item) => ({ value: item.id, label: ownerLabel(item) }))"
          @update:model-value="onOwnerChange"
        />
        <DateRangePicker
          :start="startDate"
          :end="dueDate"
          required
          @update:start="onStartDateChange"
          @update:end="onEndDateChange"
        />
        <FormInput
          :model-value="String(planDays)"
          type="number"
          label="计划人天"
          required
          @update:model-value="planDays = Number($event)"
        />
      </div>

      <p v-if="selectedType" class="new-task-type-hint">
        固定分值 {{ selectedType.fixedPoints }} · 默认人天 {{ selectedType.defaultDays }}
      </p>

      <FormTextarea v-model="description" label="任务描述" :rows="3" />

      <DodEditor v-model="dod" :template="selectedType?.dodTemplate ?? []" />
      <p v-if="dodInvalid" class="new-task-hint">请先完善 DoD 验收标准</p>

      <MonthAlloc
        v-if="isCrossMonth"
        v-model="allocs"
        :total-days="Number(planDays)"
        :start-date="startDate"
        :due-date="dueDate"
      />

      <p v-if="submitError" class="new-task-error" role="alert">{{ submitError }}</p>

      <div class="new-task-footer">
        <BaseButton type="submit" variant="primary" :loading="submitting" :disabled="!canSubmit">
          创建任务
        </BaseButton>
      </div>
    </form>
  </section>
</template>

<style scoped>
.new-task {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.new-task-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.new-task-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.new-task-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.new-task-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.new-task-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.new-task-type-hint {
  font-size: 10.5px;
  color: var(--muted);
}

.new-task-hint {
  font-size: 10.5px;
  color: var(--state-warn);
}

.new-task-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.new-task-footer {
  display: flex;
  justify-content: flex-end;
}
</style>

~~~

### apps/web/src/views/NewTaskView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
}));
vi.mock('../api/work-types', () => ({
  listWorkTypeOptions: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  createTask: vi.fn(),
  listOwnerOptions: vi.fn(),
}));

import NewTaskView from './NewTaskView.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask, listOwnerOptions } from '../api/tasks';
import { useSessionStore } from '../stores/session';

const mockedTypes = vi.mocked(listWorkTypeOptions);
const mockedCreate = vi.mocked(createTask);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);

const WORK_TYPES = [
  {
    id: 1,
    code: 'A_S',
    name: '开发',
    category: 'A',
    fixedPoints: 7,
    defaultDays: 5,
    acceptMode: 'full',
    dodTemplate: [{ deliverable: '代码', criteria: '评审通过', evidenceReq: 'PR' }],
  },
  {
    id: 2,
    code: 'B_S',
    name: '支持',
    category: 'B',
    fixedPoints: 7,
    defaultDays: 2,
    acceptMode: 'sample',
    dodTemplate: [],
  },
];

const OWNER_OPTIONS = [
  {
    id: 7,
    displayName: '爱丽丝',
    orgUnitName: null,
    roles: ['engineer'],
  },
  {
    id: 8,
    displayName: '鲍勃',
    orgUnitName: null,
    roles: ['engineer'],
  },
];

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.user = {
    id: 7,
    username: 'alice',
    displayName: '爱丽丝',
    mustChangePassword: false,
  };
  session.permissions = ['task.create', 'mywork.view'];
  return mount(NewTaskView, { global: { plugins: [pinia] } });
}

function extractMonth(text: string): string {
  return text.match(/\d{4}-\d{2}/)?.[0] ?? '';
}

async function ensurePanelOpen(picker: VueWrapper): Promise<void> {
  if (picker.find('.date-range-panel').exists()) {
    return;
  }
  await picker.find('.date-range-trigger').trigger('click');
  await flushPromises();
}

async function pickDate(picker: VueWrapper, dateStr: string): Promise<void> {
  await ensurePanelOpen(picker);

  const targetMonth = dateStr.slice(0, 7);
  const monthElement = picker.find('.date-range-month');
  if (!monthElement.exists()) {
    throw new Error('找不到日期范围面板的月份显示');
  }

  let currentMonth = extractMonth(monthElement.text());
  let guard = 0;
  while (currentMonth !== targetMonth && guard < 24) {
    if (currentMonth < targetMonth) {
      await picker.find('.date-range-next').trigger('click');
    } else {
      await picker.find('.date-range-prev').trigger('click');
    }
    await flushPromises();
    currentMonth = extractMonth(picker.find('.date-range-month').text());
    guard += 1;
  }

  const dayButton = picker.find(`button[aria-label="${dateStr}"]`);
  if (!dayButton.exists()) {
    throw new Error(`日历面板中没有日期 ${dateStr}`);
  }
  await dayButton.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedTypes.mockResolvedValue(WORK_TYPES);
  mockedOwnerOptions.mockResolvedValue(OWNER_OPTIONS);
  mockedCreate.mockResolvedValue({
    id: 9,
    taskNo: 'T-9',
    title: '任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 5,
    ownerName: '爱丽丝',
    periodMonth: '2026-12',
  });
});

describe('new task validation', () => {
  it('优先级下拉包含 P0-P3，无 DoD 时禁用提交并提示', async () => {
    const wrapper = mountView();
    await flushPromises();

    const selects = wrapper.findAll('select');
    const priorityOptions = selects[1]?.findAll('option').map((option) => option.text());
    expect(priorityOptions).toEqual(['P0', 'P1', 'P2', 'P3']);

    await selects[0]?.setValue('B_S');
    await wrapper.find('input').setValue('支持任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2026-12-20');

    expect(wrapper.text()).toContain('请先完善 DoD 验收标准');
    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeDefined();
  });

  it('选择工作类型带出 DoD；跨月合计正确后可提交', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.findAll('select')[0]?.setValue('A_S');
    expect(wrapper.findAll('input').some((input) => input.element.value === '代码')).toBe(true);

    await wrapper.find('input').setValue('跨月任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2027-01-10');

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0]?.setValue('5');

    const allocInputs = wrapper.findAll('input[type="number"]').slice(1);
    expect(allocInputs).toHaveLength(2);
    await allocInputs[0]?.setValue('3');
    await allocInputs[1]?.setValue('2');
    await flushPromises();

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/9');
  });
});

describe('new task assignee', () => {
  it('渲染负责人选项并默认选中当前登录人', async () => {
    const wrapper = mountView();
    await flushPromises();

    const ownerSelect = wrapper.findAll('select')[2];
    if (!ownerSelect) {
      throw new Error('负责人下拉框未渲染');
    }

    const options = ownerSelect.findAll('option').map((option) => option.text());
    expect(options).toEqual(['爱丽丝', '鲍勃']);
    expect(ownerSelect.element.value).toBe('7');
  });

  it('选择另一人后提交，createTask 收到该人 id', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.findAll('select')[0]?.setValue('A_S');
    await wrapper.find('input').setValue('指派任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2026-12-20');

    const ownerSelect = wrapper.findAll('select')[2];
    if (!ownerSelect) {
      throw new Error('负责人下拉框未渲染');
    }
    await ownerSelect.setValue('8');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith(expect.objectContaining({ ownerId: 8 }));
  });
});

~~~

### apps/web/src/components/tasks/DodEditor.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import FormInput from '../form/FormInput.vue';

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

const items = computed(() => props.modelValue);

function updateItem(
  index: number,
  key: 'deliverable' | 'criteria' | 'evidenceReq',
  value: string,
): void {
  const next = items.value.map((item, itemIndex) =>
    itemIndex === index ? { ...item, [key]: value } : item,
  );
  emit('update:modelValue', next);
}

function addItem(): void {
  emit('update:modelValue', [
    ...items.value,
    { deliverable: '', criteria: '', evidenceReq: '' },
  ]);
}

function removeItem(index: number): void {
  emit(
    'update:modelValue',
    items.value.filter((_, itemIndex) => itemIndex !== index),
  );
}

function restoreTemplate(): void {
  emit(
    'update:modelValue',
    props.template.map((item) => ({
      deliverable: item.deliverable,
      criteria: item.criteria,
      evidenceReq: item.evidenceReq,
    })),
  );
}
</script>

<template>
  <section class="dod-editor">
    <header class="dod-head">
      <span class="dod-title">DoD 验收标准</span>
      <div class="dod-actions">
        <BaseButton type="button" variant="ghost" size="sm" @click="restoreTemplate">
          恢复模板
        </BaseButton>
        <BaseButton type="button" variant="secondary" size="sm" @click="addItem">
          添加一行
        </BaseButton>
      </div>
    </header>

    <p v-if="items.length === 0" class="dod-empty">
      暂无 DoD 条目，请添加或恢复模板
    </p>

    <div v-else class="dod-list">
      <div v-for="(item, index) in items" :key="item.id ?? index" class="dod-item">
        <FormInput
          :model-value="item.deliverable"
          label="交付物"
          placeholder="交付物"
          @update:model-value="updateItem(index, 'deliverable', $event)"
        />
        <FormInput
          :model-value="item.criteria"
          label="验收标准"
          placeholder="验收标准"
          @update:model-value="updateItem(index, 'criteria', $event)"
        />
        <FormInput
          :model-value="item.evidenceReq"
          label="证据要求"
          placeholder="证据要求"
          @update:model-value="updateItem(index, 'evidenceReq', $event)"
        />
        <BaseButton type="button" variant="danger" size="sm" @click="removeItem(index)">
          删除
        </BaseButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dod-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.dod-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dod-title {
  font-size: 12px;
  font-weight: 600;
}

.dod-actions {
  display: flex;
  gap: 6px;
}

.dod-empty {
  padding: 12px;
  border: 1px dashed var(--border);
  border-radius: var(--r-md);
  color: var(--muted);
  font-size: 11px;
  text-align: center;
}

.dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dod-item {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  gap: 8px;
  align-items: end;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}
</style>

~~~

### apps/web/src/components/tasks/MonthAlloc.vue
~~~
<script setup lang="ts">
import { computed, watch } from 'vue';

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

const months = computed<string[]>(() => {
  const start = props.startDate;
  const end = props.dueDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) {
    return [];
  }
  const result: string[] = [];
  let year = Number(start.slice(0, 4));
  let month = Number(start.slice(5, 7));
  const endYear = Number(end.slice(0, 4));
  const endMonth = Number(end.slice(5, 7));
  while (year < endYear || (year === endYear && month <= endMonth)) {
    result.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return result;
});

const values = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  for (const month of months.value) {
    map[month] = props.modelValue.find((item) => item.month === month)?.planDays ?? 0;
  }
  return map;
});

const total = computed(() =>
  months.value.reduce((sum, month) => sum + (values.value[month] ?? 0), 0),
);
const invalid = computed(
  () => months.value.length > 0 && Math.abs(total.value - props.totalDays) > 1e-9,
);

function setValue(month: string, raw: string): void {
  const parsed = Number(raw);
  const planDays = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 2) / 2 : 0;
  emit(
    'update:modelValue',
    months.value.map((item) => ({
      month: item,
      planDays: item === month ? planDays : (values.value[item] ?? 0),
    })),
  );
}

watch(invalid, (value) => emit('invalid', value), { immediate: true });
</script>

<template>
  <section class="month-alloc">
    <header class="month-alloc-head">
      <span class="month-alloc-title">跨月分摊</span>
      <span class="month-alloc-summary">
        合计：{{ total }} 人天 / 总人天：{{ totalDays }} 人天
      </span>
    </header>

    <div v-if="months.length === 0" class="month-alloc-hint">
      请先填写开始与截止日期
    </div>
    <div v-else class="month-alloc-list">
      <label v-for="month in months" :key="month" class="month-alloc-item">
        <span>{{ month }}</span>
        <input
          type="number"
          min="0"
          step="0.5"
          :value="values[month]"
          @change="setValue(month, ($event.target as HTMLInputElement).value)"
        />
        <span>人天</span>
      </label>
    </div>

    <p v-if="invalid" class="month-alloc-error" role="alert">
      各月分摊人天合计必须等于总人天
    </p>
  </section>
</template>

<style scoped>
.month-alloc {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.month-alloc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.month-alloc-title {
  font-size: 12px;
  font-weight: 600;
}

.month-alloc-summary {
  font-size: 10.5px;
  color: var(--muted);
}

.month-alloc-hint {
  font-size: 11px;
  color: var(--muted);
}

.month-alloc-list {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.month-alloc-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--muted);
}

.month-alloc-item input {
  width: 70px;
  height: 28px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg);
}

.month-alloc-error {
  font-size: 10.5px;
  color: var(--state-danger);
}
</style>

~~~

### apps/web/src/api/tasks.ts
~~~
import { get, post } from './client';

export interface Task {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  progress: number;
  category: string;
  planDays: number;
  ownerName: string;
  periodMonth: string;
}

interface TaskApiRow {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  due_date: string;
  progress: number;
  category: string;
  plan_days: number;
  owner_name: string;
  period_month: string;
}

interface TaskListResponse {
  items: TaskApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  status?: string;
  month?: string;
}

export interface TaskOwnerOption {
  id: number;
  displayName: string;
  orgUnitName: string | null;
  roles: string[];
}

interface TaskOwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

interface TaskOwnerOptionsResponse {
  items: TaskOwnerOptionRow[];
}

export interface TaskDetail extends Task {
  ownerId: number;
  startDate: string;
  fixedPoints: number;
  isCrossMonth: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  monthAllocs?: Array<{
    month: string;
    planDays: number;
    prepaidPoints: number;
  }>;
  blockedReason?: string;
  blockedFollowUpDate?: string;
}

interface TaskDetailApiRow extends TaskApiRow {
  owner_id: number;
  start_date: string;
  fixed_points: number;
  is_cross_month: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  month_allocs?: Array<{
    month: string;
    plan_days: number;
    prepaid_points: number;
  }>;
  blocked_reason?: string;
  blocked_follow_up_date?: string;
}

function toTask(row: TaskApiRow): Task {
  return {
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    progress: row.progress,
    category: row.category,
    planDays: row.plan_days,
    ownerName: row.owner_name,
    periodMonth: row.period_month,
  };
}

function toTaskDetail(row: TaskDetailApiRow): TaskDetail {
  return {
    ...toTask(row),
    ownerId: row.owner_id,
    startDate: row.start_date,
    fixedPoints: row.fixed_points,
    isCrossMonth: row.is_cross_month,
    ...(row.dod ? { dod: row.dod } : {}),
    ...(row.month_allocs
      ? {
          monthAllocs: row.month_allocs.map((alloc) => ({
            month: alloc.month,
            planDays: alloc.plan_days,
            prepaidPoints: alloc.prepaid_points,
          })),
        }
      : {}),
    ...(row.blocked_reason ? { blockedReason: row.blocked_reason } : {}),
    ...(row.blocked_follow_up_date
      ? { blockedFollowUpDate: row.blocked_follow_up_date }
      : {}),
  };
}

function toOwnerOption(row: TaskOwnerOptionRow): TaskOwnerOption {
  return {
    id: row.id,
    displayName: row.display_name,
    orgUnitName: row.org_unit_name,
    roles: row.roles,
  };
}

export async function listMyTasks(
  params: TaskListParams = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const response = await get<TaskListResponse>('/tasks', {
    query: {
      owner: 'me',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      sort: params.sort ?? '-due_date',
      status: params.status,
      month: params.month,
    },
  });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function listTasks(
  params: TaskListParams & { owner?: 'me' | 'all' } = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const query: Record<string, string | number | boolean | undefined | null> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    sort: params.sort ?? '-due_date',
    status: params.status,
    month: params.month,
  };
  // owner 缺省或为 'all' 时，不带 owner 查询参数，由后端返回当前用户有权限看到的全部任务；
  // 仅当显式传 owner: 'me' 时，限制为我的任务。
  if (params.owner === 'me') {
    query.owner = 'me';
  }
  const response = await get<TaskListResponse>('/tasks', { query });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getTask(id: string): Promise<Task> {
  const row = await get<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTask(row);
}

export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}

export function updateProgress(id: string, progress: number): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/progress`, {
    body: { progress },
  }).then(toTask);
}

export function transitionTask(
  id: string,
  to: string,
  reason?: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: reason ? { to, reason } : { to },
  }).then(toTask);
}

export function blockTask(
  id: string,
  reason: string,
  followUpDate: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/block`, {
    body: { reason, follow_up_date: followUpDate },
  }).then(toTask);
}

export function unblockTask(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'active' },
  }).then(toTask);
}

export function submitForAcceptance(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'pending' },
  }).then(toTask);
}

export async function listOwnerOptions(): Promise<TaskOwnerOption[]> {
  const response = await get<TaskOwnerOptionsResponse>('/tasks/owner-options');
  return response.items.map(toOwnerOption);
}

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

export function createTask(input: CreateTaskInput): Promise<Task> {
  return post<TaskApiRow>('/tasks', {
    body: {
      title: input.title,
      category: input.category,
      work_type_code: input.workTypeCode,
      priority: input.priority,
      owner_id: input.ownerId,
      start_date: input.startDate,
      due_date: input.dueDate,
      plan_days: input.planDays,
      dod: input.dod.map((item) => ({
        name: item.deliverable,
        criteria: item.criteria,
        evidence: item.evidenceReq,
      })),
      is_cross_month: input.isCrossMonth,
      ...(input.monthAllocs
        ? {
            month_allocs: input.monthAllocs.map((item) => ({
              month: item.month,
              plan_days: item.planDays,
            })),
          }
        : {}),
    },
  }).then(toTask);
}

~~~

### apps/web/src/api/work-types.ts
~~~
import { del, get, patch, post } from './client';

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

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

interface WorkTypeApiRow {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
  is_system?: boolean;
  is_active?: boolean;
  dod_template?: Array<{
    deliverable?: string;
    criteria?: string;
    evidence_req?: string;
    evidenceReq?: string;
  }>;
}

interface WorkTypeListResponse {
  items: WorkTypeApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

interface WorkTypeOptionsResponse {
  items: WorkTypeApiRow[];
}

function toWorkType(row: WorkTypeApiRow): WorkType {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    fixedPoints: row.fixed_points,
    defaultDays: row.default_days,
    acceptMode: row.accept_mode,
    dodTemplate: (row.dod_template ?? []).map((item) => ({
      deliverable: item.deliverable ?? '',
      criteria: item.criteria ?? '',
      evidenceReq: item.evidence_req ?? item.evidenceReq ?? '',
    })),
    isSystem: row.is_system ?? false,
    isActive: row.is_active ?? true,
  };
}

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}

export async function listWorkTypeOptions(): Promise<WorkType[]> {
  const response = await get<WorkTypeOptionsResponse>('/work-types/options');
  return response.items.map(toWorkType);
}

export interface CreateWorkTypeInput {
  code: string;
  category: string;
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
}

export function createWorkType(data: CreateWorkTypeInput): Promise<WorkType> {
  return post<WorkTypeApiRow>('/work-types', {
    body: {
      code: data.code,
      category: data.category,
      name: data.name,
      fixed_points: data.fixedPoints,
      default_days: data.defaultDays,
      accept_mode: data.acceptMode,
    },
  }).then(toWorkType);
}

export interface UpdateWorkTypeInput {
  name?: string;
  fixedPoints?: number;
  defaultDays?: number;
  acceptMode?: string;
  isActive?: boolean;
}

export async function updateWorkType(
  id: number,
  data: UpdateWorkTypeInput,
): Promise<WorkType> {
  if (data.isActive !== undefined) {
    const updated = await patch<WorkTypeApiRow>(`/work-types/${id}/active`, {
      body: { isActive: data.isActive },
    });
    return toWorkType(updated);
  }
  const updated = await patch<WorkTypeApiRow>(`/work-types/${id}`, {
    body: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.fixedPoints !== undefined
        ? { fixed_points: data.fixedPoints }
        : {}),
      ...(data.defaultDays !== undefined
        ? { default_days: data.defaultDays }
        : {}),
      ...(data.acceptMode !== undefined
        ? { accept_mode: data.acceptMode }
        : {}),
    },
  });
  return toWorkType(updated);
}

export function deleteWorkType(id: number): Promise<void> {
  return del(`/work-types/${id}`);
}

~~~

### apps/web/src/views/support/SupportNewView.vue
~~~
<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  createSupportTicket,
  type SupportTicketPriority,
} from '../../api/support';

const router = useRouter();
const { hasPermission } = usePermission();
const canCreate = computed(() => hasPermission('support.create'));

const form = reactive({
  customer: '',
  model: '',
  fw_version: '',
  issue: '',
  repro: '',
  expected_at: '',
  contact: '',
  priority: 'P2' as SupportTicketPriority,
  tier: 'S2' as 'S1' | 'S2' | 'S2L' | 'project',
});

const submitting = ref(false);
const submitError = ref('');
const submitAttempted = ref(false);

const now = new Date();
const today = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-');
const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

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

function disabledDate(date: Date): boolean {
  return date < todayStart;
}

function validate(): boolean {
  return !hasErrors.value;
}

async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
  submitAttempted.value = true;
  if (!validate()) return;
  submitting.value = true;
  submitError.value = '';
  try {
    const ticket = await createSupportTicket({
      customer: form.customer.trim(),
      model: form.model.trim(),
      fw_version: form.fw_version.trim(),
      issue: form.issue.trim(),
      repro: form.repro.trim(),
      expected_at: form.expected_at,
      contact: form.contact.trim(),
      priority: form.priority,
      tier: form.tier,
    });
    ElMessage.success('提交成功');
    await router.push(`/support/${ticket.id}`);
  } catch (cause) {
    const message =
      cause instanceof ApiError ? cause.message : '提交失败，请稍后重试';
    submitError.value = message;
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="support-new">
    <header class="support-head">
      <h1>新建支持单</h1>
      <p class="support-subtitle">提交客户问题，进入支持流程</p>
    </header>

    <el-alert
      v-if="!canCreate"
      type="error"
      :closable="false"
      title="无权限提交支持单（403）"
    />

    <el-form
      v-else
      class="support-form"
      label-position="top"
      @submit.prevent="submit"
    >
      <div class="form-grid">
        <el-form-item label="客户" required>
          <el-input v-model="form.customer" />
          <p v-if="submitAttempted && requiredErrors.customer" class="field-error">
            {{ requiredErrors.customer }}
          </p>
        </el-form-item>

        <el-form-item label="型号" required>
          <el-input v-model="form.model" />
          <p v-if="submitAttempted && requiredErrors.model" class="field-error">
            {{ requiredErrors.model }}
          </p>
        </el-form-item>

        <el-form-item label="固件版本" required>
          <el-input v-model="form.fw_version" />
          <p v-if="submitAttempted && requiredErrors.fw_version" class="field-error">
            {{ requiredErrors.fw_version }}
          </p>
        </el-form-item>

        <el-form-item label="期望时间" required>
          <el-date-picker
            v-model="form.expected_at"
            type="date"
            value-format="YYYY-MM-DD"
            :disabled-date="disabledDate"
            style="width: 100%"
          />
          <p v-if="submitAttempted && requiredErrors.expected_at" class="field-error">
            {{ requiredErrors.expected_at }}
          </p>
          <p v-else-if="expectedAtError" class="field-error">
            {{ expectedAtError }}
          </p>
        </el-form-item>

        <el-form-item label="联系人" required>
          <el-input v-model="form.contact" />
          <p v-if="submitAttempted && requiredErrors.contact" class="field-error">
            {{ requiredErrors.contact }}
          </p>
        </el-form-item>

        <el-form-item label="优先级" required>
          <el-select v-model="form.priority" style="width: 100%">
            <el-option label="P0" value="P0" />
            <el-option label="P1" value="P1" />
            <el-option label="P2" value="P2" />
            <el-option label="P3" value="P3" />
          </el-select>
        </el-form-item>

        <el-form-item label="档位" required>
          <el-select v-model="form.tier" style="width: 100%">
            <el-option label="S1" value="S1" />
            <el-option label="S2" value="S2" />
            <el-option label="S2L" value="S2L" />
            <el-option label="项目支持" value="project" />
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="问题描述" required>
        <el-input v-model="form.issue" type="textarea" :rows="4" />
        <p v-if="submitAttempted && requiredErrors.issue" class="field-error">
          {{ requiredErrors.issue }}
        </p>
      </el-form-item>

      <el-form-item label="复现步骤">
        <el-input v-model="form.repro" type="textarea" :rows="3" />
      </el-form-item>

      <el-alert
        v-if="submitError"
        type="error"
        :closable="false"
        :title="submitError"
      />

      <div class="support-actions">
        <el-button @click="router.push('/support')">取消</el-button>
        <el-button
          type="primary"
          native-type="button"
          :loading="submitting"
          :disabled="hasErrors"
          @click="submit"
        >
          提交
        </el-button>
      </div>
    </el-form>
  </section>
</template>

<style scoped>
.support-new {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.support-head h1 {
  font-size: var(--text-xl);
  font-weight: 600;
}

.support-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--muted);
}

.support-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.field-error {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--state-danger);
}

.support-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>

~~~

### docs/design/ep-migration.md
~~~
# T-9 前端迁移到 Element Plus（12/15 16:21 起）

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。

## 批次
- 批次 0：EP-00 接入（main.ts、主题映射、confirm 工具）
- 批次 1：EP-01 首页（含销售首页补内容）、EP-02 我的计划与任务、EP-03 任务详情
- 批次 2：我的计划/团队计划、支持中心三页、验收中心
- 批次 3：结算与积分（默认最近有数据月份）、内容需求、证据
- 批次 4：设置页 8 个、通知、个人资料、新建任务
- 后端单独任务：任务描述字段、负责人与工作类型可编辑（backend 角色，不碰 projects 模块）

~~~

### apps/web/src/styles/tokens.css
~~~
/* tokens.css —— 设计令牌（UI-01：现代 SaaS 中性灰 + 单一主色） */

:root {
  color-scheme: light;

  /* 基础表面与文字 */
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-warm: #f1f5f9;
  --fg: #18181b;
  --fg-2: #3f3f46;
  --muted: #71717a;
  --meta: #2563eb;

  /* 边框与主色 */
  --border: #e4e4e7;
  --border-soft: #f4f4f5;
  --accent: #4f46e5;
  --accent-on: #ffffff;
  --danger-on: #ffffff;
  --accent-hover: #4338ca;
  --accent-active: #3730a3;

  /* 状态色 */
  --success: #16a34a;
  --warn: #d97706;
  --danger: #dc2626;

  /* 字体 */
  --font-display: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;

  /* 字号与行高 */
  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 28px;
  --text-4xl: 36px;
  --leading-body: 1.6;
  --leading-tight: 1.25;
  --tracking-display: -0.01em;

  /* 间距 */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --section-y-desktop: 24px;
  --section-y-tablet: 24px;
  --section-y-phone: 20px;

  /* 圆角 */
  --radius-sm: 8px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;

  /* 阴影与焦点 */
  --elev-flat: 0 0 0 0 transparent;
  --elev-ring: 0 0 0 1px var(--border);
  --elev-raised: 0 12px 32px rgba(15, 23, 42, 0.14);
  --focus-ring: 0 0 0 3px rgba(37, 99, 235, 0.25);

  /* 动效 */
  --motion-fast: 140ms;
  --motion-base: 200ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* 容器 */
  --container-max: 1440px;
  --container-gutter-desktop: 24px;
  --container-gutter-tablet: 24px;
  --container-gutter-phone: 20px;

  /* 图表分类色 */
  --chart-a: #2563eb;
  --chart-b: #0891b2;
  --chart-c: #f59e0b;
  --chart-d: #ef4444;

  /* 登录页主视觉与扫码纸面 */
  --login-bg: #eef2f7;
  --login-bg-2: #f8fafc;
  --login-ink: #18181b;
  --login-muted: #64748b;
  --qr-paper: #ffffff;
  --qr-ink: #18181b;

  /* 旧的色彩切换器已合并为明暗两套，保留变量避免残留样式丢失 */
  --sw-light: #4f46e5;
  --sw-light-bg: #eef2ff;
  --sw-dark: #0f172a;
  --sw-dark-bg: #0b1120;
}

:root {
  --surface-2: #f4f4f5;
  --surface-3: #e4e4e7;
  --faint: #a1a1aa;
  --border-strong: #d4d4d8;

  --accent-soft: #eef2ff;
  --accent-border: #c7d2fe;
  --accent-border-strong: #a5b4fc;
  --accent-on-dark: #ffffff;

  --sidebar: var(--surface);
  --sidebar-raised: var(--accent-soft);
  --sidebar-fg: var(--fg);
  --sidebar-muted: var(--muted);

  --state-success: #15803d;
  --state-warn: #b45309;
  --state-danger: #b91c1c;

  --success-soft: #f0fdf4;
  --success-border: #bbf7d0;
  --warn-soft: #fffbeb;
  --warn-border: #fde68a;
  --danger-soft: #fef2f2;
  --danger-border: #fecaca;

  --cat-a: var(--chart-a);
  --cat-b: var(--chart-b);
  --cat-c: var(--chart-c);
  --cat-d: var(--chart-d);

  --font-sans: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-serif: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  --r-sm: var(--radius-sm);
  --r-md: var(--radius-md);
  --r-lg: var(--radius-lg);
  --r-xl: 16px;

  --focus: var(--focus-ring);
  --focus-dark: var(--focus-ring);
  --ease: var(--ease-standard);
  --motion: var(--motion-base);
  --shadow-ink: var(--fg);

  /* 卡片无阴影，仅保留弹层阴影 */
  --shadow-card: 0 0 0 0 transparent;
  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.14);
  --scrim: rgba(15, 23, 42, 0.45);
}

~~~

### apps/web/src/utils/confirm.ts
~~~
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(
  message: string,
  options: ConfirmOptions | undefined,
  danger: boolean,
): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };

  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}

~~~