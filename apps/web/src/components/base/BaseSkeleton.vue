<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    lines?: number;
  }>(),
  {
    lines: 1,
  },
);

const rows = computed(() => Array.from({ length: Math.max(1, props.lines) }, (_, index) => index));
</script>

<template>
  <div class="base-skeleton" role="status" aria-label="加载中">
    <span v-for="row in rows" :key="row" class="base-skeleton__line"></span>
  </div>
</template>

<style scoped>
.base-skeleton {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 8px;
}

.base-skeleton__line {
  display: block;
  height: 14px;
  border-radius: 6px;
  background: var(--surface-3);
  animation: base-skeleton-pulse 1.4s ease-in-out infinite;
}

@keyframes base-skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
</style>
