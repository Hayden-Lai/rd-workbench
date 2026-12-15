# EP-18 第 0 轮 product 提示词（2026-12-16 00:14:52 北京时间）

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

# EP-18 设置：规则参数与工作日历迁移到 Element Plus
页面：views/settings/ParamsView.vue、CalendarView.vue 及 ParamsView.spec.ts、CalendarView.spec.ts。
要做：迁移到 Element Plus：参数用 el-form/el-table/el-input-number 等；日历用 el-calendar 或 el-table 展示月份日期，编辑用 el-dialog；每个页面唯一主按钮；危险操作红色并确认。保留现有权限与接口。
不准动：api 目录、router、stores、layout、其他设置页。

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
### apps/web/src/views/settings/ParamsView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormTextarea from '../../components/form/FormTextarea.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  getParams,
  updateParams,
  type ParamItem,
  type ParamsResponse,
} from '../../api/params';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const data = ref<ParamsResponse | null>(null);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const edits = reactive<Record<string, string>>({});
const originals = reactive<Record<string, number>>({});
const reason = ref('');
const confirmed = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载参数失败，请稍后重试';
}

function isObjectParam(item: ParamItem): boolean {
  return item.editable === false;
}

function toNumber(value: string): number {
  return Number(value);
}

function paramError(item: ParamItem): string {
  if (isObjectParam(item)) return '';
  const value = toNumber(edits[item.key] ?? '');
  if (!Number.isFinite(value)) return '请输入数字';
  if (item.min !== undefined && value < item.min) {
    return `不能小于 ${item.min}`;
  }
  if (item.max !== undefined && value > item.max) {
    return `不能大于 ${item.max}`;
  }
  if (item.step !== undefined && item.step > 0) {
    const steps = (value - (item.min ?? 0)) / item.step;
    if (Math.abs(steps - Math.round(steps)) > 1e-9) {
      return `需按 ${item.step} 步进`;
    }
  }
  return '';
}

const allParams = computed<ParamItem[]>(
  () => data.value?.groups.flatMap((group) => group.params) ?? [],
);

const changedKeys = computed(() =>
  allParams.value
    .filter((item) => !isObjectParam(item))
    .filter((item) => {
      const original = originals[item.key];
      return (
        original !== undefined &&
        Number.isFinite(toNumber(edits[item.key] ?? '')) &&
        toNumber(edits[item.key] ?? '') !== original
      );
    })
    .map((item) => item.key),
);

const hasInvalid = computed(() =>
  allParams.value.some((item) => paramError(item) !== ''),
);

