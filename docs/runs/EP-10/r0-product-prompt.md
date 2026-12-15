# EP-10 第 0 轮 product 提示词（2026-12-16 00:14:48 北京时间）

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

# EP-10 团队计划页迁移到 Element Plus
页面：views/TeamPlanView.vue 与 components/team/*（LockPlanButton、PlanTaskList、TeamLoadList 及各自 spec）。
要做：把页面和这三个子组件从手写基础组件迁移到 Element Plus：月份选择用 el-date-picker(type=month) 或保留现有月份切换但换成 Element Plus 按钮；成员负荷表用 el-table；锁定计划按钮按按钮规则（主按钮唯一，锁定/解锁如属重要操作用 confirmAction 确认）；计划任务列表状态显示中文。保留现有数据加载、权限判断和接口调用。四态用 el-skeleton/el-empty/el-alert+重试。测试保留已有用例名。
不准动：api 目录、我的计划页（MyWorkView、MyPlanTab）、router、stores。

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
### apps/web/src/views/TeamPlanView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseCard from '../components/base/BaseCard.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseTag from '../components/base/BaseTag.vue';
import TeamLoadList from '../components/team/TeamLoadList.vue';
import PlanTaskList from '../components/team/PlanTaskList.vue';
import LockPlanButton from '../components/team/LockPlanButton.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getTeamLoad, type TeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type PlanIssue,
  type TeamPlan,
  type TeamPlanTask,
} from '../api/plans';
import { ApiError } from '../api/client';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const month = ref(new Date().toISOString().slice(0, 7));
const loads = ref<TeamLoad[]>([]);
const plans = ref<TeamPlan[]>([]);
const tasks = ref<TeamPlanTask[]>([]);
const loading = ref(true);
const error = ref('');
const planHardBlocks = ref<Record<number, PlanIssue[]>>({});
const locking = ref(false);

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
const statusLabel = computed(() => {
  if (planStatus.value === 'confirmed') return '已确认';
  if (planStatus.value === 'locked') return '已锁定';
  return '草稿';
});
const lockTarget = computed(
  () =>
    plans.value.find(
      (plan) =>
        plan.status === 'confirmed' &&
        (planHardBlocks.value[plan.id]?.length ?? 0) === 0,
    ) ?? null,
);
const lockTargetName = computed(() => lockTarget.value?.userName ?? '');
const blockingItems = computed(() =>
  plans.value
    .filter((plan) => plan.status !== 'locked')
    .flatMap((plan) => {
      const reasons = planHardBlocks.value[plan.id] ?? [];
      return reasons.map((issue) => `${plan.userName}：${issue.message}`);
    }),
);
const lockDisabled = computed(() => !lockTarget.value || locking.value);
const lockBlockingReasons = computed(() =>
  lockTarget.value ? [] : blockingItems.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;

    const unlockedPlans = planRows.filter((plan) => plan.status !== 'locked');
    const validationRows = await Promise.all(
      unlockedPlans.map(async (plan) => {
        const result = await validatePlan(plan.id);
        return { planId: plan.id, hardBlocks: result.hardBlocks };
      }),
    );
    const nextHardBlocks: Record<number, PlanIssue[]> = {};
    for (const row of validationRows) {
      nextHardBlocks[row.planId] = row.hardBlocks;
    }
    planHardBlocks.value = nextHardBlocks;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  locking.value = true;
  try {
    await lockPlan(lockTarget.value.id);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    locking.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <span class="team-plan-month">{{ month }}</span>
        <BaseTag color="info">{{ statusLabel }}</BaseTag>
      </div>
    </header>

    <BaseLoading v-if="loading" size="lg" text="团队计划加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="plans.length === 0 && visibleLoads.length === 0" description="暂无团队计划数据" />

    <template v-else>
      <div v-if="canLock" class="team-plan-lock">
        <LockPlanButton
          :disabled="lockDisabled"
          :blocking-reasons="lockBlockingReasons"
          :loading="locking"
          :member-name="lockTargetName"
          @lock="handleLock"
        />
      </div>

      <div
        v-if="blockingItems.length > 0 && (lockTarget || !canLock)"
        class="team-plan-block-list"
      >
        <BaseCard title="计划阻塞">
          <ul class="team-plan-block-items">
            <li v-for="(reason, index) in blockingItems" :key="index">{{ reason }}</li>
          </ul>
        </BaseCard>
      </div>

      <BaseCard title="成员负荷">
        <TeamLoadList :items="visibleLoads" />
      </BaseCard>

      <BaseCard title="计划与任务">
        <PlanTaskList :items="tasks" />
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>
.team-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.team-plan-status {
  display: flex;
  align-items: center;
  gap: 7px;
}

.team-plan-month {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}

.team-plan-lock {
  display: flex;
  justify-content: flex-end;
}

.team-plan-block-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  font-size: 11px;
  color: var(--state-danger);
  list-style: disc;
}
</style>

~~~

### apps/web/src/views/TeamPlanView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
} from '../api/plans';
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
const mockedPlans = vi.mocked(getTeamPlans);
const mockedTasks = vi.mocked(getPlanTasks);
const mockedValidate = vi.mocked(validatePlan);
const mockedLockPlan = vi.mocked(lockPlan);

const LOADS = [
  { userId: 1, userName: '张三', orgUnit: '一组', capacity: 19, plannedDays: 20, loadRate: 105.3, wipCount: 2, overdueCount: 0 },
  { userId: 2, userName: '李四', orgUnit: '一组', capacity: 19, plannedDays: 15, loadRate: 78.9, wipCount: 1, overdueCount: 0 },
  { userId: 3, userName: '王五', orgUnit: '二组', capacity: 19, plannedDays: 25, loadRate: 131.6, wipCount: 3, overdueCount: 1 },
];

const PLANS = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
];

const PLANS_WITH_TARGET: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

const PLANS_ALL_BLOCKED: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  mockedPlans.mockResolvedValue(PLANS);
  mockedTasks.mockResolvedValue([]);
  mockedValidate.mockResolvedValue({ hardBlocks: [], warnings: [], infos: [] });
  mockedLockPlan.mockResolvedValue(undefined);
});

describe('team scope view', () => {
  it('组长只显示本组成员，经理显示全部，locked 显示已锁定', async () => {
    const leader = mountView(['group_leader'], ['team_plan.view']);
    await flushPromises();
    expect(leader.findAll('tbody tr')).toHaveLength(2);
    expect(leader.text()).not.toContain('王五');
    expect(leader.text()).toContain('已锁定');

    const manager = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();
    expect(manager.findAll('tbody tr')).toHaveLength(3);
  });

  it('加载中显示 BaseLoading，错误显示 BaseError', async () => {
    mockedLoads.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['manager'], ['team_plan.view']);
    expect(loading.text()).toContain('团队计划加载中');

    mockedLoads.mockRejectedValue(new Error('boom'));
    const failed = mountView(['manager'], ['team_plan.view']);
    await flushPromises();
    expect(failed.text()).toContain('加载失败，请稍后重试');
  });
});

describe('team plan lock target', () => {
  it('锁定目标取第一个已确认且无硬阻塞的计划，并列出阻塞原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_WITH_TARGET);
    mockedValidate.mockImplementation(async (planId: number) => {
      if (planId === 12) {
        return {
          hardBlocks: [
            { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: 'A 类任务缺少 DoD' },
          ],
          warnings: [],
          infos: [],
        };
      }
      return { hardBlocks: [], warnings: [], infos: [] };
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('button');
    expect(button.attributes('disabled')).toBeUndefined();
    expect(button.text()).toContain('王五');

    await button.trigger('click');
    await flushPromises();

    expect(mockedLockPlan).toHaveBeenCalledTimes(1);
    expect(mockedLockPlan).toHaveBeenCalledWith(13);
    expect(wrapper.text()).toContain('李四：A 类任务缺少 DoD');
  });

  it('全部未锁定计划都有硬阻塞时按钮禁用并显示原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_ALL_BLOCKED);
    mockedValidate.mockResolvedValue({
      hardBlocks: [
        { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: '计划未确认' },
      ],
      warnings: [],
      infos: [],
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('李四：计划未确认');
    expect(wrapper.text()).toContain('王五：计划未确认');
    expect(mockedLockPlan).not.toHaveBeenCalled();
  });
});

~~~

### apps/web/src/components/team/LockPlanButton.vue
~~~
<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';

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
</script>

<template>
  <div class="lock-plan">
    <BaseButton
      type="button"
      variant="primary"
      size="sm"
      :disabled="disabled"
      :loading="loading"
      @click="emit('lock')"
    >
      {{ memberName ? `锁定计划（${memberName}）` : '锁定计划' }}
    </BaseButton>

    <ul v-if="disabled && blockingReasons.length > 0" class="lock-reasons">
      <li v-for="(reason, index) in blockingReasons" :key="index">{{ reason }}</li>
    </ul>
  </div>
</template>

<style scoped>
.lock-plan {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lock-reasons {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
  font-size: 10.5px;
  color: var(--state-danger);
  list-style: disc;
}
</style>

~~~

### apps/web/src/components/team/PlanTaskList.vue
~~~
<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseError from '../base/BaseError.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
import type { TeamPlanTask } from '../../api/plans';

withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'default',
  todo: 'info',
  active: 'success',
  blocked: 'danger',
  pending: 'warning',
  accepted: 'success',
  rejected: 'danger',
  cancelled: 'default',
};

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};
</script>

<template>
  <div class="plan-task-list">
    <BaseLoading v-if="loading" text="任务加载中..." />
    <BaseError v-else-if="error" :description="error" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无计划任务" />
    <div v-else class="plan-table-wrap">
      <table class="plan-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>标题</th>
            <th>负责人</th>
            <th>状态</th>
            <th>计划人天</th>
            <th>截止日期</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td class="task-no">{{ item.taskNo }}</td>
            <td>{{ item.title }}</td>
            <td>{{ item.ownerName }}</td>
            <td>
              <BaseTag :color="STATUS_COLOR[item.status] ?? 'default'" size="sm">
                {{ STATUS_LABEL[item.status] ?? item.status }}
              </BaseTag>
            </td>
            <td>{{ item.planDays }}</td>
            <td>{{ item.dueDate }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.plan-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.plan-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.plan-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.plan-table tr:last-child td {
  border-bottom: 0;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>

~~~

### apps/web/src/components/team/TeamLoadList.vue
~~~
<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseError from '../base/BaseError.vue';
import BaseLoading from '../base/BaseLoading.vue';
import type { TeamLoad } from '../../api/dashboard';

withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);
</script>

<template>
  <div class="team-load-list">
    <BaseLoading v-if="loading" text="成员负荷加载中..." />
    <BaseError v-else-if="error" :description="error" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无成员负荷数据" />
    <div v-else class="team-table-wrap">
      <table class="team-table">
        <thead>
          <tr>
            <th>姓名</th>
            <th>组别</th>
            <th>可用容量</th>
            <th>已分配人天</th>
            <th>负荷率</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.userId">
            <td>{{ item.userName }}</td>
            <td>{{ item.orgUnit }}</td>
            <td>{{ item.capacity }}</td>
            <td>{{ item.plannedDays }}</td>
            <td :class="{ 'text-danger': item.loadRate > 110 }">
              {{ item.loadRate }}%
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.team-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.team-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.team-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.team-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.team-table tr:last-child td {
  border-bottom: 0;
}

.text-danger {
  color: var(--state-danger);
  font-weight: 600;
}
</style>

~~~

### apps/web/src/components/team/LockPlanButton.spec.ts
~~~
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import LockPlanButton from './LockPlanButton.vue';

describe('lock plan', () => {
  it('无阻断时可点击并触发 lock', async () => {
    const wrapper = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: false },
    });
    const button = wrapper.find('button');
    expect(button.attributes('disabled')).toBeUndefined();
    await button.trigger('click');
    expect(wrapper.emitted('lock')).toHaveLength(1);
  });

  it('有硬阻断时禁用并显示原因；loading 时禁用显示加载', () => {
    const blocked = mount(LockPlanButton, {
      props: {
        disabled: true,
        blockingReasons: ['A 类任务缺少 DoD', '跨月分摊不合法'],
        loading: false,
      },
    });
    expect(blocked.find('button').attributes('disabled')).toBeDefined();
    expect(blocked.text()).toContain('A 类任务缺少 DoD');
    expect(blocked.text()).toContain('跨月分摊不合法');

    const loading = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: true },
    });
    expect(loading.find('button').attributes('disabled')).toBeDefined();
    expect(loading.find('button').classes()).toContain('btn-loading');
  });
});

~~~

### apps/web/src/components/team/PlanTaskList.spec.ts
~~~
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import PlanTaskList from './PlanTaskList.vue';

describe('plan task list', () => {
  it('状态列渲染标签颜色，空数据显示空态', () => {
    const wrapper = mount(PlanTaskList, {
      props: {
        items: [
          {
            id: 1,
            taskNo: 'T-1',
            title: '任务一',
            ownerName: '张三',
            status: 'active',
            planDays: 3,
            dueDate: '2026-12-20',
          },
          {
            id: 2,
            taskNo: 'T-2',
            title: '任务二',
            ownerName: '李四',
            status: 'pending',
            planDays: 2,
            dueDate: '2026-12-21',
          },
        ],
      },
    });
    const tags = wrapper.findAll('.tag');
    expect(tags[0]?.classes()).toContain('tag-success');
    expect(tags[1]?.classes()).toContain('tag-warning');

    const empty = mount(PlanTaskList, { props: { items: [] } });
    expect(empty.text()).toContain('暂无计划任务');
  });
});

~~~

### apps/web/src/components/team/TeamLoadList.spec.ts
~~~
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import TeamLoadList from './TeamLoadList.vue';

describe('team load list', () => {
  it('负荷率超过 110% 显示红色，空数据显示空态', () => {
    const wrapper = mount(TeamLoadList, {
      props: {
        items: [
          {
            userId: 1,
            userName: '张三',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 25,
            loadRate: 131.6,
            wipCount: 3,
            overdueCount: 1,
          },
          {
            userId: 2,
            userName: '李四',
            orgUnit: '一组',
            capacity: 19,
            plannedDays: 10,
            loadRate: 52.6,
            wipCount: 1,
            overdueCount: 0,
          },
        ],
      },
    });
    const cells = wrapper.findAll('tbody td');
    const dangerCell = cells.find((cell) => cell.text() === '131.6%');
    const normalCell = cells.find((cell) => cell.text() === '52.6%');
    expect(dangerCell?.classes()).toContain('text-danger');
    expect(normalCell?.classes()).not.toContain('text-danger');

    const empty = mount(TeamLoadList, { props: { items: [] } });
    expect(empty.text()).toContain('暂无成员负荷数据');
  });
});

~~~

### apps/web/src/api/plans.ts
~~~
import { get, post } from './client';

export type PlanStatus = 'draft' | 'confirmed' | 'locked';

export interface PlanLoad {
  capacity: number;
  plannedDays: number;
  loadRate: number;
}

export interface PlanTask {
  id: number;
  title: string;
  category: string;
  status: string;
  planDays: number;
}

export interface Plan {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: PlanLoad;
  tasks: PlanTask[];
}

interface PlanApiTask {
  id: number;
  title: string;
  category: string;
  status: string;
  plan_days: number;
}

interface PlanApiResponse {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: {
    standardCapacity: number;
    plannedDays: number;
    loadRatePercent: number;
  };
  tasks: PlanApiTask[];
}

function toPlan(response: PlanApiResponse): Plan {
  return {
    id: response.id,
    month: response.month,
    status: response.status,
    load: {
      capacity: response.load.standardCapacity,
      plannedDays: response.load.plannedDays,
      loadRate: response.load.loadRatePercent,
    },
    tasks: response.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      category: task.category,
      status: task.status,
      planDays: task.plan_days,
    })),
  };
}

export function getMyPlan(month: string): Promise<Plan> {
  return get<PlanApiResponse>('/plans/my', { query: { month } }).then(toPlan);
}

export function confirmPlan(month: string): Promise<unknown> {
  return post<unknown>('/plans/my/confirm', { body: { month } });
}

export function objectPlan(month: string, reason: string): Promise<unknown> {
  return post<unknown>('/plans/my/objection', {
    body: { month, scope: 'plan', reason },
  });
}

export interface TeamPlan {
  id: number;
  userId: number;
  userName: string;
  month: string;
  status: PlanStatus;
  plannedDays: number;
  loadRatePercent: number;
}

interface TeamPlanApiRow {
  id: number;
  user_id: number;
  user_name: string;
  month: string;
  status: PlanStatus;
  planned_days: number;
  load_rate_percent: number;
}

export async function getTeamPlans(month: string): Promise<TeamPlan[]> {
  const response = await get<{ items: TeamPlanApiRow[] }>('/plans/team', {
    query: { month },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    month: row.month,
    status: row.status,
    plannedDays: Number(row.planned_days ?? 0),
    loadRatePercent: Number(row.load_rate_percent ?? 0),
  }));
}

export interface TeamPlanTask {
  id: number;
  taskNo: string;
  title: string;
  ownerName: string;
  status: string;
  planDays: number;
  dueDate: string;
}

interface TeamTaskApiRow {
  id: number;
  task_no: string;
  title: string;
  owner_name: string;
  status: string;
  plan_days: number;
  due_date: string;
}

export async function getPlanTasks(month: string): Promise<TeamPlanTask[]> {
  const response = await get<{ items: TeamTaskApiRow[] }>('/tasks', {
    query: { month, page: 1, pageSize: 100, sort: 'due_date' },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    ownerName: row.owner_name,
    status: row.status,
    planDays: Number(row.plan_days),
    dueDate: row.due_date,
  }));
}

export function lockPlan(planId: number): Promise<unknown> {
  return post<unknown>(`/plans/team/${planId}/lock`);
}

export interface PlanIssue {
  code: string;
  severity: string;
  message: string;
}

export async function validatePlan(planId: number): Promise<{
  hardBlocks: PlanIssue[];
  warnings: PlanIssue[];
  infos: PlanIssue[];
}> {
  return get(`/plans/team/${planId}/validate`);
}

~~~

### apps/web/src/views/SettlementView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../api/client';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
  type SettlementBatch,
  type SettlementRow,
} from '../api/settlement';
import SettlementActions from '../components/settlement/SettlementActions.vue';
import SettlementTable from '../components/settlement/SettlementTable.vue';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

const sessionStore = useSessionStore();
const canPublish = computed(() =>
  sessionStore.permissions.includes('settlement.publish'),
);
const canCreatePeriod = computed(() =>
  sessionStore.permissions.includes('config.admin'),
);

const month = ref('');
const userPickedMonth = ref(false);
const resolvingDefault = ref(false);
const periodId = ref<number | null>(null);
const periodMissing = ref(false);
const batch = ref<SettlementBatch | null>(null);
const rows = ref<SettlementRow[]>([]);
const loading = ref(false);
const error = ref('');
const submitting = ref(false);

const statusLabel = computed(() =>
  batch.value?.status === 'published' ? '已发布' : '草稿',
);

const periodMissingDescription = computed(() =>
  month.value ? `${month.value} 该月期间尚未创建` : '该月期间尚未创建',
);

const batchMissingDescription = computed(() =>
  month.value ? `${month.value} 该期间暂无结算批次` : '该期间暂无结算批次',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

function buildRecentMonths(anchor: string, count: number): string[] {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    monthIndex < 1 ||
    monthIndex > 12
  ) {
    return [anchor];
  }

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year, monthIndex - 1 - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
}

async function resolveDefaultMonth(): Promise<void> {
  if (userPickedMonth.value) {
    return;
  }

  resolvingDefault.value = true;
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const candidates = buildRecentMonths(currentMonth, 12);

    for (const candidate of candidates) {
      const info = await getPeriodByMonth(candidate);
      if (!info) {
        continue;
      }

      try {
        const settlement = await getSettlement(info.id);
        if (settlement.rows.length > 0) {
          month.value = candidate;
          return;
        }
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) {
          continue;
        }
        throw cause;
      }
    }

    month.value = currentMonth;
  } finally {
    resolvingDefault.value = false;
  }
}

async function resolvePeriod(): Promise<number | null> {
  const info = await getPeriodByMonth(month.value);
  if (!info) {
    periodId.value = null;
    periodMissing.value = true;
    return null;
  }

  periodId.value = info.id;
  periodMissing.value = false;
  return info.id;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  periodMissing.value = false;
  try {
    const id = await resolvePeriod();
    if (id === null) {
      batch.value = null;
      rows.value = [];
      return;
    }

    try {
      const response = await getSettlement(id);
      batch.value = response.batch;
      rows.value = response.rows;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        batch.value = null;
        rows.value = [];
      } else {
        throw cause;
      }
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  error.value = '';
  try {
    await resolveDefaultMonth();
  } catch (cause) {
    error.value = messageOf(cause);
    return;
  }
  await load();
}

async function retry(): Promise<void> {
  if (userPickedMonth.value) {
    await load();
    return;
  }
  await initialize();
}

async function run(
  action: () => Promise<unknown>,
  successText: string,
): Promise<void> {
  if (submitting.value) {
    return;
  }

  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(successText);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function handleGenerate(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => generateDraft(id), '草稿已生成');
}

async function handleCheck(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  submitting.value = true;
  try {
    const result = await checkSettlement(id);
    if (result.blocked) {
      ElMessage.warning(
        `存在阻断：${result.reason ?? '仍有抽检任务未验收'}（${result.unacceptedCount ?? 0} 项）`,
      );
    } else {
      ElMessage.success('检查完成，无异常');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

async function handlePublish(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  const confirmed = await confirmDanger(
    '发布后结算结果将对外可见，确定发布吗？',
    { title: '发布结算', confirmText: '发布' },
  );
  if (!confirmed) {
    return;
  }

  await run(() => publishSettlement(id), '发布成功');
}

function handleNewVersion(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => createNewVersion(id), '新版本已生成');
}

function handleCreatePeriod(): void {
  if (submitting.value) {
    return;
  }
  const targetMonth = month.value;
  void run(() => ensurePeriod(targetMonth), '期间已创建');
}

function onMonthChange(): void {
  userPickedMonth.value = true;
  void load();
}

onMounted(initialize);
</script>

<template>
  <section class="settlement-view">
    <header class="settlement-head">
      <div>
        <h1>结算中心</h1>
        <p class="settlement-subtitle">月度结算批次与个人结算行</p>
      </div>
      <el-date-picker
        v-model="month"
        type="month"
        value-format="YYYY-MM"
        format="YYYY-MM"
        :clearable="false"
        :disabled="resolvingDefault"
        @change="onMonthChange"
      />
    </header>

    <el-skeleton v-if="resolvingDefault || loading" :rows="6" animated />

    <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="retry">重试</el-button>
      </template>
    </el-result>

    <template v-else>
      <div v-if="periodMissing" class="settlement-empty-actions">
        <el-empty :description="periodMissingDescription" />

        <el-button
          v-if="canCreatePeriod"
          type="primary"
          :loading="submitting"
          @click="handleCreatePeriod"
        >
          创建期间
        </el-button>
      </div>

      <template v-else>
        <div v-if="batch" class="settlement-batch">
          <div class="settlement-batch-info">
            <span class="settlement-period-label">{{ month }}</span>
            <el-tag :type="batch.status === 'published' ? 'success' : 'info'">
              {{ statusLabel }}
            </el-tag>
            <span class="settlement-meta">版本 v{{ batch.version }}</span>
            <span v-if="batch.publishedAt" class="settlement-meta">
              发布于 {{ batch.publishedAt.slice(0, 10) }}
            </span>
          </div>

          <SettlementActions
            :batch-status="batch.status"
            :can-publish="canPublish"
            :loading="submitting"
            @generate-draft="handleGenerate"
            @check="handleCheck"
            @publish="handlePublish"
            @new-version="handleNewVersion"
          />
        </div>

        <div v-else class="settlement-empty-actions">
          <el-empty :description="batchMissingDescription" />
          <el-button
            v-if="canPublish"
            type="primary"
            :disabled="submitting"
            :loading="submitting"
            @click="handleGenerate"
          >
            生成草稿
          </el-button>
        </div>

        <SettlementTable :rows="rows" :loading="loading" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.settlement-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.settlement-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-2);
}

.settlement-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
}

.settlement-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-batch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-batch-info {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.settlement-period-label {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: 600;
}

.settlement-meta {
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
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