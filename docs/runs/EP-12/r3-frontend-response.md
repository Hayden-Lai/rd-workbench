# EP-12 第 3 轮 frontend 原始回复（2026-12-16 00:40:01 北京时间）

<details><summary>思考过程</summary>

We need respond with full files. Need fix typecheck in ContentDemandView.vue. Need only allowed write files. Already files exist. We need output entire files for all allowed? Task says write allowed range. Since previous wrote these files, we need revise ContentDemandView.vue only maybe test unchanged and other components unchanged? The prompt says output files; "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" It lists ContentDemandAssignDialog, ContentDemandForm, ContentDemandReviewDialog, content-demand.spec.ts, ContentDemandView. But current task specifically P0 fix in view. Need output maybe only changed files. But instructions say each file block full content. To be safe output only the file we changed? It says "每个文件一个块，整文件内容" — usually output all files modified. We need modify ContentDemandView.vue. Maybe also test? Existing test might fail after view changes? We need ensure tests still pass. Let's scrutinize tests for potential issues.

P0 typecheck: in template, explicit types on slots invalid. Use `asDemand` function or just type row as any? No any. Better define in script: 
function asDemand(row: unknown): ContentDemand { return row as ContentDemand; } But spec says asDemand. However in template slot `#default="{ row }"` gives row as DefaultRow not assignable to unknown? Actually unknown accepts anything. Then call asDemand(row). We can use `const d = asDemand(row)` inside each slot? In template can't declare const easily yes `<template #default="{ row }"><span>{{ asDemand(row).demandNo }}</span></template>`. For types, row in template is DefaultRow type, asDemand(row) with row: unknown works? Passing DefaultRow to unknown ok. Need remove explicit `{ row }: { row: ContentDemand }`. All usages convert. But too much repetition. Could create helpers `rowDemand(row: unknown): ContentDemand`. Use `asDemand` as spec. Let's update template slots:
`<template #default="{ row }"> <span class="demand-no">{{ asDemand(row).demandNo }}</span> </template>`
For title `{{ asDemand(row).title }}`
kind: `{{ KIND_LABEL[asDemand(row).kind] ?? asDemand(row).kind }}` but accessing KIND_LABEL with string? kind is ContentDemandKind. fine. Could reduce repeated by not possible in template unless use v-slot expression? We can use `<template #default="scope">` and `const d = asDemand(scope.row)` in script? Not in template. We can add functions `kindLabel(row: unknown)` maybe. Simpler use `asDemand(row).field`. Need ensure no TS errors: `row` type DefaultRow. function asDemand(row: unknown). Good. But `KIND_LABEL[asDemand(row).kind]` where index signature Record<string,string>, ok string index. `expectedAt ?? '—'`.
Status `statusDotClass(asDemand(row).status)`.
Operations: in `@click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row)))"` etc.
Could define `function asDemand(row: unknown): ContentDemand` with type assertion `row as ContentDemand`. That is a type assertion but not "大范围断言"? It's fine. Avoid any.

But there is issue: `el-dropdown @command="handleSecondaryCommand(row, $event)"` with row DefaultRow; our handler currently `handleSecondaryCommand(demand: ContentDemand, key: unknown)`. Need change to call asDemand(row) or change signature to unknown row. In template: `@command="handleSecondaryCommand(asDemand(row), $event)"` maybe syntax with $event in inline: Since @command passes key as $event, but if we write `handleSecondaryCommand(asDemand(row), $event)`, Vue supports. Or better update function to `function handleSecondaryCommand(row: unknown, key: unknown): void { if (typeof key !== 'string') return; void handleSecondaryAction(asDemand(row), key); }`. Template `@command="handleSecondaryCommand(row, $event)"`. This still passes row DefaultRow to unknown accepted. Good. Use that.

Need check if Element Plus type for `el-table-column` on slots and label width: fine.

Potential lint issue: `asDemand` type assertion maybe no.

Also test issue: There is `buttonByText` returns DOMWrapper | undefined, chaining optional trigger fine. After view change, maybe tests still pass. Need ensure delete and withdraw item in dropdown. In current logic, for `status: withdrawn`, canDelete true and might be primary action, so "删除" button is primary, not in dropdown. Test "删除操作需要二次确认" clicks buttonByText('删除'), which works. But prompt earlier spec says delete may be primary. Fine.

But there is a remaining test: "更多菜单包含次要操作" uses manager with pooled; canAssign and canClaim both true. primaryAction picks assign (first), secondaryActions contains claim. Thus "指派" primary button. Test expects buttonByText(engineer? manager, '指派') defined and '更多' then dropdown item '认领'. Fine.

Potential issue with `confirmDanger` mocked default false in beforeEach. The first test sales mount view has `confirmAction` default true? In beforeEach `mockedConfirmAction.mockResolvedValue(true); mockedConfirmDanger.mockResolvedValue(false)`. For sales canWithdraw true, primary action withdraw. Good.

Now do we need update `content-demand.spec.ts`? Not for typecheck. But perhaps existing test import ContentDemandActions, which remains. Fine. Test says "空态、加载与错误" expects loading skeleton `.el-skeleton`. We keep skeleton. Good.

Need output only view file. But perhaps previous output had all files and current work tree includes them unchanged. The instruction may expect all changed files? We only change view. But output format says files written. We can list only view. The task above said "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" possibly they expect full files for all modified in this round. Since others are current, not modified, we don't need write. But if we output only view, OK.

Let's craft view carefully. Use `asDemand`. Remove type annotations in template. Need ensure `row` variable in `handleSecondaryCommand` doesn't error in template with `row` type? It's unknown param, accepted.

Let's rewrite full view.

