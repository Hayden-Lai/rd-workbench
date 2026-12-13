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
import { get, post, ApiError } from '../api/client';

interface TaskAllocApi {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

interface TaskDetailApi {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  owner_name: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  fixed_points: number;
  is_cross_month: boolean;
  category: string;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  month_allocs?: TaskAllocApi[];
  blocked_reason?: string;
  blocked_follow_up_date?: string;
}

const route = useRoute();
const router = useRouter();

const task = ref<TaskDetailApi | null>(null);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const actionError = ref('');
const submitting = ref(false);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.is_cross_month || !current.month_allocs?.length) {
    return null;
  }
  const currentMonth = new Date().toISOString().slice(0, 7);
  const prepaid = current.month_allocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaid_points),
    0,
  );
  const currentAlloc = current.month_allocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.plan_days ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaid_points ?? 0),
    remaining: Math.round((Number(current.fixed_points) - prepaid) * 10) / 10,
  };
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载任务失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await get<TaskDetailApi>(
      `/tasks/${encodeURIComponent(String(route.params.id))}`,
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    loading.value = false;
  }
}

async function runAction(action: () => Promise<unknown>): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  actionError.value = '';
  try {
    await action();
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function updateProgress(): void {
  const input = window.prompt('请输入进度（0-100）', String(task.value?.progress ?? 0));
  if (input === null) return;
  const progress = Number(input);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    actionError.value = '进度需为 0-100 的整数';
    return;
  }
  void runAction(() =>
    post(`/tasks/${task.value?.id}/progress`, { body: { progress } }),
  );
}

function blockTask(): void {
  const reason = window.prompt('请输入阻塞原因');
  if (!reason) return;
  const followUp = window.prompt('请输入跟进日期（YYYY-MM-DD）');
  if (!followUp) return;
  void runAction(() =>
    post(`/tasks/${task.value?.id}/block`, {
      body: { reason, follow_up_date: followUp },
    }),
  );
}

function submitForAcceptance(): void {
  void runAction(() =>
    post(`/tasks/${task.value?.id}/transition`, { body: { to: 'pending' } }),
  );
}

function cancelTask(): void {
  const reason = window.prompt('请输入取消原因');
  if (!reason) return;
  void runAction(() =>
    post(`/tasks/${task.value?.id}/transition`, {
      body: { to: 'cancelled', reason },
    }),
  );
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
        :task-no="task.task_no"
        :status="task.status"
        :priority="task.priority"
        :owner-name="task.owner_name"
        :start-date="task.start_date"
        :due-date="task.due_date"
        :plan-days="Number(task.plan_days)"
        :progress="task.progress"
        :cross-month="crossMonth"
      />

      <StatusActions
        :status="task.status"
        :progress="task.progress"
        @progress="updateProgress"
        @block="blockTask"
        @submit="submitForAcceptance"
        @cancel="cancelTask"
      />

      <p v-if="actionError" class="task-detail-error" role="alert">{{ actionError }}</p>

      <section v-if="task.blocked_reason" class="task-detail-card">
        <h2>阻塞信息</h2>
        <p>{{ task.blocked_reason }}</p>
        <p v-if="task.blocked_follow_up_date" class="task-detail-muted">
          跟进日期：{{ task.blocked_follow_up_date }}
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
</style>