const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getParams();
    data.value = response;
    for (const item of response.groups.flatMap((group) => group.params)) {
      if (!isObjectParam(item)) {
        edits[item.key] = String(item.value);
        originals[item.key] = Number(item.value);
      }
    }
    if (response.groups.length === 0) {
      data.value = { ...response, groups: [] };
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function save(): Promise<void> {
  if (!canSave.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateParams({
      changes: changedKeys.value.map((key) => ({
        key,
        value: toNumber(edits[key] ?? ''),
      })),
      reason: reason.value.trim(),
      confirm: true,
    });
    toastMessage.value = '保存成功，将于下月生效';
    toastVisible.value = true;
    reason.value = '';
    confirmed.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="params-view">
    <header class="params-head">
      <div>
        <h1>规则参数</h1>
        <p v-if="data" class="params-subtitle">
          当前生效月份 {{ data.effectiveMonth }} ·
          修改将于 {{ data.nextEffectiveMonth }} 生效
        </p>
      </div>
    </header>

    <BaseError v-if="!canManage" description="无权限配置规则参数（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="参数加载中..." />
    <BaseError v-else-if="error && !data" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!data || data.groups.length === 0" description="暂无参数配置" />

    <template v-else>
      <section
        v-for="group in data.groups"
        :key="group.key"
        class="param-group"
      >
        <h2>{{ group.label }}</h2>
        <div class="param-list">
          <div v-for="item in group.params" :key="item.key" class="param-item">
            <div class="param-meta">
              <span class="param-label">{{ item.label }}</span>
              <span v-if="item.description" class="param-desc">
                {{ item.description }}
              </span>
              <span v-if="item.isWindow" class="param-range">
                范围：{{ item.min ?? '—' }}-{{ item.max ?? '—' }}
                {{ item.unit ?? '' }}
              </span>
            </div>
            <div class="param-control">
              <input
                v-if="!isObjectParam(item)"
                v-model="edits[item.key]"
                type="number"
                :min="item.min"
                :max="item.max"
                :step="item.step"
                :aria-label="item.label"
              />
              <span v-else class="param-static">{{ item.value }}</span>
              <span v-if="item.unit" class="param-unit">{{ item.unit }}</span>
            </div>
            <p v-if="paramError(item)" class="param-error">
              {{ paramError(item) }}
            </p>
          </div>
        </div>
      </section>

      <p v-if="error" class="params-error" role="alert">{{ error }}</p>

      <section v-if="changedKeys.length > 0" class="params-confirm">
        <FormTextarea v-model="reason" label="修改原因" :rows="3" />
        <p v-if="reason.trim().length > 0 && reason.trim().length < 10" class="param-error">
          修改原因至少 10 个字
        </p>
        <label class="confirm-check">
          <input v-model="confirmed" type="checkbox" />
          <span>我确认修改规则参数，将于下月生效</span>
        </label>
        <div class="params-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="!canSave"
            :loading="saving"
            @click="save"
          >
            保存修改
          </BaseButton>
        </div>
      </section>
    </template>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.params-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.params-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.params-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.param-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.param-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 160px;
  gap: 8px;
  align-items: center;
  padding: 8px 11px;
  border-bottom: 1px solid var(--border);
}

.param-item:last-child {
  border-bottom: 0;
}

.param-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.param-label {
  font-size: 11.5px;
  color: var(--fg);
}

.param-desc,
.param-range {
  font-size: 10px;
  color: var(--muted);
}

.param-control {
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-control input {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.param-static {
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.param-unit {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
}

.param-error,
.params-error {
  grid-column: 1 / -1;
  font-size: 10px;
  color: var(--state-danger);
}

.params-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  font-size: 11px;
}

.params-confirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.confirm-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.params-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

~~~

### apps/web/src/views/settings/ParamsView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('../../api/params', () => ({
  getParams: vi.fn(),
  updateParams: vi.fn(),
}));

import ParamsView from './ParamsView.vue';
import { getParams, updateParams } from '../../api/params';
import type { ParamsResponse } from '../../api/params';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getParams);
const mockedUpdate = vi.mocked(updateParams);

function buildParams(): ParamsResponse {
  return {
    effectiveMonth: '2026-12',
    nextEffectiveMonth: '2027-01',
    groups: [
      {
        key: 'target',
        label: '目标',
        params: [
          {
            key: 'a_target',
            label: 'A 类目标分',
            value: '{"engineer":45}',
            editable: false,
          },
        ],
      },
      {
        key: 'window',
        label: '窗口',
        params: [
          {
            key: 'evidence_deadline_days',
            label: '证据截止',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
          },
          {
            key: 'acceptance_window_days',
            label: '验收窗口',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
          },
          {
            key: 'settlement_publish_day',
            label: '结算日',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
          },
          {
            key: 'appeal_window_days',
            label: '申诉窗口',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
          },
        ],
      },
      {
        key: 'sample',
        label: '抽检',
        params: [
          {
            key: 'sample_rate',
            label: '抽检比例',
            value: 0.2,
            min: 0,
            max: 1,
            step: 0.05,
          },
        ],
      },
      {
        key: 'cross_month',
        label: '跨月',
        params: [
          {
            key: 'cross_month_cap',
            label: '跨月预分上限',
            value: 0.8,
            min: 0,
            max: 1,
            step: 0.05,
          },
        ],
      },
      {
        key: 'buffer',
        label: '缓冲',
        params: [
          {
            key: 'buffer_rate',
            label: '缓冲比例',
            value: 0.1,
            min: 0,
            max: 1,
            step: 0.05,
          },
        ],
      },
      {
        key: 'cycle_change',
        label: '周期变更',
        params: [
          {
            key: 'cycle_change_max_count',
            label: '周期变更最多次数',
            value: 3,
            min: 1,
            max: 10,
            step: 1,
          },
        ],
      },
    ],
  };
}

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(ParamsView, { global: { plugins: [pinia] } });
}

function saveButton(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes('保存修改'));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(buildParams());
  mockedUpdate.mockResolvedValue({ versionNo: 2, effectiveMonth: '2027-01' });
});

