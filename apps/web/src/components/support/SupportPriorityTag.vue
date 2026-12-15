<script setup lang="ts">
import { computed } from 'vue';
import { ElTag } from 'element-plus';

type BaseColor = 'danger' | 'warning' | 'primary' | 'default';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  priority: string;
}>();

const COLOR: Record<string, BaseColor> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'default',
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  danger: 'danger',
  warning: 'warning',
  primary: 'primary',
  default: 'info',
};

const color = computed(() => COLOR[props.priority] ?? 'default');
const elType = computed(() => COLOR_TO_EL_TYPE[color.value]);
const legacyClass = computed(() => `tag-${color.value}`);
</script>

<template>
  <ElTag
    :type="elType"
    size="small"
    effect="light"
    :class="['tag', legacyClass]"
  >
    {{ priority }}
  </ElTag>
</template>
