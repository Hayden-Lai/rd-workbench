<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

const props = defineProps<{
  priority: string;
}>();

const COLOR: Record<string, 'danger' | 'warning' | 'primary' | 'default'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'default',
};

const color = computed(() => COLOR[props.priority] ?? 'default');
</script>

<template>
  <BaseTag :color="color" size="sm">{{ priority }}</BaseTag>
</template>
