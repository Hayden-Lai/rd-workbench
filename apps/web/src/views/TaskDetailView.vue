<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import TaskHeader, {
  type CrossMonthSummary,
} from '../components/tasks/TaskHeader.vue';
import StatusActions from '../components/tasks/StatusActions.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const actionError = ref('');
const submitting = ref(false);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return current != null && currentUserId.value != null && current.ownerId === currentUserId.value;
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);

/** 证据提交区：只有进行中或阻塞且为负责人时显示表单与列表。 */
const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

/** 提交后等其他状态：仅显示证据版本列表，不显示提交表单。 */
const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

async function runAction(action: () => Promise<unknown>): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  actionError.value = '';
  try {
    await action();
  } catch (cause) {
    actionError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
  await load();
}

function onStartTask(): void {
  const current = task.value;
  if (!current) return;
  void runAction(async () => {
    if (current.status === 'draft') {
      await transitionTask(String(current.id), 'todo');
      await transitionTask(String(current.id), 'active');
    } else if (current.status === 'todo') {
      await transitionTask(String(current.id), 'active');
    }
  });
}

function onUpdateProgress(): void {
  const input = window.prompt('请输入进度（0-100）', String(task.value?.progress ?? 0));
  if (input === null) return;
  const progress = Number(input);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    actionError.value = '进度需为 0-100 的整数';
    return;
  }
  void runAction(() =>
    updateProgressApi(String(task.value?.id), progress),
  );
}

function onBlockTask(): void {
  const reason = window.prompt('请输入阻塞原因');
  if (!reason) return;
  const followUp = window.prompt('请输入跟进日期（YYYY-MM-DD）');
  if (!followUp) return;
  void runAction(() =>
    blockTaskApi(String(task.value?.id), reason, followUp),
  );
}

function onCancelTask(): void {
  const reason = window.prompt('请输入取消原因');
  if (!reason) return;
  void runAction(() =>
    transitionTask(String(task.value?.id), 'cancelled', reason),
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  actionError.value = '';
  await load();
}

onMounted(load);
</script>

<template>
  <section class="task-detail">
    <nav class="task-detail-breadcrumb">
      <RouterLink to="/dashboard">工作台</RouterLink>
      <span>/</span>
      <RouterLink to="/my-work">我的计划与任务</RouterLink>
      <span>/</span>
      <span>任务详情</span>
    </nav>

    <BaseLoading v-if="loading" size="lg" text="任务加载中..." />
    <BaseEmpty v-else-if="notFound" description="任务不存在" />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />

    <template v-else-if="task">
      <TaskHeader
        :title="task.title"
        :task-no="task.taskNo"
        :status="task.status"
        :priority="task.priority"
        :owner-name="task.ownerName"
        :start-date="task.startDate"
        :due-date="task.dueDate"
        :plan-days="Number(task.planDays)"
        :progress="task.progress"
        :cross-month="crossMonth"
      />

      <StatusActions
        :status="task.status"
        :progress="task.progress"
        @start="onStartTask"
        @progress="onUpdateProgress"
        @block="onBlockTask"
        @cancel="onCancelTask"
      />

      <p v-if="actionError" class="task-detail-error" role="alert">{{ actionError }}</p>

      <EvidencePanel
        v-if="showEvidencePanel"
        :task-id="String(task.id)"
        :evidence="evidence"
        :can-submit="canSubmitEvidence"
        @submitted="onEvidenceSubmitted"
      />

      <section v-else-if="showEvidenceListOnly" class="task-detail-card">
        <h2>证据与验收</h2>
        <BaseEmpty v-if="evidence.length === 0" description="暂未提交证据" />
        <ul v-else class="evidence-list">
          <li v-for="item in evidence" :key="item.id">
            <div class="evidence-version">
              V{{ item.version }}
              <span v-if="item.isLate" class="evidence-late">迟交</span>
            </div>
            <p class="evidence-time">{{ item.submittedAt }}</p>
            <p class="evidence-text">{{ item.text }}</p>
          </li>
        </ul>
      </section>

      <section v-if="task.blockedReason" class="task-detail-card">
        <h2>阻塞信息</h2>
        <p>{{ task.blockedReason }}</p>
        <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
          跟进日期：{{ task.blockedFollowUpDate }}
        </p>
      </section>

      <section v-if="task.dod && task.dod.length > 0" class="task-detail-card">
        <h2>DoD 验收标准</h2>
        <ul class="task-dod-list">
          <li v-for="(item, index) in task.dod" :key="index">
            <strong>{{ item.name }}</strong>
            <p>验收标准：{{ item.criteria }}</p>
            <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
          </li>
        </ul>
      </section>

      <button type="button" class="task-detail-back" @click="router.back()">返回</button>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.task-detail-breadcrumb {
  display: flex;
  gap: 5px;
  font-size: 10.5px;
  color: var(--muted);
}

.task-detail-breadcrumb a {
  color: var(--muted);
}

.task-detail-breadcrumb a:hover {
  color: var(--accent);
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-back {
  align-self: flex-start;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}
</style>
