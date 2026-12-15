<script setup lang="ts">
import { computed } from 'vue';
import { ElTag } from 'element-plus';

type BaseColor = 'danger' | 'warning' | 'primary' | 'info';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  tier: string;
}>();

const MAP: Record<string, { label: string; color: BaseColor }> = {
  S1: { label: 'S1', color: 'danger' },
  S2: { label: 'S2', color: 'warning' },
  S2L: { label: 'S2L', color: 'primary' },
  PROJECT: { label: '项目支持', color: 'info' },
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  danger: 'danger',
  warning: 'warning',
  primary: 'primary',
  info: 'info',
};

const meta = computed(
  () => MAP[props.tier] ?? { label: props.tier, color: 'info' as const },
);

const elType = computed(() => COLOR_TO_EL_TYPE[meta.value.color]);
const legacyClass = computed(() => `tag-${meta.value.color}`);
</script>

<template>
  <ElTag
    :type="elType"
    size="small"
    effect="light"
    :class="['tag', legacyClass]"
  >
    {{ meta.label }}
  </ElTag>
</template>
