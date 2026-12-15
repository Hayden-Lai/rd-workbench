<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
}>();

type BreakdownRow = {
  key: string;
  label: string;
  value: number;
};

const rows = computed<BreakdownRow[]>(() => [
  { key: 'A', label: 'A 类', value: props.a },
  { key: 'B', label: 'B 类', value: props.b },
  { key: 'C', label: 'C 类', value: props.c },
  { key: 'D', label: 'D 类', value: props.d },
  { key: 'total', label: '总分', value: props.total },
]);

function rowClass({ row }: { row: BreakdownRow }): string {
  return row.key === 'total' ? 'points-total-row' : '';
}
</script>

<template>
  <el-table
    :data="rows"
    size="small"
    :row-class-name="rowClass"
    class="points-breakdown-table"
  >
    <el-table-column prop="label" label="类别" min-width="120" />
    <el-table-column prop="value" label="分值" min-width="120" align="right" />
  </el-table>
</template>

<style scoped>
.points-breakdown-table {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.points-breakdown-table :deep(.points-total-row) {
  background: var(--accent-soft);
}

.points-breakdown-table :deep(.points-total-row) td {
  color: var(--accent);
  font-weight: 600;
}
</style>