describe('params page', () => {
  it('渲染六个分组与下月生效提示，修改需原因和二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['目标', '窗口', '抽检', '跨月', '缓冲', '周期变更']) {
      expect(wrapper.text()).toContain(label);
    }
    expect(wrapper.text()).toContain('修改将于 2027-01 生效');
    expect(saveButton(wrapper)).toBeUndefined();

    await wrapper.find('input[aria-label="抽检比例"]').setValue('0.3');
    await flushPromises();
    expect(wrapper.text()).toContain('修改原因');
    expect(wrapper.text()).toContain('我确认修改规则参数，将于下月生效');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    const reason = wrapper.find('textarea');
    await reason.setValue('调整抽检比例以覆盖更多样本');
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();

    await saveButton(wrapper)?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith({
      changes: [{ key: 'sample_rate', value: 0.3 }],
      reason: '调整抽检比例以覆盖更多样本',
      confirm: true,
    });
  });

  it('窗口参数可编辑，超范围报错且保存禁用', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['证据截止', '验收窗口', '结算日', '申诉窗口']) {
      const input = wrapper.find(`input[aria-label="${label}"]`);
      expect(input.exists()).toBe(true);
      expect(input.attributes('disabled')).toBeUndefined();
      expect(wrapper.text()).toContain('范围：1-10 工作日');
    }

    await wrapper.find('input[aria-label="证据截止"]').setValue('99');
    await wrapper.find('input[aria-label="抽检比例"]').setValue('0.3');
    await wrapper.find('textarea').setValue('调整证据截止窗口为合法范围');
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await flushPromises();
    expect(wrapper.text()).toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    await wrapper.find('input[aria-label="证据截止"]').setValue('7');
    await flushPromises();
    expect(wrapper.text()).not.toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();
  });

  it('无 config.admin 权限显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置规则参数');
  });
});

describe('window params form', () => {
  it('窗口参数显示范围提示且全部可编辑', async () => {
    const wrapper = mountView();
    await flushPromises();
    const windowLabels = ['证据截止', '验收窗口', '结算日', '申诉窗口'];
    for (const label of windowLabels) {
      const input = wrapper.find(`input[aria-label="${label}"]`);
      expect(input.exists()).toBe(true);
      expect(input.attributes('type')).toBe('number');
    }
    expect(wrapper.findAll('.param-range')).toHaveLength(windowLabels.length);
  });
});

~~~

### apps/web/src/views/settings/CalendarView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormTextarea from '../../components/form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
  type CalendarCsvImportResult,
  type CalendarDay,
  type CalendarKind,
} from '../../api/calendar';

const KIND_LABEL: Record<CalendarKind, string> = {
  work: '工作日',
  rest: '休息日',
  adjust_work: '调休',
};

const KIND_COLOR: Record<CalendarKind, 'success' | 'default' | 'warning'> = {
  work: 'success',
  rest: 'default',
  adjust_work: 'warning',
};

