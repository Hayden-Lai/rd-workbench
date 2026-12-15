<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const router = useRouter();

const emptyDescription = computed(() =>
  props.role === 'sales_ops' ? '暂无支持单或内容需求' : '暂无本月任务',
);

const emptyActionPath = computed(() =>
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

function statusTagType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  return 'info';
}

function goTask(row: TaskSummary): void {
  void router.push(`/tasks/${row.id}`);
}

function goEmpty(): void {
  void router.push(emptyActionPath.value);
}
</script>

<template>
  <el-card class="task-list-card" shadow="never" data-testid="task-list-card">
    <template #header>本月任务</template>

    <el-skeleton v-if="loading" :rows="3" animated />
    <el-empty v-else-if="tasks.length === 0" :description="emptyDescription">
      <el-button link type="primary" @click="goEmpty">
        {{ emptyActionText }}
      </el-button>
    </el-empty>
    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="goTask"
    >
      <el-table-column label="任务" min-width="220">
        <template #default="{ row }">
          <span class="task-no">{{ row.taskNo }}</span>
          <span class="task-title">{{ row.title }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" width="110" />
      <el-table-column label="优先级" width="90">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">
            {{ PRIORITY_LABEL[row.priority] ?? row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusTagType(row.status)">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.task-table {
  width: 100%;
}

.task-table :deep(.el-table__row) {
  cursor: pointer;
}

.task-no {
  margin-right: 8px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.task-title {
  color: var(--fg);
}
</style>
