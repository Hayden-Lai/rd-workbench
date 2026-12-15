# EP-19 第 0 轮 product 提示词（2026-12-16 00:14:56 北京时间）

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

# EP-19 设置：初始化与 AI 设置迁移到 Element Plus
页面：views/settings/InitView.vue、AiSettingsView.vue 及 InitView.spec.ts、AiSettingsView.spec.ts。
要做：迁移到 Element Plus：初始化步骤/结果用 el-steps/el-table/el-alert；AI 设置表单用 el-form + el-input/el-select/el-switch，密钥输入用 show-password，弹窗用 el-dialog；每个页面唯一主按钮；危险操作红色并 confirmDanger。保留现有权限与接口，不在页面显示密钥明文。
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
### apps/web/src/views/settings/InitView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';

const sessionStore = useSessionStore();
const status = ref<InitStatus | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref('');
const toastVisible = ref(false);
const toastMessage = ref('');

const isBoss = computed(() => sessionStore.roles.includes('boss'));

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试';
}

function isAlreadyInitialized(cause: unknown): boolean {
  return (
    cause instanceof ApiError &&
    (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')
  );
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    status.value = await getInitStatus();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await runInit();
    notify('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      notify('初始化已执行，无需重复操作');
      await load();
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    submitting.value = false;
  }
}

async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await resetBaseline();
    notify('已恢复默认');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      notify('初始化已执行，无需重复操作');
      await load();
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="init-view">
    <header class="init-head">
      <h1>初始化模板</h1>
      <p class="init-subtitle">首次上线基线与默认数据</p>
    </header>

    <BaseLoading v-if="loading" size="lg" text="初始化状态加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!isBoss" description="仅 BOSS 可执行初始化" />

    <template v-else-if="status">
      <section v-if="!status.initialized" class="init-card">
        <h2>初始化向导</h2>
        <p class="init-desc">
          首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
        </p>
        <div class="init-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :loading="submitting"
            :disabled="submitting"
            @click="initialize"
          >
            开始初始化
          </BaseButton>
        </div>
      </section>

      <section v-else class="init-card">
        <h2>基线信息</h2>
        <dl class="init-fields">
          <div><dt>基线版本</dt><dd>{{ status.baselineVersion ?? '—' }}</dd></div>
          <div><dt>初始化时间</dt><dd>{{ status.initializedAt ?? '—' }}</dd></div>
          <div><dt>初始化人</dt><dd>{{ status.initializedBy ?? '—' }}</dd></div>
        </dl>
        <p class="init-desc">
          恢复默认将生成新版本基线，不影响已有业务数据。
        </p>
        <div class="init-actions">
          <BaseButton
            type="button"
            variant="secondary"
            size="sm"
            :loading="submitting"
            :disabled="submitting"
            @click="reset"
          >
            恢复默认（生成新版本）
          </BaseButton>
        </div>
      </section>
    </template>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.init-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.init-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.init-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.init-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.init-card h2 {
  font-size: 13px;
  font-weight: 600;
}

.init-desc {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.init-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.init-fields dt {
  font-size: 10px;
  color: var(--muted);
}

.init-fields dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.init-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

~~~

### apps/web/src/views/settings/InitView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', () => ({
  getInitStatus: vi.fn(),
  runInit: vi.fn(),
  resetBaseline: vi.fn(),
}));

import InitView from './InitView.vue';
import { getInitStatus, resetBaseline, runInit } from '../../api/init';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedStatus = vi.mocked(getInitStatus);
const mockedRun = vi.mocked(runInit);
const mockedReset = vi.mocked(resetBaseline);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({
    user: {
      id: 1,
      username: 'boss',
      displayName: 'BOSS',
      mustChangePassword: false,
    },
    roles,
    permissions: ['settings.view', 'config.admin'],
  });
  return mount(InitView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedStatus.mockResolvedValue({ initialized: false });
  mockedRun.mockResolvedValue({ initialized: true });
  mockedReset.mockResolvedValue({ initialized: true, baselineVersion: 'v2' });
});

