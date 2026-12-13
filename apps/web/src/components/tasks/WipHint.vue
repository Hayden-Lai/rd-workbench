<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  wip: number;
}>();

const message = computed(() => {
  if (props.wip > 3) {
    return '当前进行中任务超过 3 项，需确认';
  }
  if (props.wip > 2) {
    return '当前进行中任务超过 2 项，请关注';
  }
  return '';
});
</script>

<template>
  <p v-if="message" class="wip-hint" :class="{ 'wip-hint--strong': wip > 3 }" role="alert">
    {{ message }}
  </p>
</template>

<style scoped>
.wip-hint {
  padding: 7px 10px;
  border: 1px solid var(--warn-border);
  border-radius: var(--r-md);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.wip-hint--strong {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}
</style>
