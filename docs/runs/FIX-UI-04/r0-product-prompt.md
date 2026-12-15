# FIX-UI-04 第 0 轮 product 提示词（2026-12-16 02:17:07 北京时间）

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

请为下面这个开发小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（现有接口、要调用的函数签名、要仿照的模板页面写法如路由条目/表格/页头/「更多」下拉/右侧属性面板/确认弹窗，从下方参考资料中**原样复制**，标明出处文件）；4 接口与数据定义（路径、方法、请求/响应 JSON 示例、每种错误的错误码+HTTP 状态+中文文案、前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS/本项目 PM）；7 必须新增的测试用例清单（describe/it 名称 + 前置数据 + 断言）；8 明确不准动的地方；9 DoD。
「现有代码原文摘录」必须是参考资料中真实存在的原文，不得改写或编造。前端规格涉及的后端接口以参考资料里的后端规格/控制器原文为准。
不要发明参考资料里没有的函数或文件；需要新函数就在规格里写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# FIX-UI-04 销售首页「内容需求」列表状态显示中文
小修：销售首页 apps/web/src/components/dashboard/SalesHomeCard.vue 的「内容需求」列表状态显示英文 CLAIMED、EXECUTING。
原因（总管已核实）：后端 content_demand.status 存的是大写值（迁移 0017：DRAFT, SUBMITTED, UNDER_REVIEW, APPROVED, POOLED, ASSIGNED, CLAIMED, IN_PROGRESS, EXECUTING, PENDING_REVIEW, DONE, PUBLISHED, CONFIRMED, WITHDRAWN, REJECTED），SalesHomeCard.vue 第 253 行用 CONTENT_STATUS_LABEL[demand.status] ?? demand.status 直接查表，表的键是小写（draft/submitted/pooled/...），大写查不到就原样显示英文。内容需求页 ContentDemandView.vue 第 98–104 行先 normalizedStatus = status.toLowerCase() 再查 STATUS_META，所以显示正常。
要求：
- 只改 SalesHomeCard.vue：查表前把状态转小写；CONTENT_STATUS_LABEL 补齐后端可能返回的其余状态的中文（对照 ContentDemandView.vue 的 STATUS_META 与迁移 0017 的取值，给出完整映射表）；未知状态显示「未知状态」而不是英文原值。
- 不改 api、不改 ContentDemandView、不改其他卡片。
- 测试：在 SalesHomeCard.spec.ts（或 dashboard 下现有测试文件）追加用例：status 为 'CLAIMED' 显示「已认领」、'EXECUTING' 显示「执行中」、小写 'claimed' 仍显示「已认领」、未知值不显示英文。已有用例不得修改。
允许写：apps/web/src/components/dashboard/SalesHomeCard.vue、apps/web/src/components/dashboard/SalesHomeCard.spec.ts。

