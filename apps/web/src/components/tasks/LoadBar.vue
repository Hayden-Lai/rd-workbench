<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  loadRate: number;
}>();

const level = computed(() => {
  if (props.loadRate > 110) return 'danger';
  if (props.loadRate > 100) return 'warning';
  return 'success';
});
const width = computed(() => `${Math.min(100, Math.max(0, props.loadRate))}%`);
</script>

<template>
  <div class="load-bar" :class="`load-bar--${level}`">
    <div class="load-bar-head">
      <span class="load-bar-label">负荷率</span>
      <span class="load-bar-value">{{ loadRate.toFixed(1) }}%</span>
    </div>
    <div class="load-bar-track">
      <div class="load-bar-fill" :style="{ width }"></div>
    </div>
    <p v-if="loadRate > 110" class="load-bar-warning" role="alert">
      负荷率超过 110%
    </p>
  </div>
</template>

<style scoped>
.load-bar {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.load-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
}

.load-bar-value {
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.load-bar-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  overflow: hidden;
}

.load-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--state-success);
  transition: width var(--motion) var(--ease);
}

.load-bar--warning .load-bar-fill {
  background: var(--state-warn);
}

.load-bar--danger .load-bar-fill {
  background: var(--state-danger);
}

.load-bar-warning {
  font-size: 10.5px;
  color: var(--state-danger);
}
</style>