const now = new Date();
const month = ref(now.toISOString().slice(0, 7));
const days = ref<CalendarDay[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
const importResult = ref<CalendarCsvImportResult | null>(null);
const importError = ref('');
const editVisible = ref(false);
const editingDay = ref<string | null>(null);
const editKind = ref<CalendarKind>('work');
const editNote = ref('');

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

const cells = computed(() => monthCells());

const hasData = computed(() => days.value.length > 0);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作日历失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getCalendarMonth(month.value);
    days.value = response.days;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openEdit(day: string): void {
  if (!day) return;
  editingDay.value = day;
  const stored = days.value.find((item) => item.day === day);
  editKind.value = stored?.kind ?? 'work';
  editNote.value = stored?.note ?? '';
  editVisible.value = true;
}

async function saveDay(): Promise<void> {
  if (!editingDay.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCalendarDay(
      editingDay.value,
      editKind.value,
      editNote.value.trim() || undefined,
    );
    editVisible.value = false;
    toastMessage.value = '保存成功';
    toastVisible.value = true;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function handleFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  saving.value = true;
  importError.value = '';
  try {
    importResult.value = await importCalendarCsv(file);
    toastMessage.value = `导入 ${importResult.value.imported} 条`;
    toastVisible.value = true;
    await load();
  } catch (cause) {
    importError.value = messageOf(cause);
  } finally {
    saving.value = false;
    input.value = '';
  }
}

onMounted(load);
</script>

<template>
  <section class="calendar-view">
    <header class="calendar-head">
      <div>
        <h1>工作日历</h1>
        <p class="calendar-subtitle">维护每日工作日、休息日与调休</p>
      </div>
      <label class="calendar-month">
        <span>月份</span>
        <select v-model="month" @change="load">
          <option v-for="option in monthOptions" :key="option" :value="option">
            {{ option }}
          </option>
        </select>
      </label>
    </header>

    <div class="calendar-import">
      <label class="import-button">
        <span>{{ saving ? '处理中...' : '导入 CSV' }}</span>
        <input
          type="file"
          accept=".csv"
          :disabled="saving"
          @change="handleFile"
        />
      </label>
      <div v-if="importResult" class="import-result">
        <p>导入 {{ importResult.imported }} 条</p>
        <ul v-if="importResult.errors.length > 0" class="import-errors">
          <li v-for="item in importResult.errors" :key="item.line">
            第 {{ item.line }} 行：{{ item.message }}
          </li>
        </ul>
      </div>
      <p v-if="importError" class="calendar-error" role="alert">
        {{ importError }}
      </p>
    </div>

    <BaseLoading v-if="loading" size="lg" text="工作日历加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!hasData" description="暂无日历数据" />

    <template v-else>
      <div class="calendar-weekdays">
        <span v-for="weekday in ['一', '二', '三', '四', '五', '六', '日']" :key="weekday">
          周{{ weekday }}
        </span>
      </div>
      <div class="calendar-grid">
        <button
          v-for="(cell, index) in cells"
          :key="cell.day || `blank-${index}`"
          type="button"
          class="calendar-cell"
          :class="{
            'calendar-cell--blank': !cell.day,
            'calendar-cell--rest': cell.kind === 'rest',
            'calendar-cell--adjust': cell.kind === 'adjust_work',
          }"
          :data-day="cell.day || undefined"
          :disabled="!cell.day"
          @click="openEdit(cell.day)"
        >
          <template v-if="cell.day">
            <span class="calendar-day-number">
              {{ Number(cell.day.slice(8, 10)) }}
            </span>
            <BaseTag :color="KIND_COLOR[cell.kind]" size="sm">
              {{ KIND_LABEL[cell.kind] }}
            </BaseTag>
            <span v-if="cell.note" class="calendar-note">{{ cell.note }}</span>
          </template>
        </button>
      </div>
    </template>

    <BaseModal
      :visible="editVisible"
      title="编辑日期"
      :footer="false"
      @update:visible="!$event && (editVisible = false)"
    >
      <div class="day-form">
        <p class="day-form-date">{{ editingDay }}</p>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="work" />
          <span>工作日</span>
        </label>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="rest" />
          <span>休息日</span>
        </label>
        <label class="kind-option">
          <input v-model="editKind" type="radio" value="adjust_work" />
          <span>调休</span>
        </label>
        <FormTextarea v-model="editNote" label="备注" :rows="2" />
        <div class="day-form-actions">
          <BaseButton
            type="button"
            variant="secondary"
            size="sm"
            @click="editVisible = false"
          >
            取消
          </BaseButton>
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="saving"
            :loading="saving"
            @click="saveDay"
          >
            保存
          </BaseButton>
        </div>
      </div>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.calendar-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.calendar-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.calendar-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.calendar-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.calendar-month {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.calendar-month select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.calendar-import {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
}

.import-button {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 11px;
  cursor: pointer;
}

.import-button input {
  display: none;
}

.import-result {
  font-size: 11px;
  color: var(--fg-2);
}

.import-errors {
  margin: 3px 0 0;
  padding-left: 16px;
  color: var(--state-danger);
  font-size: 10.5px;
}

.calendar-error {
  font-size: 11px;
  color: var(--state-danger);
}

.calendar-weekdays,
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.calendar-weekdays {
  font-size: 10.5px;
  color: var(--muted);
  text-align: center;
}

.calendar-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 70px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  text-align: left;
}

.calendar-cell:hover:not(:disabled) {
  border-color: var(--accent-border);
}

.calendar-cell--blank {
  border-color: transparent;
  background: transparent;
}

.calendar-cell--rest {
  background: var(--surface-2);
}

.calendar-cell--adjust {
  border-color: var(--warn-border);
}

.calendar-day-number {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--fg);
}

