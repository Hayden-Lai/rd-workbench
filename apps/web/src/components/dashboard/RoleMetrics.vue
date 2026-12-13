<script setup lang="ts">
import { computed } from 'vue';
import BaseStatCard from '../base/BaseStatCard.vue';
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
    <BaseStatCard
      v-for="metric in visibleMetrics"
      :key="metric.key"
      :label="metric.label"
      :value="metric.value"
      :unit="metric.unit"
      :trend="metric.trend ?? 'flat'"
      :loading="loading"
      color="primary"
    />
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
