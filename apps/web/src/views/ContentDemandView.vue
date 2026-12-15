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
