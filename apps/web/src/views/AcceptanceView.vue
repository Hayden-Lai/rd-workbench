<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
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

const { hasPermission } = usePermission();
const canReview = computed(() => hasPermission('acceptance.review'));

const items = ref<AcceptanceQueueItem[]>([]);
const selectedIds = ref<string[]>([]);
const loading = ref(false);
const error = ref('');
const status = ref('pending');
const search = ref('');
const notice = ref('');
const actionError = ref('');

const rejectVisible = ref(false);
const rejectTarget = ref<AcceptanceQueueItem | null>(null);
const evidenceVisible = ref(false);
const evidenceTaskId = ref('');
const evidenceData = ref<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
} | null>(null);

const passConfirmVisible = ref(false);
const passConfirmTarget = ref<AcceptanceQueueItem | null>(null);
const batchConfirmVisible = ref(false);
const pendingBatchIds = ref<string[]>([]);

const visibleItems = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  if (!keyword) return items.value;
  return items.value.filter(
    (item) =>
      item.taskNo.toLowerCase().includes(keyword) ||
      item.title.toLowerCase().includes(keyword),
  );
});

const passConfirmText = computed(() => {
  const target = passConfirmTarget.value;
  return target ? `确认通过任务 ${target.taskNo} ${target.title} 的验收？` : '';
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canReview.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await getQueue({ status: status.value, page: 1, pageSize: 100 });
    items.value = response.items;
    selectedIds.value = [];
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openPassConfirm(taskId: string): void {
  actionError.value = '';
  const target = visibleItems.value.find((item) => item.taskId === taskId) ?? null;
  if (!target) return;
  passConfirmTarget.value = target;
  passConfirmVisible.value = true;
}

async function executePass(taskId: string): Promise<void> {
  actionError.value = '';
  try {
    await passTask(taskId);
    notice.value = '已通过 1 项';
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function confirmPass(): Promise<void> {
  const target = passConfirmTarget.value;
  if (!target) return;
  passConfirmVisible.value = false;
  passConfirmTarget.value = null;
  await executePass(target.taskId);
}

function openBatchConfirm(): void {
  if (selectedIds.value.length === 0) return;
  actionError.value = '';
  pendingBatchIds.value = [...selectedIds.value];
  batchConfirmVisible.value = true;
}

async function executeBatchPass(taskIds: string[]): Promise<void> {
  actionError.value = '';
  try {
    const result = await batchPass(taskIds);
    notice.value = `已通过 ${result.accepted} 项，已排除 ${result.excludedSelf} 项自己的任务`;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function confirmBatchPass(): Promise<void> {
  const taskIds = [...pendingBatchIds.value];
  pendingBatchIds.value = [];
  batchConfirmVisible.value = false;
  if (taskIds.length === 0) return;
  await executeBatchPass(taskIds);
}

function openReject(taskId: string): void {
  rejectTarget.value = visibleItems.value.find((item) => item.taskId === taskId) ?? null;
  rejectVisible.value = true;
}

async function confirmReject(reason: string): Promise<void> {
  if (!rejectTarget.value) return;
  actionError.value = '';
  try {
    await rejectTask(rejectTarget.value.taskId, reason);
    rejectVisible.value = false;
    notice.value = '已驳回 1 项';
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}


// 证据详情里固定显示「通过 / 打回」：仅待验收且有验收权限时
const canReviewEvidence = computed(
  () =>
    canReview.value &&
    status.value === 'pending' &&
    visibleItems.value.some((item) => item.taskId === evidenceTaskId.value),
);
function passFromEvidence(): void {
  evidenceVisible.value = false;
  openPassConfirm(evidenceTaskId.value);
}
function rejectFromEvidence(): void {
  evidenceVisible.value = false;
  openReject(evidenceTaskId.value);
}
async function openEvidence(taskId: string): Promise<void> {
  actionError.value = '';
  try {
    evidenceData.value = await getEvidence(taskId);
    evidenceTaskId.value = taskId;
    evidenceVisible.value = true;
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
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

    <BaseEmpty
      v-if="!canReview"
      description="没有验收权限，无法访问验收中心"
    />

    <template v-else>
      <div class="acceptance-toolbar">
        <label class="acceptance-filter">
          <span>状态</span>
          <select v-model="status" @change="load">
            <option value="pending">待验收</option>
            <option value="accepted">已通过</option>
            <option value="rejected">已驳回</option>
          </select>
        </label>
        <input
          v-model="search"
          class="acceptance-search"
          type="search"
          placeholder="按任务编号或标题搜索"
        />
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="selectedIds.length === 0"
          @click="openBatchConfirm"
        >
          批量通过{{ selectedIds.length > 0 ? `（${selectedIds.length}）` : '' }}
        </BaseButton>
      </div>

      <p v-if="notice" class="acceptance-notice">{{ notice }}</p>
      <p v-if="actionError" class="acceptance-error" role="alert">{{ actionError }}</p>

      <BaseLoading v-if="loading" size="lg" text="验收队列加载中..." />
      <BaseError v-else-if="error" retryable :description="error" @retry="load" />
      <AcceptanceQueueTable
        v-else
        :items="visibleItems"
        :selected-ids="selectedIds"
        @pass="openPassConfirm"
        @reject="openReject"
        @view-evidence="openEvidence"
        @selection-change="selectedIds = $event"
      />
    </template>

    <BaseModal
      v-model:visible="passConfirmVisible"
      title="通过验收"
    >
      <p class="confirm-text">{{ passConfirmText }}</p>
      <template #footer>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          @click="passConfirmVisible = false"
        >
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          @click="confirmPass"
        >
          确认通过
        </BaseButton>
      </template>
    </BaseModal>

    <BaseModal
      v-model:visible="batchConfirmVisible"
      title="批量通过验收"
    >
      <p class="confirm-text">确认批量通过已选的 {{ pendingBatchIds.length }} 项任务？</p>
      <template #footer>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          @click="batchConfirmVisible = false"
        >
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          @click="confirmBatchPass"
        >
          确认通过
        </BaseButton>
      </template>
    </BaseModal>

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
      @pass="passFromEvidence"
      @reject="rejectFromEvidence"
    />
  </section>
</template>

<style scoped>
.acceptance-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.acceptance-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.acceptance-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.acceptance-toolbar {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  flex-wrap: wrap;
}

.acceptance-filter {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.acceptance-filter select,
.acceptance-search {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.acceptance-search {
  min-width: 220px;
}

.acceptance-notice {
  padding: 7px 10px;
  border: 1px solid var(--success-border);
  border-radius: var(--r-md);
  background: var(--success-soft);
  color: var(--state-success);
  font-size: 11px;
}

.acceptance-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.confirm-text {
  font-size: 12.5px;
  line-height: 1.6;
}
</style>
