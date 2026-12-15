# EP-12 第 0 轮 product 提示词（2026-12-16 00:15:03 北京时间）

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

# EP-12 内容需求页迁移到 Element Plus
页面：views/ContentDemandView.vue 与 components/content/*（ContentDemandActions、ContentDemandAssignDialog、ContentDemandForm、ContentDemandReviewDialog、content-demand.spec.ts）。
要做：列表迁移到 el-table，筛选迁移到 el-select/el-input，分页用 el-pagination，弹窗用 el-dialog；「新建内容需求」是唯一主按钮；行内操作只保留一个主要操作，其余放「更多」下拉；危险操作红色并 confirmDanger。状态列现在显示英文枚举（如 EXECUTING、CLAIMED），改为中文标签（按现有代码里的状态含义给出中文映射，写进规格）。保留现有权限与接口。
不准动：api 目录、router、stores。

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
### apps/web/src/views/ContentDemandView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
import BaseTag from '../components/base/BaseTag.vue';
import BaseToast from '../components/base/BaseToast.vue';
import Pagination from '../components/table/Pagination.vue';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';
import ContentDemandActions from '../components/content/ContentDemandActions.vue';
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

const toastVisible = ref(false);
const toastMessage = ref('');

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

function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, color: 'default' as const };
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载内容需求失败，请稍后重试';
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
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
    notify(success);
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

function claim(demand: ContentDemand): void {
  void runAction(() => claimContentDemand(demand.id), '认领成功');
}

function withdraw(demand: ContentDemand): void {
  void runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

function confirmPublish(demand: ContentDemand): void {
  void runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

function remove(demand: ContentDemand): void {
  void runAction(() => deleteContentDemand(demand.id), '已删除');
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
      <BaseButton
        v-if="canCreate"
        type="button"
        variant="primary"
        size="sm"
        @click="createVisible = true"
      >
        新建内容需求
      </BaseButton>
    </header>

    <BaseError v-if="!canView" description="无权限访问内容需求（403）" />

    <template v-else>
      <div class="content-filters">
        <select v-model="statusFilter" aria-label="状态筛选" @change="load">
          <option value="">全部状态</option>
          <option value="submitted">待评估</option>
          <option value="pooled">已入池</option>
          <option value="claimed">已认领</option>
          <option value="executing">执行中</option>
          <option value="pending_review">待审核</option>
          <option value="published">已发布</option>
          <option value="confirmed">已确认</option>
          <option value="withdrawn">已撤回</option>
          <option value="rejected">已驳回</option>
        </select>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索需求编号或标题"
          @keyup.enter="load"
        />
      </div>

      <p v-if="error" class="content-error" role="alert">{{ error }}</p>

      <BaseLoading v-if="loading" size="lg" text="内容需求加载中..." />
      <BaseEmpty v-else-if="items.length === 0" description="暂无内容需求" />

      <template v-else>
        <div class="content-table-wrap">
          <table class="content-table">
            <thead>
              <tr>
                <th>需求编号</th>
                <th>标题</th>
                <th>类型</th>
                <th>期望时间</th>
                <th>提交人</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="demand in items" :key="demand.id">
                <td class="demand-no">{{ demand.demandNo }}</td>
                <td>{{ demand.title }}</td>
                <td>{{ KIND_LABEL[demand.kind] ?? demand.kind }}</td>
                <td>{{ demand.expectedAt ?? '—' }}</td>
                <td>{{ demand.submitterId }}</td>
                <td>
                  <BaseTag :color="statusMeta(demand.status).color" size="sm">
                    {{ statusMeta(demand.status).label }}
                  </BaseTag>
                </td>
                <td>
                  <ContentDemandActions
                    :demand="demand"
                    :current-user-id="currentUserId"
                    :permissions="permissions"
                    @review="openReview(demand)"
                    @assign="openAssign(demand)"
                    @claim="claim(demand)"
                    @withdraw="withdraw(demand)"
                    @confirm-publish="confirmPublish(demand)"
                    @delete="remove(demand)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Pagination
          :page="page"
          :page-size="pageSize"
          :total="total"
          @update:page="handlePageChange"
        />
      </template>
    </template>

    <BaseModal v-model:visible="createVisible" title="新建内容需求" :footer="false">
      <ContentDemandForm
        :submitting="submitting"
        @submit="submitCreate"
        @cancel="createVisible = false"
      />
    </BaseModal>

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

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.content-demand {
  display: flex;
  flex-direction: column;
  gap: 11px;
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
}

.content-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.content-filters {
  display: flex;
  gap: 8px;
}

.content-filters select,
.content-filters input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.content-filters input {
  min-width: 220px;
}

.content-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.content-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.content-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.content-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.content-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.content-table tr:last-child td {
  border-bottom: 0;
}

.demand-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>

~~~

### apps/web/src/components/content/ContentDemandActions.vue
~~~
<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import type { ContentDemand } from '../../api/content';

const props = defineProps<{
  demand: ContentDemand;
  currentUserId: number;
  permissions: string[];
}>();

const emit = defineEmits<{
  review: [];
  assign: [];
  claim: [];
  withdraw: [];
  confirmPublish: [];
  delete: [];
}>();

const has = (code: string): boolean => props.permissions.includes(code);
const isSubmitter = computed(
  () => props.demand.submitterId === props.currentUserId,
);

const canReview = computed(
  () =>
    has('content.request.review') &&
    !isSubmitter.value &&
    props.demand.status === 'submitted',
);
const canAssign = computed(
  () => has('content.request.assign') && props.demand.status === 'pooled',
);
const canClaim = computed(
  () => has('content.request.claim') && props.demand.status === 'pooled',
);
const canWithdraw = computed(
  () => isSubmitter.value && props.demand.status === 'submitted',
);
const canConfirmPublish = computed(
  () => isSubmitter.value && props.demand.status === 'published',
);
const canDelete = computed(
  () =>
    has('content.request.delete') &&
    (props.demand.status === 'submitted' ||
      props.demand.status === 'withdrawn'),
);
</script>

<template>
  <div class="content-actions">
    <BaseButton
      v-if="canReview"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('review')"
    >
      评估
    </BaseButton>
    <BaseButton
      v-if="canAssign"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('assign')"
    >
      指派
    </BaseButton>
    <BaseButton
      v-if="canClaim"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('claim')"
    >
      认领
    </BaseButton>
    <BaseButton
      v-if="canWithdraw"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('withdraw')"
    >
      撤回
    </BaseButton>
    <BaseButton
      v-if="canConfirmPublish"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('confirmPublish')"
    >
      确认发布
    </BaseButton>
    <BaseButton
      v-if="canDelete"
      type="button"
      variant="danger"
      size="sm"
      @click="emit('delete')"
    >
      删除
    </BaseButton>
  </div>
</template>

<style scoped>
.content-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
</style>

~~~

### apps/web/src/components/content/ContentDemandAssignDialog.vue
~~~
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormInput from '../form/FormInput.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [assigneeId: number];
  cancel: [];
}>();

const assignee = ref('');

const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(
  () => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0,
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', assigneeId.value);
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="指派内容需求"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="assign-dialog">
      <FormInput
        v-model="assignee"
        label="被指派人用户 ID"
        type="number"
        required
      />
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
      <div class="dialog-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="invalid || submitting"
          :loading="submitting"
          @click="submit"
        >
          确认指派
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.assign-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-error {
  font-size: 10px;
  color: var(--state-danger);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

~~~

### apps/web/src/components/content/ContentDemandForm.vue
~~~
<script setup lang="ts">
import { computed, reactive } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import FormInput from '../form/FormInput.vue';
import FormTextarea from '../form/FormTextarea.vue';
import type {
  ContentDemandInput,
  ContentDemandKind,
} from '../../api/content';

const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();

const form = reactive({
  title: props.initial.title ?? '',
  audience: props.initial.audience ?? '',
  expectedAt: props.initial.expectedAt ?? '',
  kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind,
  refs: (props.initial.refs ?? []).join('\n'),
  format: props.initial.format ?? '',
});

const errors = computed(() => ({
  title: form.title.trim() ? '' : '该字段为必填项',
  audience: form.audience.trim() ? '' : '该字段为必填项',
  expectedAt: form.expectedAt ? '' : '该字段为必填项',
}));

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    title: form.title.trim(),
    audience: form.audience.trim(),
    expectedAt: form.expectedAt,
    kind: form.kind,
    refs: form.refs
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
    format: form.format.trim(),
  });
}
</script>

<template>
  <form class="content-form" @submit.prevent="submit">
    <FormInput v-model="form.title" label="标题" required />
    <p v-if="errors.title" class="field-error">{{ errors.title }}</p>

    <FormInput v-model="form.audience" label="目标受众" required />
    <p v-if="errors.audience" class="field-error">{{ errors.audience }}</p>

    <label class="native-label">
      <span>期望时间 <em>*</em></span>
      <input v-model="form.expectedAt" type="date" />
    </label>
    <p v-if="errors.expectedAt" class="field-error">{{ errors.expectedAt }}</p>

    <label class="native-label">
      <span>类型 <em>*</em></span>
      <select v-model="form.kind">
        <option value="ARTICLE">文档</option>
        <option value="VIDEO">视频</option>
        <option value="TUTORIAL">课程</option>
        <option value="OTHER">其他</option>
      </select>
    </label>

    <FormTextarea v-model="form.refs" label="参考链接" :rows="3" />
    <FormInput v-model="form.format" label="期望形式" />

    <div class="content-form-actions">
      <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
        取消
      </BaseButton>
      <BaseButton
        type="submit"
        variant="primary"
        size="sm"
        :disabled="invalid || submitting"
        :loading="submitting"
      >
        提交
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.content-form {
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

.native-label em {
  color: var(--state-danger);
  font-style: normal;
}

.native-label input,
.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.field-error {
  font-size: 10px;
  color: var(--state-danger);
}

.content-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>

~~~

### apps/web/src/components/content/ContentDemandReviewDialog.vue
~~~
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormTextarea from '../form/FormTextarea.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [input: { result: 'approve' | 'reject'; reason: string }];
  cancel: [];
}>();

const result = ref<'approve' | 'reject'>('approve');
const reason = ref('');

const reasonMissing = computed(
  () => result.value === 'reject' && reason.value.trim().length === 0,
);

function submit(): void {
  if (reasonMissing.value || props.submitting) return;
  emit('submit', { result: result.value, reason: reason.value.trim() });
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="评估内容需求"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="review-dialog">
      <label class="native-label">
        <span>评估结果</span>
        <select v-model="result">
          <option value="approve">通过</option>
          <option value="reject">驳回</option>
        </select>
      </label>
      <FormTextarea v-model="reason" label="理由" :rows="3" />
      <p v-if="reasonMissing" class="field-error">驳回时理由必填</p>
      <div class="dialog-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="reasonMissing || submitting"
          :loading="submitting"
          @click="submit"
        >
          确认
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.review-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.field-error {
  font-size: 10px;
  color: var(--state-danger);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

~~~

### apps/web/src/components/content/content-demand.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
  getContentDemand: vi.fn(),
  createContentDemand: vi.fn(),
  updateContentDemand: vi.fn(),
  withdrawContentDemand: vi.fn(),
  reviewContentDemand: vi.fn(),
  assignContentDemand: vi.fn(),
  claimContentDemand: vi.fn(),
  confirmPublishContentDemand: vi.fn(),
  deleteContentDemand: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
const mockedCreate = vi.mocked(createContentDemand);
const mockedWithdraw = vi.mocked(withdrawContentDemand);
const mockedClaim = vi.mocked(claimContentDemand);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function demand(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'CD-20261214-0001',
    title: '产品介绍文章',
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
    submitterId: 9,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function mountActions(
  item: ContentDemand,
  userId: number,
  permissions: string[],
) {
  return mount(ContentDemandActions, {
    props: { demand: item, currentUserId: userId, permissions },
  });
}

function mountView(roles: RoleCode[], permissions: string[], items: ContentDemand[]) {
  void items;
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 9,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  return mount(ContentDemandView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
});

describe('content demand actions', () => {
  it('销售/经理/工程师按权限显示操作，提交人看不到评估', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const sales = mountView(
      ['sales_ops'],
      ['content.request.create'],
      [demand()],
    );
    await flushPromises();
    expect(buttonByText(sales, '新建内容需求')).toBeDefined();
    expect(buttonByText(sales, '评估')).toBeUndefined();
    expect(buttonByText(sales, '指派')).toBeUndefined();
    expect(buttonByText(sales, '认领')).toBeUndefined();
    expect(buttonByText(sales, '撤回')).toBeDefined();

    const manager = mountActions(demand(), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(manager, '评估')).toBeDefined();

    const pooled = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(pooled, '指派')).toBeDefined();
    expect(buttonByText(pooled, '认领')).toBeDefined();
    expect(buttonByText(pooled, '评估')).toBeUndefined();

    const engineer = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.claim',
    ]);
    expect(buttonByText(engineer, '认领')).toBeDefined();
    expect(buttonByText(engineer, '评估')).toBeUndefined();
    expect(buttonByText(engineer, '指派')).toBeUndefined();
  });

  it('列表加载、撤回、认领与新建提交', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(
      ['sales_ops'],
      ['content.request.create'],
      [demand()],
    );
    await flushPromises();
    expect(wrapper.text()).toContain('产品介绍文章');

    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    expect(mockedWithdraw).toHaveBeenCalledWith(1);

    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const engineer = mountView(
      ['engineer'],
      ['content.request.claim'],
      [demand({ status: 'pooled' })],
    );
    await flushPromises();
    await buttonByText(engineer, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();
    const inputs = wrapper.find('.content-form').findAll('input');
    await inputs[0]?.setValue('新需求标题');
    await inputs[1]?.setValue('目标受众');
    await inputs[2]?.setValue('2027-01-01');
    await wrapper.find('.content-form').trigger('submit');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '新需求标题',
        audience: '目标受众',
        expectedAt: '2027-01-01',
      }),
    );
  });

  it('空态、加载与错误', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['sales_ops'], ['content.request.create'], []);
    await flushPromises();
    expect(empty.text()).toContain('暂无内容需求');

    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['sales_ops'], ['content.request.create'], []);
    expect(loading.text()).toContain('内容需求加载中');

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['sales_ops'], ['content.request.create'], []);
    await flushPromises();
    expect(failed.text()).toContain('加载内容需求失败');
  });
});

describe('content self review hidden', () => {
  it('提交人即使有评估权限也看不到评估按钮', () => {
    const actions = mountActions(demand(), 9, [
      'content.request.review',
      'content.request.create',
    ]);
    expect(buttonByText(actions, '评估')).toBeUndefined();
  });
});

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

### apps/web/src/views/support/SupportListView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));

const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');
const items = ref<SupportTicket[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const priorityFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');

const STATUS_OPTIONS = [
  { label: '待评估', value: 'pending_evaluation' },
  { label: '已领取', value: 'claimed' },
  { label: '处理中', value: 'processing' },
  { label: '待研发验收', value: 'pending_rd_acceptance' },
  { label: '待审核', value: 'pending_review' },
  { label: '已关闭', value: 'closed' },
  { label: '已作废', value: 'cancelled' },
];

const PRIORITY_OPTIONS = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
];

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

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

async function switchTab(name: string | number): Promise<void> {
  if (name !== 'mine' && name !== 'all') return;
  page.value = 1;
  await load();
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

function openDetail(id: string): void {
  void router.push(`/support/${id}`);
}

onMounted(load);
</script>

<template>
  <section class="support-list">
    <header class="support-head">
      <div>
        <h1>支持中心</h1>
        <p class="support-subtitle">客户支持单提交、处理与验收</p>
      </div>
      <el-button
        v-if="canCreate"
        type="primary"
        @click="router.push('/support/new')"
      >
        提交支持单
      </el-button>
    </header>

    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问支持中心（403）"
    />

    <template v-else>
      <el-tabs v-model="activeTab" @tab-change="switchTab">
        <el-tab-pane label="我提交的支持单" name="mine" />
        <el-tab-pane
          v-if="!isSales"
          label="内部支持"
          name="all"
        />
      </el-tabs>

      <div class="support-filters">
        <el-input
          v-model="keyword"
          class="filter-keyword"
          placeholder="搜索单号/客户/型号"
          clearable
          @keyup.enter="load"
          @clear="load"
        />
        <el-select
          v-model="statusFilter"
          class="filter-select"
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
        <el-select
          v-model="priorityFilter"
          class="filter-select"
          placeholder="全部优先级"
          clearable
          @change="load"
        >
          <el-option
            v-for="option in PRIORITY_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>

      <el-skeleton v-if="loading" :rows="6" animated />

      <template v-else-if="error">
        <el-alert
          type="error"
          :closable="false"
          :title="error"
        />
        <el-button size="small" @click="load">重试</el-button>
      </template>

      <div v-else-if="items.length === 0" class="support-empty">
        <el-empty description="暂无支持单" />
        <p>提交支持单后会显示在这里</p>
        <el-button
          v-if="canCreate"
          type="primary"
          @click="router.push('/support/new')"
        >
          提交支持单
        </el-button>
      </div>

      <template v-else>
        <el-table :data="items" size="small">
          <el-table-column label="单号" width="150">
            <template #default="{ row }">
              <span class="ticket-no">{{ row.ticketNo }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="customer" label="客户" min-width="120" />
          <el-table-column label="型号" min-width="110">
            <template #default="{ row }">
              {{ row.model ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column
            prop="issue"
            label="问题摘要"
            min-width="240"
            :show-overflow-tooltip="true"
          />
          <el-table-column label="档位" width="90">
            <template #default="{ row }">
              <SupportTierTag :tier="row.tier" />
            </template>
          </el-table-column>
          <el-table-column label="优先级" width="90">
            <template #default="{ row }">
              <SupportPriorityTag :priority="row.priority" />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="130">
            <template #default="{ row }">
              <SupportStatusTag :status="row.status" />
            </template>
          </el-table-column>
          <el-table-column label="期望时间" width="120">
            <template #default="{ row }">
              {{ row.expectedAt ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column label="提交人" min-width="100">
            <template #default="{ row }">
              {{ row.submitterName || '—' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                size="small"
                @click="openDetail(row.id)"
              >
                查看详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="handlePageChange"
        />
      </template>
    </template>
  </section>
</template>

<style scoped>
.support-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.support-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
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

.support-filters {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.filter-keyword {
  width: 260px;
}

.filter-select {
  width: 160px;
}

.support-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) 0;
  color: var(--muted);
}

.ticket-no {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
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