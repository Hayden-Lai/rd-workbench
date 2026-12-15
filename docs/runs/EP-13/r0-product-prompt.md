# EP-13 第 0 轮 product 提示词（2026-12-16 00:14:44 北京时间）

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

# EP-13 工作建议页与消息中心迁移到 Element Plus
页面：views/SuggestionsView.vue 与 components/suggestions/*（SuggestionList、SuggestionCard、suggestions.spec.ts）；views/NotificationsView.vue 与 components/notify/NotificationItem.vue 及 NotificationItem.spec.ts、NotificationsView.spec.ts。
要做：工作建议卡片用 el-card，操作按钮按按钮规则（「去处理」主按钮，其余普通按钮）；消息中心列表用 Element Plus 列表/卡片，未读用小圆点，「全部已读」为普通按钮，分页用 el-pagination。四态用 el-skeleton/el-empty/el-alert+重试。保留现有接口、跳转与权限。
不准动：api 目录、router、stores、layout。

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
### apps/web/src/views/SuggestionsView.vue
~~~
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import SuggestionList from '../components/suggestions/SuggestionList.vue';
import { ApiError } from '../api/client';
import { listSuggestions, type Suggestion } from '../api/suggestions';

const suggestions = ref<Suggestion[]>([]);
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作建议失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    suggestions.value = await listSuggestions();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="suggestions-view">
    <header class="suggestions-head">
      <h1>工作建议</h1>
      <p class="suggestions-subtitle">规则与 AI 生成的下一步行动建议</p>
    </header>

    <BaseLoading v-if="loading" size="lg" text="工作建议加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <SuggestionList v-else :suggestions="suggestions" @acted="load" />
  </section>
</template>

<style scoped>
.suggestions-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.suggestions-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.suggestions-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}
</style>

~~~

### apps/web/src/components/suggestions/SuggestionList.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import SuggestionCard from './SuggestionCard.vue';
import type { Suggestion } from '../../api/suggestions';

const props = defineProps<{
  suggestions: Suggestion[];
}>();

const emit = defineEmits<{
  acted: [];
}>();

const RANK: Record<string, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

const sorted = computed(() =>
  [...props.suggestions].sort(
    (left, right) => (RANK[left.priority] ?? 9) - (RANK[right.priority] ?? 9),
  ),
);
</script>

<template>
  <div class="suggestion-list">
    <BaseEmpty v-if="suggestions.length === 0" description="暂无工作建议" />
    <SuggestionCard
      v-for="suggestion in sorted"
      :key="suggestion.id"
      :suggestion="suggestion"
      @acted="emit('acted')"
    />
  </div>
</template>

<style scoped>
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>

~~~

### apps/web/src/components/suggestions/SuggestionCard.vue
~~~
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../base/BaseButton.vue';
import BaseTag from '../base/BaseTag.vue';
import { actOnSuggestion, type Suggestion, type SuggestionAction } from '../../api/suggestions';

const props = defineProps<{
  suggestion: Suggestion;
}>();

const emit = defineEmits<{
  acted: [];
}>();

const router = useRouter();
const acting = ref(false);

const sourceLabel = computed(() =>
  props.suggestion.source === 'ai' ? 'AI' : '规则',
);
const priorityColor = computed(() => {
  switch (props.suggestion.priority) {
    case 'P0':
      return 'danger';
    case 'P1':
      return 'warning';
    case 'P2':
      return 'primary';
    default:
      return 'default';
  }
});
const confidenceText = computed(
  () => `${Math.round(props.suggestion.confidence * 100)}%`,
);
const canIgnore = computed(
  () =>
    props.suggestion.priority === 'P2' || props.suggestion.priority === 'P3',
);

async function act(action: SuggestionAction): Promise<void> {
  if (acting.value) return;
  acting.value = true;
  try {
    await actOnSuggestion(props.suggestion.id, action);
    if (action === 'goto' && props.suggestion.link) {
      await router.push(props.suggestion.link);
    }
    emit('acted');
  } finally {
    acting.value = false;
  }
}
</script>

<template>
  <article class="suggestion-card">
    <div class="suggestion-head">
      <BaseTag color="info" size="sm">{{ sourceLabel }}</BaseTag>
      <span class="suggestion-rule">{{ suggestion.ruleCode }}</span>
      <BaseTag :color="priorityColor" size="sm">{{ suggestion.priority }}</BaseTag>
      <span class="suggestion-confidence">置信度 {{ confidenceText }}</span>
    </div>
    <h3 class="suggestion-title">{{ suggestion.title }}</h3>
    <p class="suggestion-detail">{{ suggestion.detail }}</p>
    <p class="suggestion-points">预计补分 {{ suggestion.expectedPoints }}</p>
    <div class="suggestion-actions">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="acting"
        @click="act('goto')"
      >
        去处理
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('later')"
      >
        稍后
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('snooze_week')"
      >
        本周不再提示
      </BaseButton>
      <BaseButton
        v-if="canIgnore"
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('ignore')"
      >
        忽略
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.suggestion-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.suggestion-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.suggestion-rule,
.suggestion-confidence {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.suggestion-title {
  font-size: 13px;
  font-weight: 600;
}

.suggestion-detail {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.suggestion-points {
  font-size: 10.5px;
  color: var(--muted);
}

.suggestion-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 3px;
}
</style>

~~~

### apps/web/src/components/suggestions/suggestions.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/suggestions', () => ({
  listSuggestions: vi.fn(),
  actOnSuggestion: vi.fn(),
}));

import SuggestionsView from '../../views/SuggestionsView.vue';
import { actOnSuggestion, listSuggestions } from '../../api/suggestions';
import type { Suggestion } from '../../api/suggestions';

const mockedList = vi.mocked(listSuggestions);
const mockedAct = vi.mocked(actOnSuggestion);

function suggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    id: 'sug-1',
    source: 'rule',
    ruleCode: 'R1',
    title: '补 A 完成率',
    detail: 'A 完成率低于目标',
    confidence: 0.85,
    priority: 'P0',
    expectedPoints: 5,
    createdAt: '2026-12-14T00:00:00Z',
    link: '/my-work',
    ...overrides,
  };
}

function mountView() {
  return mount(SuggestionsView);
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue([suggestion()]);
  mockedAct.mockResolvedValue(undefined);
});

describe('suggestions page', () => {
  it('renders source tag and rule code', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('规则');
    expect(wrapper.text()).toContain('R1');
  });

  it('shows confidence as percentage', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('85%');
  });

  it('P0/P1 has no ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P1' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeUndefined();
  });

  it('P2/P3 shows ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P2' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeDefined();
  });

  it('click goto calls action and navigates', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '去处理')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'goto');
    expect(pushMock).toHaveBeenCalledWith('/my-work');
  });

  it('click later calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '稍后')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'later');
  });

  it('click snooze week calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '本周不再提示')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'snooze_week');
  });

  it('empty list shows empty state', async () => {
    mockedList.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('暂无工作建议');
  });

  it('error state shows retry', async () => {
    mockedList.mockRejectedValueOnce(new Error('boom'));
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('加载工作建议失败');

    mockedList.mockResolvedValue([suggestion()]);
    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('补 A 完成率');
  });
});

~~~

### apps/web/src/views/NotificationsView.vue
~~~
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import Pagination from '../components/table/Pagination.vue';
import NotificationItem from '../components/notify/NotificationItem.vue';
import { ApiError } from '../api/client';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem as NotificationRow,
} from '../api/notifications';

const router = useRouter();

const items = ref<NotificationRow[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const unreadCount = ref(0);
const loading = ref(true);
const error = ref('');
const marking = ref(false);

let timer: ReturnType<typeof setInterval> | null = null;

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载消息失败，请稍后重试';
}

async function loadList(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listNotifications({
      page: page.value,
      pageSize: pageSize.value,
    });
    items.value = response.items;
    total.value = response.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 轮询失败静默处理，避免打断阅读。
  }
}

async function handleRead(id: string): Promise<void> {
  const target = items.value.find((item) => item.id === id);
  if (!target || target.readAt !== null) {
    return;
  }
  marking.value = true;
  try {
    await markNotificationRead(id);
    target.readAt = new Date().toISOString();
    unreadCount.value = Math.max(0, unreadCount.value - 1);
    if (target.link) {
      await router.push(target.link);
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handleReadAll(): Promise<void> {
  if (unreadCount.value === 0 || marking.value) return;
  marking.value = true;
  try {
    await markAllNotificationsRead();
    const now = new Date().toISOString();
    items.value = items.value.map((item) => (item.readAt ? item : { ...item, readAt: now }));
    unreadCount.value = 0;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    marking.value = false;
  }
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await loadList();
}

onMounted(async () => {
  await Promise.all([loadList(), refreshUnread()]);
  timer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<template>
  <section class="notifications-view">
    <header class="notifications-head">
      <div>
        <h1>消息中心</h1>
        <p class="notifications-subtitle">未读 {{ unreadCount }} 条</p>
      </div>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="unreadCount === 0 || marking"
        :loading="marking"
        @click="handleReadAll"
      >
        全部已读
      </BaseButton>
    </header>

    <BaseLoading v-if="loading" size="lg" text="消息加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="loadList" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无消息" />

    <template v-else>
      <div class="notifications-list">
        <NotificationItem
          v-for="item in items"
          :key="item.id"
          :notification="item"
          @read="handleRead"
        />
      </div>

      <Pagination
        :page="page"
        :page-size="pageSize"
        :total="total"
        @update:page="handlePageChange"
      />
    </template>
  </section>
</template>

<style scoped>
.notifications-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.notifications-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.notifications-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.notifications-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
</style>

~~~

### apps/web/src/views/NotificationsView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock('../api/notifications', () => ({
  listNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

import NotificationsView from './NotificationsView.vue';
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import type { NotificationItem } from '../api/notifications';

const mockedList = vi.mocked(listNotifications);
const mockedUnread = vi.mocked(getUnreadCount);
const mockedRead = vi.mocked(markNotificationRead);
const mockedReadAll = vi.mocked(markAllNotificationsRead);

const ITEMS: NotificationItem[] = [
  {
    id: '1',
    event: 'evidence.reminder',
    title: '证据提交提醒',
    body: '任务 A 证据即将截止',
    link: '/tasks/1',
    readAt: null,
    createdAt: '2026-12-13T02:00:00Z',
  },
  {
    id: '2',
    event: 'cycle.timeout',
    title: '周期变更待审批',
    body: '申请已超时',
    link: null,
    readAt: null,
    createdAt: '2026-12-12T02:00:00Z',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedUnread.mockResolvedValue({ count: 2 });
  mockedRead.mockResolvedValue(undefined);
  mockedReadAll.mockResolvedValue(undefined);
});

describe('notifications', () => {
  it('渲染列表、点击已读、全部已读、空态与轮询', async () => {
    const wrapper = mount(NotificationsView);
    await flushPromises();
    expect(wrapper.text()).toContain('证据提交提醒');
    expect(wrapper.text()).toContain('周期变更待审批');
    expect(wrapper.findAll('.notification-item--unread')).toHaveLength(2);

    await wrapper.find('.notification-item').trigger('click');
    await flushPromises();
    expect(mockedRead).toHaveBeenCalledWith('1');
    expect(mockedUnread).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/1');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === '全部已读')
      ?.trigger('click');
    await flushPromises();
    expect(mockedReadAll).toHaveBeenCalled();
    expect(wrapper.text()).toContain('未读 0 条');

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mount(NotificationsView);
    await flushPromises();
    expect(empty.text()).toContain('暂无消息');
  });

  it('每 30 秒刷新未读计数', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(NotificationsView);
      await vi.advanceTimersByTimeAsync(0);
      expect(mockedUnread).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(30000);
      expect(mockedUnread).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});

~~~

### apps/web/src/components/notify/NotificationItem.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import type { NotificationItem } from '../../api/notifications';

const props = defineProps<{
  notification: NotificationItem;
}>();

const emit = defineEmits<{
  read: [id: string];
}>();

const unread = computed(() => props.notification.readAt === null);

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

function handleClick(): void {
  emit('read', props.notification.id);
}
</script>

<template>
  <button
    type="button"
    class="notification-item"
    :class="{ 'notification-item--unread': unread }"
    @click="handleClick"
  >
    <span v-if="unread" class="notification-dot" aria-label="未读"></span>
    <span class="notification-content">
      <span class="notification-title">{{ notification.title }}</span>
      <span class="notification-body">{{ notification.body }}</span>
      <span class="notification-time">{{ formatTime(notification.createdAt) }}</span>
    </span>
  </button>
</template>

<style scoped>
.notification-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  text-align: left;
}

.notification-item:hover {
  border-color: var(--accent-border);
}

.notification-item--unread {
  background: var(--accent-soft);
}

.notification-dot {
  width: 7px;
  height: 7px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.notification-content {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.notification-title {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--fg);
}

.notification-item--unread .notification-title {
  font-weight: 700;
}

.notification-body {
  font-size: 11px;
  color: var(--muted);
}

.notification-time {
  font-size: 10px;
  color: var(--faint);
}
</style>

~~~

### apps/web/src/components/notify/NotificationItem.spec.ts
~~~
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import NotificationItem from './NotificationItem.vue';
import type { NotificationItem as NotificationRow } from '../../api/notifications';

const item: NotificationRow = {
  id: '9',
  event: 'evidence.reminder',
  title: '证据提醒',
  body: '请尽快提交证据',
  link: null,
  readAt: null,
  createdAt: '2026-12-13T02:00:00Z',
};

describe('NotificationItem', () => {
  it('未读样式与点击 emit read', async () => {
    const wrapper = mount(NotificationItem, { props: { notification: item } });
    expect(wrapper.classes()).toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(true);
    expect(wrapper.text()).toContain('证据提醒');
    expect(wrapper.text()).toContain('2026-12-13 10:00');

    await wrapper.trigger('click');
    expect(wrapper.emitted('read')?.[0]).toEqual(['9']);
  });

  it('已读不显示未读标记', () => {
    const wrapper = mount(NotificationItem, {
      props: { notification: { ...item, readAt: '2026-12-13T03:00:00Z' } },
    });
    expect(wrapper.classes()).not.toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(false);
  });
});

~~~

### apps/web/src/api/suggestions.ts
~~~
import { get, post } from './client';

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

interface SuggestionApiRow {
  id: string;
  source: 'rule' | 'ai';
  ruleCode: string;
  title: string;
  description?: string;
  detail?: string;
  confidence?: number;
  priority: number;
  expectedPoints: number;
  createdAt: string;
  link?: string;
}

function toPriority(priority: number): SuggestionPriority {
  if (priority >= 95) return 'P0';
  if (priority >= 85) return 'P1';
  if (priority >= 70) return 'P2';
  return 'P3';
}

export async function listSuggestions(): Promise<Suggestion[]> {
  const response = await get<{ items: SuggestionApiRow[] }>('/suggestions');
  return (response.items ?? []).map((row) => ({
    id: row.id,
    source: row.source,
    ruleCode: row.ruleCode,
    title: row.title,
    detail: row.detail ?? row.description ?? '',
    confidence: row.confidence ?? row.priority / 100,
    priority: toPriority(row.priority),
    expectedPoints: row.expectedPoints,
    createdAt: row.createdAt,
    ...(row.link ? { link: row.link } : {}),
  }));
}

export async function actOnSuggestion(
  id: string,
  action: SuggestionAction,
): Promise<void> {
  if (action === 'goto') {
    return;
  }
  const backendAction =
    action === 'snooze_week' ? 'week' : action;
  await post<void>(`/suggestions/${encodeURIComponent(id)}/dismiss`, {
    body: { action: backendAction },
  });
}

~~~

### apps/web/src/api/notifications.ts
~~~
import { get, post } from './client';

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

interface NotificationApiRow {
  id: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

function toItem(row: NotificationApiRow): NotificationItem {
  return {
    id: String(row.id),
    event: row.event,
    title: row.title,
    body: row.body,
    link: row.link,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export async function listNotifications(params: {
  page?: number;
  pageSize?: number;
} = {}): Promise<NotificationListResponse> {
  const response = await get<{
    items: NotificationApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/notifications', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return {
    items: (response.items ?? []).map(toItem),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export function markNotificationRead(id: string): Promise<void> {
  return post<void>(`/notifications/${encodeURIComponent(id)}/read`);
}

export function markAllNotificationsRead(): Promise<void> {
  return post<void>('/notifications/read-all');
}

export function getUnreadCount(): Promise<UnreadCountResponse> {
  return get<UnreadCountResponse>('/notifications/unread-count');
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