.calendar-note {
  overflow: hidden;
  max-width: 100%;
  font-size: 9.5px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.day-form-date {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}

.kind-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.day-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

~~~

### apps/web/src/views/settings/CalendarView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

vi.mock('../../api/calendar', () => ({
  getCalendarMonth: vi.fn(),
  updateCalendarDay: vi.fn(),
  importCalendarCsv: vi.fn(),
}));

import CalendarView from './CalendarView.vue';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
} from '../../api/calendar';
import type { CalendarDay } from '../../api/calendar';

const mockedGet = vi.mocked(getCalendarMonth);
const mockedUpdate = vi.mocked(updateCalendarDay);
const mockedImport = vi.mocked(importCalendarCsv);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function decemberDays(): CalendarDay[] {
  return Array.from({ length: 31 }, (_, index) => {
    const dayNumber = index + 1;
    const day = `2026-12-${String(dayNumber).padStart(2, '0')}`;
    if (dayNumber === 6) return { day, kind: 'rest', note: null };
    if (dayNumber === 7) return { day, kind: 'adjust_work', note: '调休上班' };
    return { day, kind: 'work', note: null };
  });
}

function mountView() {
  return mount(CalendarView, {
    global: { stubs: { Teleport: TeleportStub } },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
  mockedUpdate.mockResolvedValue({
    day: '2026-12-01',
    kind: 'rest',
    note: null,
  });
  mockedImport.mockResolvedValue({
    imported: 2,
    errors: [{ line: 3, message: '日期格式错误' }],
  });
});

describe('calendar page', () => {
  it('renders month view with days', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.findAll('[data-day]')).toHaveLength(31);
    const first = wrapper.find('[data-day="2026-12-01"]');
    expect(first.text()).toContain('工作日');
    expect(wrapper.find('[data-day="2026-12-06"]').text()).toContain('休息日');
    expect(wrapper.find('[data-day="2026-12-07"]').text()).toContain('调休');
  });

  it('click day opens edit dialog and saves', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('[data-day="2026-12-01"]').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('2026-12-01');

    await wrapper.find('input[type="radio"][value="rest"]').setValue(true);
    const save = wrapper
      .findAll('button')
      .find((button) => button.text() === '保存');
    await save?.trigger('click');
    await flushPromises();

    expect(mockedUpdate).toHaveBeenCalledWith(
      '2026-12-01',
      'rest',
      undefined,
    );
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });

  it('csv import shows errors', async () => {
    const wrapper = mountView();
    await flushPromises();

    const input = wrapper.find('input[type="file"]');
    const file = new File(['day,kind\n'], 'calendar.csv', { type: 'text/csv' });
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();

    expect(mockedImport).toHaveBeenCalled();
    expect(wrapper.text()).toContain('导入 2 条');
    expect(wrapper.text()).toContain('第 3 行：日期格式错误');
  });

  it('shows loading and error states with retry', async () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    const loading = mountView();
    expect(loading.text()).toContain('工作日历加载中');

    mockedGet.mockRejectedValue(new Error('boom'));
    const failed = mountView();
    await flushPromises();
    expect(failed.text()).toContain('加载工作日历失败');

    mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
    const retry = failed
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    await retry?.trigger('click');
    await flushPromises();
    expect(mockedGet).toHaveBeenCalledTimes(3);
  });
});

~~~

### apps/web/src/api/params.ts
~~~
import { get, put } from './client';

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

interface ParamSeed {
  key: string;
  label: string;
  group: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  isWindow?: boolean;
}

const GROUP_LABELS: Record<string, string> = {
  target: '目标',
  window: '窗口',
  sample: '抽检',
  cross_month: '跨月',
  buffer: '缓冲',
  cycle_change: '周期变更',
};

const GROUP_ORDER = [
  'target',
  'window',
  'sample',
  'cross_month',
  'buffer',
  'cycle_change',
];

