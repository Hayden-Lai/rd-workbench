<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';
import type { SupportTicketStatus } from '../../api/support';

const props = defineProps<{
  status: SupportTicketStatus | string;
}>();

const MAP: Record<string, { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }> = {
  pending_evaluation: { label: '待评估', color: 'default' },
  claimed: { label: '已领取', color: 'info' },
  processing: { label: '处理中', color: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', color: 'warning' },
  pending_review: { label: '待审核', color: 'info' },
  closed: { label: '已关闭', color: 'success' },
  cancelled: { label: '已作废', color: 'danger' },
};

const meta = computed(
  () => MAP[props.status] ?? { label: props.status, color: 'default' as const },
);
</script>

<template>
  <BaseTag :color="meta.color" size="sm">{{ meta.label }}</BaseTag>
</template>
