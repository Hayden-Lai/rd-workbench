<script setup lang="ts">
import { computed } from 'vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <article v-for="metric in visibleMetrics" :key="metric.key" class="metric-card">
      <div class="metric-label">{{ metric.label }}</div>
      <div v-if="loading" class="metric-skeleton" aria-label="加载中"></div>
      <div v-else class="metric-value">
        {{ metric.value }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
      </div>
    </article>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 15px 17px;
  min-width: 0;
}

.metric-label {
  font-size: 10.5px;
  color: var(--muted);
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.15;
  font-weight: 550;
  margin-top: 8px;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  margin-left: 3px;
}

.metric-skeleton {
  height: 32px;
  margin-top: 8px;
  border-radius: 6px;
  background: var(--surface-3);
  animation: metric-pulse 1.4s ease-in-out infinite;
}

@keyframes metric-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