const CATALOG: ParamSeed[] = [
  { key: 'a_target', label: 'A 类目标分', group: 'target', description: '按角色配置' },
  { key: 'b_target', label: 'B 类目标分', group: 'target', description: '普通/低支持' },
  { key: 'c_target', label: 'C 类目标分', group: 'target', description: '普通/低支持' },
  { key: 'd_target', label: 'D 类目标分', group: 'target' },
  {
    key: 'evidence_deadline_days',
    label: '证据截止',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '锁定日后第 N 个工作日',
  },
  {
    key: 'acceptance_window_days',
    label: '验收窗口',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '证据截止后 N 个工作日',
  },
  {
    key: 'settlement_publish_day',
    label: '结算日',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '次月第 N 个工作日发布',
  },
  {
    key: 'appeal_window_days',
    label: '申诉窗口',
    group: 'window',
    unit: '工作日',
    min: 1,
    max: 10,
    step: 1,
    isWindow: true,
    description: '发布后 N 个工作日内可申诉',
  },
  {
    key: 'sample_rate',
    label: '抽检比例',
    group: 'sample',
    min: 0,
    max: 1,
    step: 0.05,
    description: '0-1 之间，如 0.2 表示 20%',
  },
  {
    key: 'cross_month_cap',
    label: '跨月预分上限',
    group: 'cross_month',
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    key: 'buffer_rate',
    label: '缓冲比例',
    group: 'buffer',
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    key: 'cycle_change_max_count',
    label: '周期变更最多次数',
    group: 'cycle_change',
    min: 1,
    max: 10,
    step: 1,
  },
  {
    key: 'cycle_change_min_reason_chars',
    label: '原因最少字数',
    group: 'cycle_change',
    min: 1,
    max: 200,
    step: 1,
  },
  {
    key: 'cycle_change_max_extend_days',
    label: '最多顺延工作日',
    group: 'cycle_change',
    unit: '工作日',
    min: 1,
    max: 30,
    step: 1,
  },
];

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function nextMonth(month: string): string {
  const [year, monthPart] = month.split('-').map(Number);
  const next = new Date(Date.UTC(year ?? 2026, (monthPart ?? 1), 1));
  return next.toISOString().slice(0, 7);
}

function displayValue(value: unknown): number | string {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export async function getParams(month?: string): Promise<ParamsResponse> {
  const effectiveMonth = month ?? currentMonth();
  const raw = await get<Record<string, unknown>>('/params', {
    query: { month: effectiveMonth },
  });
  const groups: ParamGroup[] = GROUP_ORDER.map((groupKey) => ({
    key: groupKey,
    label: GROUP_LABELS[groupKey] ?? groupKey,
    params: CATALOG.filter((seed) => seed.group === groupKey).map((seed) => {
      const rawValue = raw[seed.key];
      const isObject = typeof rawValue === 'object' && rawValue !== null;
      return {
        key: seed.key,
        label: seed.label,
        value: isObject ? JSON.stringify(rawValue) : displayValue(rawValue),
        ...(seed.unit ? { unit: seed.unit } : {}),
        ...(seed.min !== undefined ? { min: seed.min } : {}),
        ...(seed.max !== undefined ? { max: seed.max } : {}),
        ...(seed.step !== undefined ? { step: seed.step } : {}),
        ...(seed.description ? { description: seed.description } : {}),
        ...(seed.isWindow ? { isWindow: true } : {}),
        ...(isObject ? { editable: false } : {}),
      };
    }),
  }));
  return {
    effectiveMonth,
    nextEffectiveMonth: nextMonth(effectiveMonth),
    groups,
  };
}

export function updateParams(
  payload: UpdateParamsRequest,
): Promise<{ versionNo: number; effectiveMonth: string }> {
  return put('/params', {
    body: {
      reason: payload.reason,
      confirm: payload.confirm,
      params: Object.fromEntries(
        payload.changes.map((change) => [change.key, change.value]),
      ),
    },
  });
}

~~~

### apps/web/src/api/calendar.ts
~~~
import { get, postForm, put } from './client';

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

interface CalendarMonthApiResponse {
  items: CalendarDay[];
  page: number;
  pageSize: number;
  total: number;
}

export async function getCalendarMonth(month: string): Promise<CalendarMonth> {
  const response = await get<CalendarMonthApiResponse>(
    `/calendar/months/${encodeURIComponent(month)}`,
  );
  return { month, days: response.items ?? [] };
}

export function updateCalendarDay(
  day: string,
  kind: CalendarKind,
  note?: string,
): Promise<CalendarDay> {
  return put<CalendarDay>(`/calendar/days/${encodeURIComponent(day)}`, {
    body: { kind, ...(note ? { note } : {}) },
  });
}

export async function importCalendarCsv(
  file: File,
): Promise<CalendarCsvImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await postForm<{ imported: number }>(
    '/calendar/import',
    formData,
  );
  return { imported: response.imported, errors: [] };
}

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