<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  grade?: string;
}>();

const rows = computed(() => [
  { label: 'KPI 原始分', value: props.kpiRaw },
  { label: 'KPI 封顶分', value: props.kpiCapped },
  { label: 'KPI 结算分', value: props.kpiScore },
]);
</script>

<template>
  <el-card shadow="never" class="kpi-card">
    <div class="kpi-grid">
      <div v-for="row in rows" :key="row.label" class="kpi-item">
        <span class="kpi-label">{{ row.label }}</span>
        <span class="kpi-value">{{ row.value }}</span>
      </div>
      <div class="kpi-item kpi-item--grade">
        <span class="kpi-label">等级</span>
        <span class="kpi-value">{{ grade ?? '—' }}</span>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.kpi-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.kpi-card :deep(.el-card__body) {
  padding: 10px 12px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.kpi-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.kpi-label {
  font-size: var(--text-xs);
  color: var(--muted);
}

.kpi-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.kpi-item--grade {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.kpi-item--grade .kpi-value {
  color: var(--accent);
}
</style>
