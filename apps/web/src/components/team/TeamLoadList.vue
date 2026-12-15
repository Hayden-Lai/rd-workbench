<script setup lang="ts">
import type { TeamLoad } from '../../api/dashboard';

withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);

function loadRateClassName({
  row,
  column,
}: {
  row: TeamLoad;
  column: { property?: string };
}): string {
  return row.loadRate > 110 && column.property === 'loadRate'
    ? 'text-danger'
    : '';
}
</script>

<template>
  <div class="team-load-list">
    <el-skeleton v-if="loading" :rows="4" animated />
    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-empty v-else-if="items.length === 0" description="暂无成员负荷数据" />
    <div v-else class="team-table-wrap">
      <el-table
        :data="items"
        size="small"
        border
        :cell-class-name="loadRateClassName"
      >
        <el-table-column prop="userName" label="姓名" width="120" />
        <el-table-column prop="orgUnit" label="组别" width="120" />
        <el-table-column prop="capacity" label="可用容量" width="100" />
        <el-table-column prop="plannedDays" label="已分配人天" width="110" />
        <el-table-column prop="loadRate" label="负荷率" width="100">
          <template #default="{ row }">
            {{ row.loadRate }}%
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.team-table-wrap {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

:global(.text-danger) {
  color: var(--state-danger);
  font-weight: 600;
}
</style>
