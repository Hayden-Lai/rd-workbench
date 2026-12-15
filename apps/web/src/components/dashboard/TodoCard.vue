<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const router = useRouter();

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const morePath = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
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

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: '草稿',
    todo: '待开始',
    active: '进行中',
    blocked: '阻塞',
    pending: '待验收',
    accepted: '已验收',
    rejected: '已驳回',
    cancelled: '已取消',
  };
  return labels[status] ?? status;
}

function dotClass(status: string): string {
  const map: Record<string, string> = {
    draft: 'dot--draft',
    todo: 'dot--idle',
    active: 'dot--active',
    blocked: 'dot--blocked',
    pending: 'dot--pending',
    accepted: 'dot--accepted',
    cancelled: 'dot--cancelled',
    rejected: 'dot--danger',
  };
  return map[status] ?? 'dot--idle';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

function goMore(): void {
  void router.push(morePath.value);
}

function goAcceptance(taskId: string): void {
  void router.push(`/acceptance?taskId=${encodeURIComponent(taskId)}`);
}

function goTask(taskId: number): void {
  void router.push(`/tasks/${taskId}`);
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" shadow="never" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <el-tag
            v-if="acceptanceReview"
            size="small"
            type="info"
            class="todo-tag"
          >
            {{ queueTotal }}
          </el-tag>
        </div>
        <el-button link type="primary" class="todo-more" @click="goMore">
          查看全部
        </el-button>
      </div>
    </template>

    <div v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />
      <template v-else-if="queueError">
        <el-alert
          type="error"
          :closable="false"
          show-icon
          class="todo-error"
        >
          <template #title>待验收列表加载失败</template>
        </el-alert>
        <el-button
          size="small"
          text
          type="primary"
          native-type="button"
          class="todo-retry"
          @click="loadQueue"
        >
          重试
        </el-button>
      </template>
      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="item in queueItems"
          :key="item.taskId"
          class="todo-item"
        >
          <span class="dot dot--pending"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.taskNo }} · {{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.ownerName }} · 提交 {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            class="todo-item-link"
            @click="goAcceptance(item.taskId)"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </div>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />
      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="task in todoTasks"
          :key="task.id"
          class="todo-item todo-item--clickable"
          @click="goTask(task.id)"
        >
          <span class="dot" :class="dotClass(task.status)"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </div>
          <span class="todo-status">{{ statusLabel(task.status) }}</span>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 15px;
  font-weight: 600;
}

.todo-tag {
  margin-left: 4px;
}

.todo-more {
  font-size: 12px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item--clickable {
  cursor: pointer;
}

.todo-item--clickable:hover {
  border-color: var(--accent-border);
}

.todo-item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-link {
  flex-shrink: 0;
  font-size: 12px;
}

.todo-status {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--muted);
}

.todo-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.todo-retry {
  margin: 0;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.dot--draft { background: var(--muted); }
.dot--idle { background: var(--muted); }
.dot--active { background: var(--meta); }
.dot--blocked { background: var(--danger); }
.dot--pending { background: var(--warn); }
.dot--accepted { background: var(--success); }
.dot--cancelled { background: var(--faint); }
.dot--danger { background: var(--danger); }
</style>