describe('init wizard', () => {
  it('未初始化时显示向导', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('开始初始化');
    expect(wrapper.text()).toContain('首次上线必须由 BOSS 执行初始化');
    expect(wrapper.text()).toContain('19 个工作类型');
  });

  it('已初始化时显示基线与恢复默认按钮', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('v1');
    expect(wrapper.text()).toContain('2026-12-01T00:00:00Z');
    expect(wrapper.text()).toContain('恢复默认（生成新版本）');
  });

  it('非 BOSS 显示无权限提示', async () => {
    const wrapper = mountView(['engineer']);
    await flushPromises();
    expect(wrapper.text()).toContain('仅 BOSS 可执行初始化');
    expect(buttonByText(wrapper, '开始初始化')).toBeUndefined();
  });
});

describe('init idempotent ui', () => {
  it('重复点击初始化提示幂等结果', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('初始化已完成');

    mockedRun.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '已初始化',
        status: 409,
      }),
    );
    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('初始化已执行，无需重复操作');
  });

  it('恢复默认幂等', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '恢复默认（生成新版本）')?.trigger('click');
    await flushPromises();
    expect(mockedReset).toHaveBeenCalled();
    expect(wrapper.text()).toContain('已恢复默认');
  });
});

~~~

### apps/web/src/views/settings/AiSettingsView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormInput from '../../components/form/FormInput.vue';
import { ApiError } from '../../api/client';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const providers = ref<AiProvider[]>([]);
const models = ref<AiModel[]>([]);
const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const masterEnabled = ref(false);
const saving = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
const formVisible = ref(false);
const editing = ref<AiProvider | null>(null);
const testing = reactive<Record<string, boolean>>({});
const testResults = reactive<Record<string, string>>({});

const form = reactive({
  name: '',
  protocol: 'openai',
  baseUrl: '',
  apiKey: '',
  timeoutMs: '30000',
  retries: '2',
});

const configured = computed(
  () => providers.value.filter((provider) => provider.apiKey !== '****'),
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载 AI 设置失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    providers.value = await listProviders();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = messageOf(cause);
    }
    loading.value = false;
    return;
  }
  try {
    models.value = await listModels();
  } catch {
    models.value = [];
  }
  try {
    const routes = await listRoutes();
    masterEnabled.value =
      routes.find((route) => route.feature === 'suggestions')?.enabled ?? false;
  } catch {
    masterEnabled.value = false;
  }
  loading.value = false;
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

async function toggleMaster(event: Event): Promise<void> {
  const next = (event.target as HTMLInputElement).checked;
  const previous = masterEnabled.value;
  masterEnabled.value = next;
  try {
    await updateRoute('suggestions', next);
    notify(next ? 'AI 总开关已开启' : 'AI 总开关已关闭');
  } catch (cause) {
    masterEnabled.value = previous;
    error.value = messageOf(cause);
  }
}

function openCreate(): void {
  editing.value = null;
  form.name = '';
  form.protocol = 'openai';
  form.baseUrl = '';
  form.apiKey = '';
  form.timeoutMs = '30000';
  form.retries = '2';
  formVisible.value = true;
}

