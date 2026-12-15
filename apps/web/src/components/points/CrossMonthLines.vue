<script setup lang="ts">
import type { CrossMonthItem } from '../../api/points';

defineProps<{
  items: CrossMonthItem[];
}>();

function formatPoints(value: number): number {
  return Number(Number(value).toFixed(2));
}
</script>

<template>
  <el-table
    :data="items"
    size="small"
    empty-text="暂无跨月任务"
    class="cross-table"
  >
    <el-table-column prop="taskNo" label="任务编号" min-width="110" />
    <el-table-column prop="title" label="任务标题" min-width="160" />
    <el-table-column prop="month" label="月份" min-width="90" />
    <el-table-column label="预分" min-width="90" align="right">
      <template #default="{ row }">
        {{ formatPoints(row.prepaidPoints) }}
      </template>
    </el-table-column>
    <el-table-column label="尾款" min-width="90" align="right">
      <template #default="{ row }">
        {{ formatPoints(row.tailPoints) }}
      </template>
    </el-table-column>
    <el-table-column label="状态" min-width="90">
      <template #default="{ row }">
        <el-tag
          :type="row.settled ? 'success' : 'info'"
          effect="light"
          round
        >
          {{ row.settled ? '已结算' : '待结算' }}
        </el-tag>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.cross-table {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.cross-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
}
</style>
