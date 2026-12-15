<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from '../base/BaseCard.vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseSkeleton from '../base/BaseSkeleton.vue';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const emptyDescription = computed(() =>
  props.role === 'sales_ops' ? '暂无支持单或内容需求' : '暂无本月任务',
);

const emptyActionHref = computed(() =>
  props.role === 'sales_ops' ? '/support' : '/my-work',
);

const emptyActionText = computed(() =>
  props.role === 'sales_ops' ? '去支持中心' : '去我的计划与任务',
);

const PRIORITY_LABEL: Record<string, string> = {
  P0: 'P0',
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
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
</script>

<template>
  <BaseCard title="本月任务" data-testid="task-list-card">
    <BaseSkeleton v-if="loading" :lines="3" />
    <BaseEmpty v-else-if="tasks.length === 0" :description="emptyDescription">
      <template #actions>
        <a class="task-empty-action" :href="emptyActionHref">{{ emptyActionText }}</a>
      </template>
    </BaseEmpty>
    <ul v-else class="task-list">
      <li v-for="task in tasks" :key="task.id" class="task-item">
        <div class="task-main">
          <span class="task-title">{{ task.title }}</span>
          <span class="task-meta">
            {{ task.ownerName }} · 截止 {{ task.dueDate }}
          </span>
        </div>
        <div class="task-tags">
          <span class="tag tag-priority">{{ PRIORITY_LABEL[task.priority] ?? task.priority }}</span>
          <span class="tag">{{ STATUS_LABEL[task.status] ?? task.status }}</span>
        </div>
      </li>
    </ul>
  </BaseCard>
</template>

<style scoped>
.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.task-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.task-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-meta {
  font-size: 10.5px;
  color: var(--muted);
}

.task-tags {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.tag {
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  padding: 1px 6px;
  font-size: 10px;
  color: var(--muted);
}

.tag-priority {
  color: var(--accent);
  border-color: var(--accent-border);
}

.task-empty-action {
  font-size: 12px;
  color: var(--accent);
  font-weight: 550;
  text-decoration: none;
}

.task-empty-action:hover {
  text-decoration: underline;
}

.task-empty-action:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  text-decoration: none;
}
</style>
