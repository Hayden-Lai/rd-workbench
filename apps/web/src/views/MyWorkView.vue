<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import LoadBar from '../components/tasks/LoadBar.vue';
import WipHint from '../components/tasks/WipHint.vue';
import PlanActions from '../components/tasks/PlanActions.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import { ApiError } from '../api/client';
import { getMyPlan, type Plan } from '../api/plans';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() => session.roles.includes('boss'));

const month = ref(currentMonth());
const view = ref<'list' | 'board'>('list');
const plan = ref<Plan | null>(null);
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [planData, taskData] = await Promise.all([
      getMyPlan(month.value),
      listTasks({
        month: month.value,
        page: 1,
        pageSize: 20,
        ...(isBoss.value ? {} : { owner: 'me' as const }),
      }),
    ]);
    plan.value = planData;
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;
  try {
    if (type === 'progress') {
      const input = window.prompt('请输入进度（0-100）', String(task.progress));
      if (input === null) return;
      const progress = Number(input);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        actionError.value = '进度需为 0-100 的整数';
        return;
      }
      await updateProgress(String(task.id), progress);
    } else if (type === 'block') {
      const reason = window.prompt('请输入阻塞原因');
      if (!reason) return;
      const followUp = window.prompt('请输入跟进日期（YYYY-MM-DD）');
      if (!followUp) return;
      await blockTask(String(task.id), reason, followUp);
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

function handlePlanError(message: string): void {
  actionError.value = message;
}

watch(month, () => {
  void load();
});

onMounted(load);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>
      <label class="month-picker">
        <span>月份</span>
        <input v-model="month" type="month" />
      </label>
    </header>

    <BaseLoading v-if="loading" size="lg" text="正在加载计划与任务..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!plan" description="暂无月度计划" />

    <template v-else>
      <div class="plan-panel">
        <div class="plan-panel-main">
          <div class="plan-status-row">
            <span class="plan-title">{{ plan.month }} 月度计划</span>
            <PlanActions
              :plan="plan"
              :loading="loading"
              @confirmed="load"
              @objected="load"
              @error="handlePlanError"
            />
          </div>
          <LoadBar :load-rate="plan.load.loadRate" />
          <WipHint :wip="wip" />
        </div>
        <dl class="plan-meta">
          <div>
            <dt>标准容量</dt>
            <dd>{{ plan.load.capacity }} 人天</dd>
          </div>
          <div>
            <dt>已分配</dt>
            <dd>{{ plan.load.plannedDays }} 人天</dd>
          </div>
        </dl>
      </div>

      <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>

      <div class="task-panel">
        <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>
        <Tabs v-model="view" :tabs="tabs" />
        <TaskList
          v-if="view === 'list'"
          :tasks="tasks"
          :loading="loading"
          @action="handleAction"
        />
        <TaskBoard v-else :tasks="tasks" />
      </div>
    </template>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.month-picker {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}

.month-picker input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.plan-panel {
  display: flex;
  gap: 18px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 13px 15px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-panel-main {
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex: 1;
  min-width: 0;
}

.plan-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.plan-title {
  font-size: 13px;
  font-weight: 600;
}

.plan-meta {
  display: flex;
  gap: 22px;
  margin: 0;
}

.plan-meta dt {
  font-size: 10px;
  color: var(--muted);
}

.plan-meta dd {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: 15px;
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