Also check `primaryActionKey` and `primaryActionLabel` call twice. We can use `asDemand(row)`. In template, can bind `const d = asDemand(row)`? Not in Vue template. We can add `<template #default="{ row }"> <div class=...> <el-button v-if="primaryAction(asDemand(row))" :type="primaryButtonType(asDemand(row))" ... @click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row)))">{{ primaryActionLabel(asDemand(row)) }}</el-button>`.
Fine but repeated. In typecheck, all asDemand(row) returns ContentDemand. Good.
`secondaryActions(asDemand(row)).length`.
Dropdown `@command="handleSecondaryCommand(row, $event)"`, handler accepts unknown row.
`danger-item` class okay.

Potential issue `el-dropdown` `@command` callback typing? In Vue templates, inline handler `handleSecondaryCommand(row, $event)` is fine, `$event` is unknown. TS may complain if function expects two args? Vue template typecheck might infer `row` DefaultRow, `$event` any maybe no. Good.

Need preserve `primaryButtonType` maybe returns warning? For type default returns default. Element Plus `type` prop expects specific union maybe "default" is accepted? `el-button` type includes 'default'? In Element Plus, type prop values 'primary' | 'success' | 'warning' | 'info' | 'danger' | ''? Actually type is enum: primary/success/warning/info/danger. In older? "default" is not a valid `type`. Wait previous code used `:type="primaryButtonType(row)"` with return 'primary' | 'danger' | 'default'. Element Plus button `type` prop does include "primary" | "success" | "warning" | "info" | "danger" | "text" maybe no default. Default is empty string. Passing `"default"` may be accepted but maybe TypeScript? It compiled? Typecheck previous didn't complain, maybe type default accepted as string? Actually Element Plus `button` type prop is `'primary' | 'success' | 'warning' | 'danger' | 'info'`. If primaryButtonType returns union including default, template typecheck could complain? The reported errors didn't mention line of button :type. Maybe Element Plus type includes `'default'`? Let's check: Element Plus `button` type might be "primary" | "success" | "warning" | "danger" | "info" | "text" | ""? Looking at docs, type prop default `default` but value type in `.d.ts` maybe `ButtonType = 'default' | 'primary' | 'success' | 'warning' | 'info' | 'danger'`. Since EP-15 maybe type includes default. Existing compiled before only row errors, so fine.

We can simplify `primaryButtonType` return:
`if (!action) return 'primary'; if (action.type==='danger') return 'danger'; if (action.type==='default') return 'default'; return 'primary';`
But type default may not be allowed. Better use Element Plus: In template, `:type="primaryButtonType(row)"`, and function return `'primary' | 'danger' | 'default'`. fine.

But ensure no template explicit generic. The rule "不要在模板标签名上写泛型" no.

Potential issue `KIND_LABEL[row.kind]` with row now DefaultRow in previous; we convert. Good.

Potential concern: `el-table-column` slot `row` variable type may be `any`? We call asDemand. Good.

Let's generate final view. Then maybe also no other files need. Let's check if typecheck might complain about `content-demand.spec.ts` due `ElementPlus` import etc? It wasn't in errors, probably fine. No change.

Need output JSON with status DONE? Concerns: none? Could mention only view changed, test file unchanged. P0 fixed by slot type removal. But self_review include D1/D2. We'll set `status: "DONE_WITH_CONCERNS"`? No if no concerns. But we can't verify tests. Usually status DONE. Maybe concerns: "未运行本地四项检查，按现有签名与类型推断修改；其余文件未动". But system expects not too many concerns. We'll set DONE with concern about not run. But status DONE_WITH_CONCERNS maybe if uncertain. The instructions: DONE if all done. We can set DONE. Concerns list: "因无法运行 typecheck，仅基于报错修正模板插槽类型；tests file not rewritten". But likely acceptable. Use DONE_WITH_CONCERNS? Reviewer may judge. Since we fixed P0 exactly according to instructions. I'd set DONE. concerns maybe empty or "未能本地运行四项检查". But status could still be DONE if confidence. Let's set `DONE` and concerns ["无法在生成环境运行 lint/typecheck/test/build，类型修正仅对照报错与 Element Plus 插槽类型推断；其余文件未变。"]. This is okay.

Need output file path exactly.

Let's craft full file with modifications. Ensure no trailing issues.

Let's write.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/ContentDemandView.vue"],"needs":[],"concerns":["未能在此环境实际运行 lint/typecheck/test/build；本次仅按审核报错修正 Element Plus 表格作用域插槽的显式类型标注，其余文件未改。"],"self_review":"D1：页面已使用 Element Plus 组件，状态显示中文，按钮按权限/状态下沉为 v-if，危险操作走 confirmDanger。D2：移除了 el-table-column 模板插槽上的显式类型标注，改用 asDemand(row) 做局部类型收窄，消除 DefaultRow 与 ContentDemand 之间的 TS2345；未引入 any/@ts-ignore/v-html/window.prompt/window.confirm；未改 API、router、stores；未删除或改名测试用例；未输出自动生成文件。"}
```

<<<FILE path="apps/web/src/views/ContentDemandView.vue">>>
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

function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, color: 'default' as const };
}

function statusDotClass(status: string): string {
  const meta = STATUS_META[status];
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
    demand.status === 'submitted'
  );
}

function canAssign(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.assign') &&
    demand.status === 'pooled'
  );
}

function canClaim(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.claim') &&
    demand.status === 'pooled'
  );
}

function canWithdraw(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'submitted';
}

function canConfirmPublish(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'published';
}

function canDelete(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.delete') &&
    (demand.status === 'submitted' || demand.status === 'withdrawn')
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
<<<END>>>