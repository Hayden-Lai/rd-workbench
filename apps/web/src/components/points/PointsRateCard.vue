<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  aRate: number | null | undefined;
  aShare: number | null | undefined;
}>();

function format(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${value.toFixed(1)}%`;
}

const rateText = computed(() => format(props.aRate));
const shareText = computed(() => format(props.aShare));
</script>

<template>
  <section class="points-rate">
    <div class="rate-item">
      <span class="rate-label">A 完成率</span>
      <span class="rate-value">{{ rateText }}</span>
    </div>
    <div class="rate-item">
      <span class="rate-label">A 占比</span>
      <span class="rate-value">{{ shareText }}</span>
    </div>
  </section>
</template>

<style scoped>
.points-rate {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.rate-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.rate-label {
  font-size: 10px;
  color: var(--muted);
}

.rate-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
</style>