function openEdit(provider: AiProvider): void {
  editing.value = provider;
  form.name = provider.name;
  form.protocol = provider.protocol;
  form.baseUrl = provider.baseUrl;
  form.apiKey = '';
  form.timeoutMs = String(provider.timeoutMs);
  form.retries = String(provider.retries);
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return;
  if (!editing.value && !form.apiKey.trim()) return;
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
      ...(!editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
      ...(editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
    };
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    notify('已保存');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function toggleProvider(provider: AiProvider): Promise<void> {
  if (provider.apiKey === '****') return;
  try {
    await updateProvider(provider.id, {
      name: provider.name,
      protocol: provider.protocol,
      baseUrl: provider.baseUrl,
      timeoutMs: provider.timeoutMs,
      retries: provider.retries,
      enabled: !provider.enabled,
    });
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  }
}

async function runTest(provider: AiProvider): Promise<void> {
  if (testing[provider.id]) return;
  testing[provider.id] = true;
  testResults[provider.id] = '';
  try {
    const result = await testProvider(provider.id);
    testResults[provider.id] = result.success
      ? `成功，耗时 ${result.latencyMs} ms`
      : `失败：${result.message ?? '连接失败'}`;
  } catch (cause) {
    testResults[provider.id] = `失败：${messageOf(cause)}`;
  } finally {
    testing[provider.id] = false;
  }
}

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
}

onMounted(load);
</script>

<template>
  <section class="ai-settings">
    <header class="ai-head">
      <div>
        <h1>AI 设置</h1>
        <p class="ai-subtitle">服务商、模型与功能开关</p>
      </div>
      <BaseButton variant="primary" size="sm" @click="openCreate">
        新增服务商
      </BaseButton>
    </header>

    <BaseError v-if="forbidden" description="无权限访问 AI 设置（403）" />
    <BaseLoading v-else-if="loading" size="lg" text="AI 设置加载中..." />
    <BaseError v-else-if="error && providers.length === 0" retryable :description="error" @retry="load" />

    <template v-else>
      <section class="ai-master">
        <label class="ai-switch">
          <input
            type="checkbox"
            :checked="masterEnabled"
            @change="toggleMaster"
          />
          <span>AI 功能总开关（默认关闭）</span>
        </label>
      </section>

      <p v-if="error" class="ai-error" role="alert">{{ error }}</p>

      <BaseEmpty v-if="providers.length === 0" description="未配置服务商，请先添加" />

      <section v-else class="ai-providers">
        <article
          v-for="provider in providers"
          :key="provider.id"
          class="provider-card"
        >
          <div class="provider-head">
            <strong>{{ provider.name }}</strong>
            <BaseTag :color="provider.enabled ? 'success' : 'default'" size="sm">
              {{ provider.enabled ? '已启用' : '未启用' }}
            </BaseTag>
          </div>
          <p class="provider-meta">
            协议 {{ provider.protocol }} · {{ provider.baseUrl }}
          </p>
          <p class="provider-meta">
            Key {{ provider.apiKey }} · 超时 {{ provider.timeoutMs }}ms · 重试
            {{ provider.retries }}
          </p>
          <p v-if="provider.apiKey === '****'" class="provider-hint">
            未配置 Key，不可启用
          </p>
          <div class="provider-actions">
            <BaseButton
              variant="secondary"
              size="sm"
              :disabled="provider.apiKey === '****'"
              @click="toggleProvider(provider)"
            >
              {{ provider.enabled ? '停用' : '启用' }}
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="openEdit(provider)">
              编辑
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              :loading="testing[provider.id] ?? false"
              :disabled="testing[provider.id] ?? false"
              @click="runTest(provider)"
            >
              测试连接
            </BaseButton>
          </div>
          <p v-if="testResults[provider.id]" class="provider-test">
            {{ testResults[provider.id] }}
          </p>
        </article>
      </section>

      <section v-if="models.length > 0" class="ai-models">
        <h2>模型</h2>
        <ul>
          <li v-for="model in models" :key="model.id">
            {{ model.modelId }} · {{ formatContext(model.contextWindow) }} 上下文
          </li>
        </ul>
      </section>

      <p class="ai-note">
        已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。
      </p>
    </template>

    <BaseModal
      v-model:visible="formVisible"
      :title="editing ? '编辑服务商' : '新增服务商'"
      :footer="false"
    >
      <form class="ai-form" @submit.prevent="submitForm">
        <FormInput v-model="form.name" label="名称" required />
        <label class="native-label">
          <span>协议</span>
          <select v-model="form.protocol">
            <option value="openai">openai-compatible</option>
            <option value="anthropic">anthropic</option>
          </select>
        </label>
        <FormInput v-model="form.baseUrl" label="Base URL" required />
        <FormInput
          v-model="form.apiKey"
          label="API Key"
          type="password"
          :placeholder="editing?.apiKey ?? ''"
          :required="editing === null"
        />
        <FormInput v-model="form.timeoutMs" label="超时（ms）" type="number" />
        <FormInput v-model="form.retries" label="重试次数" type="number" />
        <div class="ai-form-actions">
          <BaseButton variant="secondary" size="sm" @click="formVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :loading="saving"
            :disabled="saving"
          >
            保存
          </BaseButton>
        </div>
      </form>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.ai-settings {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.ai-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.ai-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.ai-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.ai-master,
.provider-card,
.ai-models {
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.ai-switch {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--fg);
}

.ai-providers {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.provider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.provider-meta,
.provider-hint,
.provider-test,
.ai-note {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.provider-hint {
  color: var(--state-warning);
}

.provider-actions {
  display: flex;
  gap: 6px;
  margin-top: 7px;
  flex-wrap: wrap;
}

.ai-models h2 {
  font-size: 12px;
  font-weight: 600;
}

.ai-models ul {
  margin: 5px 0 0;
  padding-left: 16px;
  font-size: 11px;
  color: var(--fg-2);
}

.ai-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.ai-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.ai-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

~~~

### apps/web/src/views/settings/AiSettingsView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

vi.mock('../../api/ai', () => ({
  listProviders: vi.fn(),
  createProvider: vi.fn(),
  updateProvider: vi.fn(),
  testProvider: vi.fn(),
  listModels: vi.fn(),
  listRoutes: vi.fn(),
  updateRoute: vi.fn(),
}));

import AiSettingsView from './AiSettingsView.vue';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const mocked = {
  listProviders: vi.mocked(listProviders),
  createProvider: vi.mocked(createProvider),
  updateProvider: vi.mocked(updateProvider),
  testProvider: vi.mocked(testProvider),
  listModels: vi.mocked(listModels),
  listRoutes: vi.mocked(listRoutes),
  updateRoute: vi.mocked(updateRoute),
};

const TeleportStub = { template: '<div><slot /></div>' };

function provider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: '1',
    name: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    apiKey: '****abcd',
    timeoutMs: 30000,
    retries: 2,
    enabled: false,
    ...overrides,
  };
}

function presetModels(): AiModel[] {
  return [
    {
      id: 'm1',
      providerId: '1',
      modelId: 'deepseek-flash',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: true,
    },
    {
      id: 'm2',
      providerId: '1',
      modelId: 'deepseek-v4-pro',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: false,
    },
  ];
}

function mountView() {
  return mount(AiSettingsView, {
    global: { stubs: { teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().trim() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocked.listProviders.mockResolvedValue([provider()]);
  mocked.listModels.mockResolvedValue([]);
  mocked.listRoutes.mockResolvedValue([
    { feature: 'suggestions', primaryModelId: null, fallbackModelId: null, enabled: false },
  ]);
  mocked.createProvider.mockResolvedValue(provider());
  mocked.updateProvider.mockResolvedValue(provider());
  mocked.updateRoute.mockResolvedValue({
    feature: 'suggestions',
    primaryModelId: null,
    fallbackModelId: null,
    enabled: true,
  });
});

describe('ai settings form', () => {
  it('创建服务商提交正确字段', async () => {
    mocked.listProviders.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '新增服务商')?.trigger('click');
    await flushPromises();

    const inputs = wrapper.find('form').findAll('input');
    await inputs[0]!.setValue('新服务商');
    await wrapper.find('select').setValue('anthropic');
    await inputs[1]!.setValue('https://api.example.com');
    await inputs[2]!.setValue('sk-secret');
    await inputs[3]!.setValue('15000');
    await inputs[4]!.setValue('3');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mocked.createProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '新服务商',
        protocol: 'anthropic',
        baseUrl: 'https://api.example.com',
        apiKey: 'sk-secret',
        timeoutMs: 15000,
        retries: 3,
      }),
    );
  });

  it('编辑时显示掩码，不修改 Key 提交不带 apiKey', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();

    const keyInput = wrapper
      .findAll('input')
      .find((input) => input.attributes('type') === 'password');
    expect(keyInput?.attributes('placeholder')).toBe('****abcd');
    expect((keyInput?.element as HTMLInputElement).value).toBe('');

    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(mocked.updateProvider).toHaveBeenCalledWith(
      '1',
      expect.not.objectContaining({ apiKey: expect.anything() }),
    );
  });

  it('预置 DeepSeek 模型展示，未配置 Key 时启用按钮禁用', async () => {
    mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })]);
    mocked.listModels.mockResolvedValue(presetModels());
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('deepseek-flash');
    expect(wrapper.text()).toContain('deepseek-v4-pro');
    expect(wrapper.text()).toContain('1M');
    expect(wrapper.text()).toContain('未配置 Key，不可启用');
    const enable = buttonByText(wrapper, '启用');
    expect(enable?.attributes('disabled')).toBeDefined();
  });
});

