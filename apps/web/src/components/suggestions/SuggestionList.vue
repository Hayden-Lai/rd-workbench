<script setup lang="ts">
import { computed } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import SuggestionCard from './SuggestionCard.vue';
import type { Suggestion } from '../../api/suggestions';

const props = defineProps<{
  suggestions: Suggestion[];
}>();

const emit = defineEmits<{
  acted: [];
}>();

const RANK: Record<string, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

const sorted = computed(() =>
  [...props.suggestions].sort(
    (left, right) => (RANK[left.priority] ?? 9) - (RANK[right.priority] ?? 9),
  ),
);
</script>

<template>
  <div class="suggestion-list">
    <BaseEmpty v-if="suggestions.length === 0" description="暂无工作建议" />
    <SuggestionCard
      v-for="suggestion in sorted"
      :key="suggestion.id"
      :suggestion="suggestion"
      @acted="emit('acted')"
    />
  </div>
</template>

<style scoped>
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
