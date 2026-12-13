<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
}>();

const items = computed(() => [
  { key: 'A', label: 'A 类', value: props.a },
  { key: 'B', label: 'B 类', value: props.b },
  { key: 'C', label: 'C 类', value: props.c },
  { key: 'D', label: 'D 类', value: props.d },
]);

const totalText = computed(() => Number(props.total.toFixed(2)));
</script>

<template>
  <section class="points-breakdown">
    <div v-for="item in items" :key="item.key" class="breakdown-item">
      <span class="breakdown-label">{{ item.label }}</span>
      <span class="breakdown-value">{{ item.value }}</span>
    </div>
    <div class="breakdown-item breakdown-total">
      <span class="breakdown-label">总分</span>
      <span class="breakdown-value">{{ totalText }}</span>
    </div>
  </section>
</template>

<style scoped>
.points-breakdown {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 9px;
}

.breakdown-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.breakdown-label {
  font-size: 10px;
  color: var(--muted);
}

.breakdown-value {
  font-family: var(--font-display);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.breakdown-total {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.breakdown-total .breakdown-value {
  color: var(--accent);
}
</style>
