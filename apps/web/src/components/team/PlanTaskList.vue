<script setup lang="ts">
import type { TeamPlanTask } from '../../api/plans';

withDefaults(
  defineProps<{
    items: TeamPlanTask[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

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

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  const types: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    draft: 'info',
    todo: 'info',
    active: 'success',
    blocked: 'danger',
    pending: 'warning',
    accepted: 'success',
    rejected: 'danger',
    cancelled: 'info',
  };
  return types[status] ?? 'info';
}
</script>

<template>
  <div class="plan-task-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无计划任务" />
    <div v-else class="plan-table-wrap">
      <el-table :data="items" size="small" border>
        <el-table-column prop="taskNo" label="任务编号" width="140">
          <template #default="{ row }">
            <span class="task-no">{{ row.taskNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="ownerName" label="负责人" width="120" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="planDays" label="计划人天" width="100" />
        <el-table-column prop="dueDate" label="截止日期" width="120" />
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.plan-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
