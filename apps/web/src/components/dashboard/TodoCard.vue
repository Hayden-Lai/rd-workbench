<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseSkeleton from '../base/BaseSkeleton.vue';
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

const moreHref = computed(() => {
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

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  // 后端返回 UTC 时间，统一按北京时间显示
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total) ? result.total : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <section class="todo-card" data-testid="todo-card">
    <header class="todo-header">
      <div class="todo-header-left">
        <h2 class="todo-title">我待处理</h2>
        <span v-if="acceptanceReview" class="todo-total">共 {{ queueTotal }} 条</span>
      </div>
      <a :href="moreHref" class="todo-more">查看全部</a>
    </header>

    <div v-if="acceptanceReview">
      <BaseSkeleton v-if="loading || queueLoading" :lines="3" />
      <div v-else-if="queueError" class="todo-error" role="alert">
        <span>待验收列表加载失败</span>
        <button type="button" class="todo-retry" @click="loadQueue">重试</button>
      </div>
      <BaseEmpty v-else-if="queueItems.length === 0" :description="emptyDescription">
        <template #actions>
          <a class="todo-action" :href="emptyActionHref">{{ emptyActionText }}</a>
        </template>
      </BaseEmpty>
      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <a
            class="todo-item-link"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </a>
        </li>
      </ul>
    </div>

    <template v-else>
      <BaseSkeleton v-if="loading" :lines="3" />
      <BaseEmpty v-else-if="todoTasks.length === 0" :description="emptyDescription">
        <template #actions>
          <a class="todo-action" :href="emptyActionHref">{{ emptyActionText }}</a>
        </template>
      </BaseEmpty>
      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.todo-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 14px 16px;
  min-width: 0;
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
}

.todo-total {
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  padding: 2px 8px;
  border-radius: 999px;
}

.todo-more {
  font-size: 11.5px;
  color: var(--accent);
  font-weight: 550;
  flex-shrink: 0;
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
  justify-content: space-between;
  gap: 12px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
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
  font-size: 11px;
  color: var(--accent);
  font-weight: 550;
  flex-shrink: 0;
  text-decoration: none;
}

.todo-action {
  font-size: 12px;
  color: var(--accent);
  font-weight: 550;
  text-decoration: none;
}

.todo-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--state-danger);
  font-size: 12px;
  padding: 9px 11px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.todo-retry {
  border: 0;
  background: none;
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.todo-card a:hover,
.todo-more:hover,
.todo-item-link:hover {
  text-decoration: underline;
}

.todo-card a:focus-visible,
.todo-retry:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  text-decoration: none;
}
</style>