describe('ai test button', () => {
  it('成功显示耗时', async () => {
    mocked.testProvider.mockResolvedValue({ success: true, latencyMs: 123 });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(mocked.testProvider).toHaveBeenCalledWith('1');
    expect(wrapper.text()).toContain('成功，耗时 123 ms');
  });

  it('失败显示后端 message', async () => {
    mocked.testProvider.mockResolvedValue({
      success: false,
      latencyMs: 20,
      message: '连接超时',
    });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('失败：连接超时');
  });

  it('总开关默认关闭，切换调用 updateRoute', async () => {
    const wrapper = mountView();
    await flushPromises();
    const checkbox = wrapper.find('input[type="checkbox"]');
    expect((checkbox.element as HTMLInputElement).checked).toBe(false);
    await checkbox.setValue(true);
    await flushPromises();
    expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
    expect((checkbox.element as HTMLInputElement).checked).toBe(true);
  });
});

~~~

### apps/web/src/api/init.ts
~~~
import { get, post } from './client';

export interface InitStatus {
  initialized: boolean;
  hint?: string;
  baselineVersion?: string;
  baselineKind?: string;
  initializedAt?: string;
  initializedBy?: string;
}

interface InitStatusApiResponse {
  initialized: boolean;
  hint?: string;
  baseline?: { version: string; appliedAt: string };
}

