<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

const props = defineProps<{
  tier: string;
}>();

const MAP: Record<string, { label: string; color: 'danger' | 'warning' | 'primary' | 'info' }> = {
  S1: { label: 'S1', color: 'danger' },
  S2: { label: 'S2', color: 'warning' },
  S2L: { label: 'S2L', color: 'primary' },
  PROJECT: { label: '项目支持', color: 'info' },
};

const meta = computed(
  () => MAP[props.tier] ?? { label: props.tier, color: 'info' as const },
);
</script>

<template>
  <BaseTag :color="meta.color" size="sm">{{ meta.label }}</BaseTag>
</template>