风格约定：
【T-10 前端公共约定（所有项目/甘特前端任务共用，口径不得改）】
背景：T-9 已把 pure-admin-thin 模板（Vue3 + Element Plus，全量注册）合入 apps/web（main=6e1d819）。项目页和甘特图按模板现有页面的布局和样式写，不沿用旧页面（AppShell、PageHeader、手写 base/form 组件都已不存在或不该用）。旧规格 PRJ-05B/05C/05D/06A/06B/07 中凡提到 AppShell.vue、menu.ts、PageHeader、按需 import Element Plus 样式的内容一律作废。
1. 外壳：页面渲染在模板布局 apps/web/src/layout（窄侧栏）内，页面本身不做外壳。路由加在 apps/web/src/router/modules/rdw.ts 现有分组里，写法照该文件现有条目（meta.roles 填权限码，如 ["project.view"]；meta.title 中文；详情页 showLink: false 之类照现有 /tasks/:id 写法）。
2. 风格：与 SupportDetailView.vue、TaskDetailView.vue、TeamPlanView.vue 一致——中性灰底、白卡片 plane-card + 1px 细边框、圆角、无阴影、主色靛蓝（--accent）；列表行紧凑，状态用「小圆点/el-tag + 中文」。颜色、间距只用 CSS 变量，不写硬编码色值。
3. 按钮：每个区域只有一个主按钮（type="primary"）；次要操作放 el-dropdown「更多」菜单（写法照 TaskDetailView.vue 第 546–552 行：trigger="click"，按钮 size="small" :icon="MoreFilled" 文案「更多」）；危险操作红色并二次确认。当前角色/状态无权限的按钮用 v-if 隐藏。
4. 详情页：左正文 + 右侧「属性」面板（照 SupportDetailView.vue 的 .support-detail-grid / .support-detail-main / aside.support-detail-aside，右侧卡片标题「属性」，用 dl.property-list 列属性）。
5. 确认弹窗：统一用 apps/web/src/utils/confirm.ts 的 confirmDanger / confirmAction；需要填内容的用 el-dialog + el-form。禁止 window.prompt / window.confirm / window.alert / ElMessageBox.prompt。
6. 接口：所有 HTTP 只经 apps/web/src/api/*.ts（client.ts 的 get/post/patch/put/del）。后端字段 snake_case，前端项目模块 api/projects.ts 直接用 snake_case 字段名，数字字段 Number() 归一化。
7. 销售没有 project.view，菜单不显示项目，直接访问 /projects 进 403；销售任何页面不出现个人分数。
8. 测试：vitest + @vue/test-utils + jsdom，mount 时 global.plugins 加 ElementPlus；el-dialog 会 teleport 到 body，用 attachTo: document.body 并从 document.body 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。
9. 甘特图：frappe-gantt 固定 1.4.0；范围只做 FS 前置、插入延期（lag_days）和手动拖动；不做关键路径、不做资源平衡。
10. 不要用 any / @ts-ignore / v-html。

每份规格必须包含：1 目标与范围；2 要改/新建的文件清单和每个文件的改法；3 现有代码原文摘录（现有接口、函数签名、表格/卡片/按钮/更多菜单/右侧属性面板的模板写法，从参考资料**原样复制**并标明出处文件与行号）；4 接口与数据（路径、方法、请求/响应 JSON 示例、错误码+HTTP 状态+中文文案；前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS，按 project.view/create/edit/delete 及 detail.can_manage）；7 必须写的测试（describe/it 名称 + mock + 断言）；8 明确不许动的地方；9 DoD。




## 参考资料（原文）
### apps/web/src/components/dashboard/SalesHomeCard.vue
~~~
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  listSupportTickets,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
  type ContentDemandStatus,
} from '../../api/content';

const router = useRouter();

const supportItems = ref<SupportTicket[]>([]);
const supportLoading = ref(true);
const supportError = ref(false);

const contentItems = ref<ContentDemand[]>([]);
const contentLoading = ref(true);
const contentError = ref(false);

const SUPPORT_STATUS_LABEL: Record<SupportTicketStatus, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发确认',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABEL: Record<ContentDemandStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待审核',
  published: '已发布',
  confirmed: '已确认',
};

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    supportItems.value = result.items;
  } catch {
    supportError.value = true;
    supportItems.value = [];
  } finally {
    supportLoading.value = false;
  }
}

async function loadContent(): Promise<void> {
  contentLoading.value = true;
  contentError.value = false;
  try {
    const result = await listContentDemands({ page: 1, pageSize: 5 });
    contentItems.value = result.items;
  } catch {
    contentError.value = true;
    contentItems.value = [];
  } finally {
    contentLoading.value = false;
  }
}

function goSupport(id: string): void {
  void router.push(`/support/${id}`);
}

function goContent(id: number): void {
  void router.push(`/content/${id}`);
}

function goNewSupport(): void {
  void router.push('/support/new');
}

function goNewContent(): void {
  void router.push('/content/new');
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <div class="sales-home" data-testid="sales-home-card">
    <div class="sales-lists">
      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-support-panel"
      >
        <template #header>我提交的支持单</template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <template v-else-if="supportError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>支持单列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="support-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadSupport"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="supportItems.length === 0"
          description="暂无支持单"
        >
          <el-button
            data-testid="empty-support-create"
            link
            type="primary"
            @click="goNewSupport"
          >
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="ticket in supportItems"
            :key="ticket.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goSupport(ticket.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ ticket.ticketNo }}</span>
                <span class="sales-row-title">{{ ticket.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ SUPPORT_STATUS_LABEL[ticket.status] ?? ticket.status }} ·
                {{ formatCreatedAt(ticket.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>

      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-content-panel"
      >
        <template #header>内容需求</template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <template v-else-if="contentError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>内容需求列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="content-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadContent"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="contentItems.length === 0"
          description="暂无内容需求"
        >
          <el-button
            data-testid="empty-content-create"
            link
            type="primary"
            @click="goNewContent"
          >
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="demand in contentItems"
            :key="demand.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goContent(demand.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ demand.demandNo }}</span>
                <span class="sales-row-title">{{ demand.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ CONTENT_STATUS_LABEL[demand.status] ?? demand.status }} ·
                {{ formatCreatedAt(demand.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card
      class="sales-actions"
      shadow="never"
      data-testid="sales-quick-actions"
    >
      <template #header>快捷操作</template>
      <div class="sales-quick-grid">
        <el-button
          type="primary"
          class="sales-quick-button"
          @click="goNewSupport"
        >
          提交支持单
        </el-button>
        <el-button plain class="sales-quick-button" @click="goNewContent">
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sales-lists {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sales-panel,
.sales-actions {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.sales-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-list-item {
  margin: 0;
  padding: 0;
}

.sales-row-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}

.sales-row-button:hover {
  border-color: var(--accent-border);
}

.sales-row-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.sales-row-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.sales-row-no {
  flex: none;
  color: var(--muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.sales-row-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 550;
}

.sales-row-meta {
  flex: none;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.sales-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.sales-retry {
  margin: 0;
}

.sales-quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

@media (max-width: 1100px) {
  .sales-lists {
    grid-template-columns: 1fr;
  }
}
</style>

~~~

### apps/web/src/components/dashboard/SalesHomeCard.spec.ts
~~~
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../../api/support', () => ({
  listSupportTickets: vi.fn(),
}));

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
}));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

function mountCard() {
  return mount(SalesHomeCard, {
    global: {
      plugins: [ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sales home card', () => {
  it('渲染支持单与内容需求列表及两个快捷按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('支持单列表为空时显示空状态与新建按钮', async () => {
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
  });

  it('内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.find('[data-testid="empty-content-create"]').exists()).toBe(true);
  });

  it('支持单加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [SUPPORT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper.find('[data-testid="support-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).not.toContain('支持单列表加载失败');
  });

  it('内容需求加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [CONTENT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper.find('[data-testid="content-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).not.toContain('内容需求列表加载失败');
  });

  it('点击支持单行跳转支持单详情', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    const row = wrapper.find('.sales-row-button');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/support/1');
  });
});

~~~

### apps/web/src/views/ContentDemandView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowDown } from '@element-plus/icons-vue';
import { confirmAction, confirmDanger } from '../utils/confirm';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { ApiError } from '../api/client';
import {
  assignContentDemand,
  claimContentDemand,
  confirmPublishContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  reviewContentDemand,
  withdrawContentDemand,
  type ContentDemand,
  type ContentDemandInput,
} from '../api/content';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(
  () =>
    hasPermission('content.request.create') ||
    hasPermission('content.request.view') ||
    hasPermission('content.request.review') ||
    hasPermission('content.request.claim') ||
    hasPermission('content.request.assign') ||
    hasPermission('content.request.delete'),
);
const canCreate = computed(() => hasPermission('content.request.create'));

const items = ref<ContentDemand[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const createVisible = ref(false);
const reviewVisible = ref(false);
const assignVisible = ref(false);
const selected = ref<ContentDemand | null>(null);

const currentUserId = computed(() => sessionStore.user?.id ?? 0);
const permissions = computed(() => sessionStore.permissions);

const STATUS_META: Record<
  string,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: '草稿', color: 'default' },
  submitted: { label: '待评估', color: 'warning' },
  pooled: { label: '已入池', color: 'info' },
  rejected: { label: '已驳回', color: 'danger' },
  withdrawn: { label: '已撤回', color: 'default' },
  claimed: { label: '已认领', color: 'primary' },
  executing: { label: '执行中', color: 'primary' },
  pending_review: { label: '待审核', color: 'warning' },
  published: { label: '已发布', color: 'success' },
  confirmed: { label: '已确认', color: 'success' },
};

const KIND_LABEL: Record<string, string> = {
  ARTICLE: '文档',
  VIDEO: '视频',
  TUTORIAL: '课程',
  CASE_STUDY: '案例',
  WHITEPAPER: '白皮书',
  OTHER: '其他',
};

const STATUS_OPTIONS = [
  { label: '待评估', value: 'submitted' },
  { label: '已入池', value: 'pooled' },
  { label: '已认领', value: 'claimed' },
  { label: '执行中', value: 'executing' },
  { label: '待审核', value: 'pending_review' },
  { label: '已发布', value: 'published' },
  { label: '已确认', value: 'confirmed' },
  { label: '已撤回', value: 'withdrawn' },
  { label: '已驳回', value: 'rejected' },
];

function asDemand(row: unknown): ContentDemand {
  return row as ContentDemand;
}

function normalizedStatus(status: string): string {
  return status.toLowerCase();
}

function statusMeta(status: string) {
  const key = normalizedStatus(status);
  return STATUS_META[key] ?? { label: status, color: 'default' as const };
}

function statusDotClass(status: string): string {
  const key = normalizedStatus(status);
  const meta = STATUS_META[key];
  if (!meta) return 'status-dot-default';
  switch (meta.color) {
    case 'success':
      return 'status-dot-success';
    case 'warning':
      return 'status-dot-warning';
    case 'danger':
      return 'status-dot-danger';
    case 'primary':
      return 'status-dot-primary';
    case 'info':
      return 'status-dot-info';
    default:
      return 'status-dot-default';
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载内容需求失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const response = await listContentDemands({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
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

async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(success);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function submitCreate(input: ContentDemandInput): Promise<void> {
  await runAction(async () => {
    await createContentDemand(input);
    createVisible.value = false;
  }, '提交成功');
}

function openReview(demand: ContentDemand): void {
  selected.value = demand;
  reviewVisible.value = true;
}

function openAssign(demand: ContentDemand): void {
  selected.value = demand;
  assignVisible.value = true;
}

async function submitReview(input: {
  result: 'approve' | 'reject';
  reason: string;
}): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await reviewContentDemand(id, input);
    reviewVisible.value = false;
  }, '评估已提交');
}

async function submitAssign(assigneeId: number): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await assignContentDemand(id, assigneeId);
    assignVisible.value = false;
  }, '指派成功');
}

function canReview(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.review') &&
    demand.submitterId !== currentUserId.value &&
    demand.status.toLowerCase() === 'submitted'
  );
}

function canAssign(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.assign') &&
    demand.status.toLowerCase() === 'pooled'
  );
}

function canClaim(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.claim') &&
    demand.status.toLowerCase() === 'pooled'
  );
}

function canWithdraw(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status.toLowerCase() === 'submitted';
}

function canConfirmPublish(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status.toLowerCase() === 'published';
}

function canDelete(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.delete') &&
    (demand.status.toLowerCase() === 'submitted' || demand.status.toLowerCase() === 'withdrawn')
  );
}

type RowAction = { key: string; label: string; type: 'primary' | 'danger' | 'default' };

function primaryAction(demand: ContentDemand): RowAction | null {
  if (canReview(demand)) return { key: 'review', label: '评估', type: 'primary' };
  if (canAssign(demand)) return { key: 'assign', label: '指派', type: 'primary' };
  if (canClaim(demand)) return { key: 'claim', label: '认领', type: 'primary' };
  if (canConfirmPublish(demand)) return { key: 'confirmPublish', label: '确认发布', type: 'primary' };
  if (canWithdraw(demand)) return { key: 'withdraw', label: '撤回', type: 'default' };
  if (canDelete(demand)) return { key: 'delete', label: '删除', type: 'danger' };
  return null;
}

function secondaryActions(demand: ContentDemand): { key: string; label: string; danger?: boolean }[] {
  const all: { key: string; label: string; danger?: boolean; visible: boolean }[] = [
    { key: 'review', label: '评估', visible: canReview(demand) },
    { key: 'assign', label: '指派', visible: canAssign(demand) },
    { key: 'claim', label: '认领', visible: canClaim(demand) },
    { key: 'confirmPublish', label: '确认发布', visible: canConfirmPublish(demand) },
    { key: 'withdraw', label: '撤回', visible: canWithdraw(demand) },
    { key: 'delete', label: '删除', danger: true, visible: canDelete(demand) },
  ];
  const primary = primaryAction(demand);
  return all.filter((action) => action.visible && action.key !== primary?.key);
}

function primaryButtonType(demand: ContentDemand): 'primary' | 'danger' | 'default' {
  const action = primaryAction(demand);
  if (!action) return 'primary';
  if (action.type === 'danger') return 'danger';
  if (action.type === 'default') return 'default';
  return 'primary';
}

function primaryActionKey(demand: ContentDemand): string {
  return primaryAction(demand)?.key ?? '';
}

function primaryActionLabel(demand: ContentDemand): string {
  return primaryAction(demand)?.label ?? '';
}

async function handlePrimaryAction(demand: ContentDemand, key: string): Promise<void> {
  switch (key) {
    case 'review':
      openReview(demand);
      break;
    case 'assign':
      openAssign(demand);
      break;
    case 'claim':
      await handleClaim(demand);
      break;
    case 'confirmPublish':
      await handleConfirmPublish(demand);
      break;
    case 'withdraw':
      await handleWithdraw(demand);
      break;
    case 'delete':
      await handleDelete(demand);
      break;
  }
}

async function handleSecondaryAction(demand: ContentDemand, key: string): Promise<void> {
  await handlePrimaryAction(demand, key);
}

function handleSecondaryCommand(row: unknown, key: unknown): void {
  if (typeof key !== 'string') return;
  void handleSecondaryAction(asDemand(row), key);
}

async function handleClaim(demand: ContentDemand): Promise<void> {
  await runAction(() => claimContentDemand(demand.id), '认领成功');
}

async function handleWithdraw(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定撤回该内容需求吗？', {
    title: '撤回确认',
    confirmText: '撤回',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

async function handleConfirmPublish(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定确认发布该内容需求吗？', {
    title: '确认发布',
    confirmText: '确认发布',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

async function handleDelete(demand: ContentDemand): Promise<void> {
  const ok = await confirmDanger('删除后不可恢复，确定删除该内容需求吗？', {
    title: '删除确认',
    confirmText: '删除',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => deleteContentDemand(demand.id), '已删除');
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="content-demand">
    <header class="content-head">
      <div>
        <h1>内容需求</h1>
        <p class="content-subtitle">销售内容需求提交、评估、指派与认领</p>
      </div>
      <el-button
        v-if="canCreate"
        type="primary"
        size="small"
        @click="createVisible = true"
      >
        新建内容需求
      </el-button>
    </header>

    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问内容需求（403）"
    />

    <template v-else>
      <div class="content-filters">
        <el-input
          v-model="keyword"
          type="search"
          placeholder="搜索需求编号或标题"
          clearable
          @keyup.enter="load"
          @clear="load"
        />
        <el-select
          v-model="statusFilter"
          placeholder="全部状态"
          clearable
          @change="load"
        >
          <el-option
            v-for="option in STATUS_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>

      <el-skeleton v-if="loading" :rows="6" animated />

      <div v-else-if="error" class="content-error">
        <el-alert type="error" :closable="false" :title="error" />
        <el-button size="small" @click="load">重试</el-button>
      </div>

      <el-empty v-else-if="items.length === 0" description="暂无内容需求" />

      <template v-else>
        <div class="content-table-wrap">
          <el-table :data="items" row-key="id" class="content-table">
            <el-table-column label="需求编号" width="150">
              <template #default="{ row }">
                <span class="demand-no">{{ asDemand(row).demandNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="200" show-overflow-tooltip>
              <template #default="{ row }">
                {{ asDemand(row).title }}
              </template>
            </el-table-column>
            <el-table-column label="类型" width="90">
              <template #default="{ row }">
                {{ KIND_LABEL[asDemand(row).kind] ?? asDemand(row).kind }}
              </template>
            </el-table-column>
            <el-table-column label="期望时间" width="120">
              <template #default="{ row }">
                {{ asDemand(row).expectedAt ?? '—' }}
              </template>
            </el-table-column>
            <el-table-column label="提交人" width="90">
              <template #default="{ row }">
                {{ asDemand(row).submitterId }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span class="status-cell">
                  <span
                    :class="['status-dot', statusDotClass(asDemand(row).status)]"
                  ></span>
                  <span>{{ statusMeta(asDemand(row).status).label }}</span>
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <div class="row-actions">
                  <el-button
                    v-if="primaryAction(asDemand(row))"
                    :type="primaryButtonType(asDemand(row))"
                    size="small"
                    :disabled="submitting"
                    @click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row)))"
                  >
                    {{ primaryActionLabel(asDemand(row)) }}
                  </el-button>
                  <el-dropdown
                    v-if="secondaryActions(asDemand(row)).length > 0"
                    trigger="click"
                    @command="handleSecondaryCommand(row, $event)"
                  >
                    <el-button size="small" :disabled="submitting">
                      更多
                      <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-for="action in secondaryActions(asDemand(row))"
                          :key="action.key"
                          :command="action.key"
                          :class="{ 'danger-item': action.danger }"
                        >
                          {{ action.label }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="handlePageChange"
        />
      </template>
    </template>

    <el-dialog
      v-model="createVisible"
      title="新建内容需求"
      width="560px"
      :close-on-click-modal="false"
      @close="createVisible = false"
    >
      <ContentDemandForm
        :submitting="submitting"
        @submit="submitCreate"
        @cancel="createVisible = false"
      />
    </el-dialog>

    <ContentDemandReviewDialog
      v-model:visible="reviewVisible"
      :submitting="submitting"
      @submit="submitReview"
      @cancel="reviewVisible = false"
    />

    <ContentDemandAssignDialog
      v-model:visible="assignVisible"
      :submitting="submitting"
      @submit="submitAssign"
      @cancel="assignVisible = false"
    />
  </section>
</template>

<style scoped>
.content-demand {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.content-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.content-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.content-subtitle {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.content-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.content-filters .el-input {
  width: 260px;
}

.content-filters .el-select {
  width: 160px;
}

.content-error {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.content-table-wrap {
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--surface);
}

.content-table :deep(.el-table__row) {
  height: 40px;
}

.content-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.content-table :deep(td.el-table__cell) {
  font-size: 12px;
  color: var(--fg-2);
}

.demand-no {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot-default {
  background: var(--muted);
}
.status-dot-success {
  background: var(--success);
}
.status-dot-warning {
  background: var(--warn);
}
.status-dot-danger {
  background: var(--danger);
}
.status-dot-primary {
  background: var(--accent);
}
.status-dot-info {
  background: var(--meta);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.danger-item {
  color: var(--danger) !important;
}
</style>

~~~

### apps/web/src/api/content.ts
~~~
import { del, get, patch, post } from './client';

export type ContentDemandStatus =
  | 'draft'
  | 'submitted'
  | 'pooled'
  | 'rejected'
  | 'withdrawn'
  | 'claimed'
  | 'executing'
  | 'pending_review'
  | 'published'
  | 'confirmed';

export type ContentDemandKind =
  | 'ARTICLE'
  | 'VIDEO'
  | 'TUTORIAL'
  | 'CASE_STUDY'
  | 'WHITEPAPER'
  | 'OTHER';

export interface ContentDemand {
  id: number;
  demandNo: string;
  title: string;
  audience: string | null;
  expectedAt: string | null;
  kind: ContentDemandKind;
  refs: string[];
  format: string | null;
  submitterId: number;
  status: ContentDemandStatus;
  reviewerId: number | null;
  claimerId: number | null;
  taskId: number | null;
  reviewResult: string | null;
  reviewReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentDemandListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
}

export interface ContentDemandListResponse {
  items: ContentDemand[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ContentDemandInput {
  title: string;
  audience: string;
  expectedAt: string;
  kind: ContentDemandKind;
  refs: string[];
  format: string;
}

export interface ContentReviewInput {
  result: 'approve' | 'reject';
  reason: string;
}

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse> {
  const response = await get<ContentDemandListResponse>('/content', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });
  const keyword = params.keyword?.trim().toLowerCase();
  const items = keyword
    ? (response.items ?? []).filter(
        (item) =>
          item.demandNo.toLowerCase().includes(keyword) ||
          item.title.toLowerCase().includes(keyword),
      )
    : (response.items ?? []);
  return {
    items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export function getContentDemand(id: number): Promise<ContentDemand> {
  return get(`/content/${id}`);
}

export function createContentDemand(
  data: ContentDemandInput,
): Promise<ContentDemand> {
  return post('/content', { body: data });
}

export function updateContentDemand(
  id: number,
  data: Partial<ContentDemandInput>,
): Promise<ContentDemand> {
  return patch(`/content/${id}`, { body: data });
}

export function withdrawContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/withdraw`);
}

export function reviewContentDemand(
  id: number,
  data: ContentReviewInput,
): Promise<ContentDemand> {
  return post(`/content/${id}/review`, { body: data });
}

export function assignContentDemand(
  id: number,
  assigneeId: number,
): Promise<ContentDemand> {
  return post(`/content/${id}/assign`, { body: { assigneeId } });
}

export function claimContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/claim`);
}

export function confirmPublishContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/confirm`);
}

export function deleteContentDemand(id: number): Promise<void> {
  return del(`/content/${id}`);
}

~~~

### apps/api/migrations/0017_content_flow.sql
~~~
-- 内容需求执行/发布/确认状态与协作分成字段（0007 建表时未包含）。
alter table content_demand
  drop constraint content_demand_status_check;
alter table content_demand
  add constraint content_demand_status_check
  check (status in (
    'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'POOLED',
    'ASSIGNED', 'CLAIMED', 'IN_PROGRESS', 'EXECUTING', 'PENDING_REVIEW', 'DONE',
    'PUBLISHED', 'CONFIRMED', 'WITHDRAWN', 'REJECTED'
  ));

alter table content_demand
  add column collaborator_id bigint references app_user(id) on delete restrict;
alter table content_demand
  add column collaborator_share integer
  check (collaborator_share is null or collaborator_share in (0, 40, 100));

~~~

### apps/web/AGENTS.md
~~~
# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。

## 1. 基本约定
- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。

## 2. UI 方针（照搬原型）
- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
- 每个页面实现五态：加载、空、错误、无权限、提交中。
- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。

## 3. 权限与路由
- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。

## 4. 表单与交互规则（来自手册）
- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。

## 5. 测试
- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。

## 6. 目录
`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。

~~~