function toStatus(response: InitStatusApiResponse): InitStatus {
  return {
    initialized: response.initialized,
    ...(response.hint ? { hint: response.hint } : {}),
    ...(response.baseline
      ? {
          baselineVersion: response.baseline.version,
          initializedAt: response.baseline.appliedAt,
          baselineKind: 'default',
        }
      : {}),
  };
}

export async function getInitStatus(): Promise<InitStatus> {
  const response = await get<InitStatusApiResponse>('/init/status');
  return toStatus(response);
}

export async function runInit(): Promise<InitStatus> {
  await post<void>('/init/seed');
  return getInitStatus();
}

export async function resetBaseline(): Promise<InitStatus> {
  await post<void>('/init/seed');
  return getInitStatus();
}

~~~

### apps/web/src/api/ai.ts
~~~
import { get, patch, post } from './client';

export interface AiProvider {
  id: string;
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
  enabled: boolean;
}

export interface AiModel {
  id: string;
  providerId: string;
  modelId: string;
  capability: string;
  contextWindow: number;
  isDefault: boolean;
}

export interface AiRoute {
  feature: string;
  primaryModelId: string | null;
  fallbackModelId: string | null;
  enabled: boolean;
}

export interface AiProviderInput {
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey?: string;
  timeoutMs: number;
  retries: number;
  enabled?: boolean;
}

export interface AiTestResult {
  success: boolean;
  latencyMs: number;
  message?: string;
}

interface ProviderRow {
  id: number;
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
  enabled: boolean;
}

function toProvider(row: ProviderRow): AiProvider {
  return {
    id: String(row.id),
    name: row.name,
    protocol: row.protocol,
    baseUrl: row.baseUrl,
    apiKey: row.apiKey,
    timeoutMs: row.timeoutMs,
    retries: row.retries,
    enabled: row.enabled,
  };
}

export async function listProviders(): Promise<AiProvider[]> {
  const rows = await get<ProviderRow[]>('/ai/providers');
  return rows.map(toProvider);
}

export async function createProvider(
  input: AiProviderInput,
): Promise<AiProvider> {
  const row = await post<ProviderRow>('/ai/providers', { body: input });
  return toProvider(row);
}

export async function updateProvider(
  id: string,
  input: AiProviderInput,
): Promise<AiProvider> {
  const body = { ...input };
  if (body.apiKey === undefined) delete body.apiKey;
  const row = await patch<ProviderRow>(`/ai/providers/${id}`, { body });
  return toProvider(row);
}

export async function testProvider(id: string): Promise<AiTestResult> {
  const result = await post<{
    ok: boolean;
    latencyMs: number;
    error?: string;
  }>(`/ai/providers/${id}/test`);
  return {
    success: result.ok,
    latencyMs: result.latencyMs,
    ...(result.error ? { message: result.error } : {}),
  };
}

export async function listModels(): Promise<AiModel[]> {
  const rows = await get<
    Array<{
      id: number;
      providerId: number;
      modelId: string;
      capability: string;
      contextWindow: number;
      isDefault: boolean;
    }>
  >('/ai/models');
  return rows.map((row) => ({
    id: String(row.id),
    providerId: String(row.providerId),
    modelId: row.modelId,
    capability: row.capability,
    contextWindow: row.contextWindow,
    isDefault: row.isDefault,
  }));
}

export async function listRoutes(): Promise<AiRoute[]> {
  return get<AiRoute[]>('/ai/routes');
}

export function updateRoute(feature: string, enabled: boolean): Promise<AiRoute> {
  return patch<AiRoute>(`/ai/routes/${feature}`, { body: { enabled } });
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