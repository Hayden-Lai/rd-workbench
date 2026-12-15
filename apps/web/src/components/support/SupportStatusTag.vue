<script setup lang="ts">
import { computed } from 'vue';
import { ElTag } from 'element-plus';
import type { SupportTicketStatus } from '../../api/support';

type BaseColor =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  status: SupportTicketStatus | string;
}>();

const MAP: Record<string, { label: string; color: BaseColor }> = {
  pending_evaluation: { label: '待评估', color: 'default' },
  claimed: { label: '已领取', color: 'info' },
  processing: { label: '处理中', color: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', color: 'warning' },
  pending_review: { label: '待审核', color: 'info' },
  closed: { label: '已关闭', color: 'success' },
  cancelled: { label: '已作废', color: 'danger' },
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  default: 'info',
  primary: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
};

const meta = computed(
  () => MAP[props.status] ?? { label: props.status, color: 'default' as const },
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
