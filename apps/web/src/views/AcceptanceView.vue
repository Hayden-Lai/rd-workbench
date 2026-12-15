<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import AcceptanceQueueTable from '../components/acceptance/AcceptanceQueueTable.vue';
import RejectDialog from '../components/acceptance/RejectDialog.vue';
import EvidenceDialog from '../components/acceptance/EvidenceDialog.vue';
import {
  batchPass,
  getEvidence,
  getQueue,
  passTask,
  rejectTask,
  type AcceptanceAttachment,
  type AcceptanceQueueItem,
} from '../components/acceptance/acceptanceApi';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { confirmAction } from '@/utils/confirm';

const { hasPermission } = usePermission();
const canReview = computed(() => hasPermission('acceptance.review'));

const STATUS_OPTIONS = [
  { value: 'pending', label: '待验收' },
  { value: 'accepted', label: '已通过' },
  { value: 'rejected', label: '已驳回' },
] as const;

const items = ref<AcceptanceQueueItem[]>([]);
const selectedIds = ref<string[]>([]);
const loading = ref(false);
const error = ref('');
const status = ref('pending');
const page = ref(1);
const pageSize = 20;
const total = ref(0);

const rejectVisible = ref(false);
const rejectTarget = ref<AcceptanceQueueItem | null>(null);
const evidenceVisible = ref(false);
const evidenceTaskId = ref('');
const evidenceTask = ref<AcceptanceQueueItem | null>(null);
const evidenceData = ref<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
} | null>(null);

const statusLabel = computed(
  () => STATUS_OPTIONS.find((option) => option.value === status.value)?.label ?? '',
);

// 证据详情里固定显示「通过 / 打回」：仅待验收且有验收权限时
const canReviewEvidence = computed(
  () =>
    canReview.value &&
    status.value === 'pending' &&
    items.value.some((item) => item.taskId === evidenceTaskId.value),
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canReview.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await getQueue({
      status: status.value,
      page: page.value,
      pageSize,
    });
    items.value = response.items;
    total.value = response.total;
    selectedIds.value = [];
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function handleStatusChange(): void {
  page.value = 1;
  void load();
}

function handlePageChange(value: number): void {
  page.value = value;
  void load();
}

async function executePass(taskId: string): Promise<void> {
  try {
    await passTask(taskId);
    ElMessage.success('已通过 1 项');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function openPassConfirm(taskId: string): Promise<void> {
  const target = items.value.find((item) => item.taskId === taskId) ?? null;
  if (!target) return;
  const confirmed = await confirmAction(
    `确认通过任务 ${target.taskNo} ${target.title} 的验收？`,
    { title: '通过验收', confirmText: '确认通过', cancelText: '取消' },
  );
  if (confirmed) {
    await executePass(target.taskId);
  }
}

async function executeBatchPass(taskIds: string[]): Promise<void> {
  try {
    const result = await batchPass(taskIds);
    ElMessage.success(
      `已通过 ${result.accepted} 项，已排除 ${result.excludedSelf} 项自己的任务`,
    );
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function openBatchConfirm(): Promise<void> {
  if (selectedIds.value.length === 0) return;
  const ids = [...selectedIds.value];
  const confirmed = await confirmAction(
    `确认批量通过已选的 ${ids.length} 项任务？`,
    { title: '批量通过验收', confirmText: '确认通过', cancelText: '取消' },
  );
  if (confirmed) {
    await executeBatchPass(ids);
  }
}

function openReject(taskId: string): void {
  rejectTarget.value =
    items.value.find((item) => item.taskId === taskId) ?? null;
  rejectVisible.value = true;
}

async function confirmReject(reason: string): Promise<void> {
  if (!rejectTarget.value) return;
  try {
    await rejectTask(rejectTarget.value.taskId, reason);
    rejectVisible.value = false;
    ElMessage.success('已驳回 1 项');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function openEvidence(taskId: string): Promise<void> {
  try {
    const task = items.value.find((item) => item.taskId === taskId) ?? null;
    const data = await getEvidence(taskId);
    evidenceData.value = data;
    evidenceTaskId.value = taskId;
    evidenceTask.value = task;
    evidenceVisible.value = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

function closeEvidence(): void {
  evidenceVisible.value = false;
}

function passFromEvidence(): void {
  closeEvidence();
  void openPassConfirm(evidenceTaskId.value);
}

function rejectFromEvidence(): void {
  closeEvidence();
  openReject(evidenceTaskId.value);
}

onMounted(load);
</script>

<template>
  <section class="acceptance-view">
    <header class="acceptance-head">
      <div>
        <h1>验收中心</h1>
        <p class="acceptance-subtitle">审核待验收任务，查看证据并通过或驳回</p>
      </div>
    </header>

    <el-empty
      v-if="!canReview"
      description="没有验收权限，无法访问验收中心"
    />

    <template v-else>
      <div class="acceptance-toolbar">
        <el-select
          v-model="status"
          class="status-select"
          aria-label="验收状态"
          @change="handleStatusChange"
        >
          <el-option
            v-for="option in STATUS_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>

        <el-button
          type="primary"
          :disabled="selectedIds.length === 0"
          @click="openBatchConfirm"
        >
          批量通过{{ selectedIds.length > 0 ? `（${selectedIds.length}）` : '' }}
        </el-button>
      </div>

      <el-skeleton v-if="loading" :rows="5" animated class="acceptance-skeleton" />

      <div v-else-if="error" class="acceptance-state">
        <el-empty :description="error">
          <el-button type="primary" @click="load">重试</el-button>
        </el-empty>
      </div>

      <div v-else-if="items.length === 0" class="acceptance-state">
        <el-empty
          :description="status === 'pending' ? '没有待验收的任务' : `没有${statusLabel}的任务`"
        >
          <p v-if="status === 'pending'" class="state-tip">
            工程师提交验收后会出现在这里
          </p>
        </el-empty>
      </div>

      <template v-else>
        <AcceptanceQueueTable
          :items="items"
          :selected-ids="selectedIds"
          @pass="openPassConfirm"
          @reject="openReject"
          @view-evidence="openEvidence"
          @selection-change="selectedIds = $event"
        />

        <div class="pagination-row">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="prev, pager, next, total"
            @current-change="handlePageChange"
          />
        </div>
      </template>

      <RejectDialog
        :visible="rejectVisible"
        :task-title="rejectTarget?.title ?? ''"
        @confirm="confirmReject"
        @cancel="rejectVisible = false"
      />

      <EvidenceDialog
        v-model:visible="evidenceVisible"
        :evidence="evidenceData"
        :can-review="canReviewEvidence"
        :task="evidenceTask"
        @pass="passFromEvidence"
        @reject="rejectFromEvidence"
      />
    </template>
  </section>
</template>

<style scoped>
.acceptance-view {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.acceptance-head h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.acceptance-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--muted);
}

.acceptance-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.status-select {
  width: 140px;
}

.acceptance-skeleton {
  padding: 12px 0;
}

.acceptance-state {
  padding: 24px 0;
}

.state-tip {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
}
</style>
