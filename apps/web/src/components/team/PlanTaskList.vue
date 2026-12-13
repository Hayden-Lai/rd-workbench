<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseError from '../base/BaseError.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
import type { TeamPlanTask } from '../../api/plans';

withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'default',
  todo: 'info',
  active: 'success',
  blocked: 'danger',
  pending: 'warning',
  accepted: 'success',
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
</script>

<template>
  <div class="plan-task-list">
    <BaseLoading v-if="loading" text="任务加载中..." />
    <BaseError v-else-if="error" :description="error" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无计划任务" />
    <div v-else class="plan-table-wrap">
      <table class="plan-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>标题</th>
            <th>负责人</th>
            <th>状态</th>
            <th>计划人天</th>
            <th>截止日期</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td class="task-no">{{ item.taskNo }}</td>
            <td>{{ item.title }}</td>
            <td>{{ item.ownerName }}</td>
            <td>
              <BaseTag :color="STATUS_COLOR[item.status] ?? 'default'" size="sm">
                {{ STATUS_LABEL[item.status] ?? item.status }}
              </BaseTag>
            </td>
            <td>{{ item.planDays }}</td>
            <td>{{ item.dueDate }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.plan-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.plan-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.plan-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.plan-table tr:last-child td {
  border-bottom: 0;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
