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

const items = computed(() => [
  { key: 'rate', label: 'A 完成率', text: format(props.aRate) },
  { key: 'share', label: 'A 占比', text: format(props.aShare) },
]);
</script>

<template>
  <div class="points-rate">
    <el-card
      v-for="item in items"
      :key="item.key"
      shadow="never"
      class="rate-card"
    >
      <div class="rate-item">
        <span class="rate-label">{{ item.label }}</span>
        <span class="rate-value">{{ item.text }}</span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.points-rate {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.rate-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.rate-card :deep(.el-card__body) {
  padding: 10px 12px;
}

.rate-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rate-label {
  font-size: var(--text-xs);
  color: var(--muted);
}

.rate-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}
</style>
