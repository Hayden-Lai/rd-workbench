<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
import type { Task } from '../../api/tasks';

withDefaults(
  defineProps<{
    tasks: Task[];
    loading?: boolean;
    emptyText?: string;
  }>(),
  { loading: false, emptyText: '暂无任务' },
);

const emit = defineEmits<{
  action: [payload: { type: 'progress' | 'block' | 'unblock' | 'submit'; task: Task }];
}>();

const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'default',
  todo: 'info',
  active: 'success',
  blocked: 'danger',
  pending: 'warning',
  accepted: 'primary',
  rejected: 'danger',
  cancelled: 'default',
};

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

function canProgress(task: Task): boolean {
  return task.status === 'active' || task.status === 'blocked';
}

function canBlock(task: Task): boolean {
  return task.status === 'active';
}

function canUnblock(task: Task): boolean {
  return task.status === 'blocked';
}

function canSubmit(task: Task): boolean {
  return task.status === 'active';
}
</script>

<template>
  <div class="task-list">
    <BaseLoading v-if="loading" text="任务加载中..." />
    <BaseEmpty v-else-if="tasks.length === 0" :description="emptyText" />
    <div v-else class="task-list-table-wrap">
      <table class="task-list-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>标题</th>
            <th>状态</th>
            <th>优先级</th>
            <th>截止日期</th>
            <th>进度</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="task in tasks" :key="task.id" :data-task-id="task.id">
            <td class="task-no">{{ task.taskNo }}</td>
            <td class="task-title">
              <RouterLink :to="`/tasks/${task.id}`" class="task-link">
                {{ task.title }}
              </RouterLink>
            </td>
            <td>
              <BaseTag :color="STATUS_COLOR[task.status] ?? 'default'" size="sm">
                {{ STATUS_LABEL[task.status] ?? task.status }}
              </BaseTag>
            </td>
            <td>{{ task.priority }}</td>
            <td>{{ task.dueDate }}</td>
            <td>{{ task.progress }}%</td>
            <td class="task-actions">
              <button
                v-if="canProgress(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'progress', task })"
              >
                更新进度
              </button>
              <button
                v-if="canBlock(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'block', task })"
              >
                阻塞
              </button>
              <button
                v-if="canUnblock(task)"
                type="button"
                class="mini-btn"
                @click="emit('action', { type: 'unblock', task })"
              >
                解除阻塞
              </button>
              <button
                v-if="canSubmit(task)"
                type="button"
                class="mini-btn mini-btn--primary"
                @click="emit('action', { type: 'submit', task })"
              >
                提交验收
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.task-list-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-list-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.task-list-table th {
  padding: 9px 11px;
  text-align: left;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.task-list-table td {
  padding: 9px 11px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
  vertical-align: middle;
}

.task-list-table tr:last-child td {
  border-bottom: 0;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.task-title {
  min-width: 180px;
}

.task-link {
  color: var(--fg);
  font-weight: 550;
}

.task-link:hover {
  color: var(--accent);
}

.task-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.mini-btn {
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 10.5px;
}

.mini-btn:hover {
  border-color: var(--accent-border);
  color: var(--accent);
}

.mini-btn--primary {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
}
</style>
