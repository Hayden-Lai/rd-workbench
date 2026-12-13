<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  feedback: 'normal' | 'attention';
}>();

const label = computed(() => (props.feedback === 'attention' ? '关注' : '正常'));
const tone = computed(() => (props.feedback === 'attention' ? 'attention' : 'normal'));
</script>

<template>
  <span class="feedback-badge" :class="`feedback-badge--${tone}`">
    {{ label }}
  </span>
</template>

<style scoped>
.feedback-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 9px;
  border-radius: var(--radius-pill);
  font-size: 11px;
  font-weight: 550;
}

.feedback-badge--normal {
  background: var(--success-soft);
  border: 1px solid var(--success-border);
  color: var(--state-success);
}

.feedback-badge--attention {
  background: var(--warn-soft);
  border: 1px solid var(--warn-border);
  color: var(--state-warn);
}
</style>
