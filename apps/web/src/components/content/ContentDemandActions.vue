<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import type { ContentDemand } from '../../api/content';

const props = defineProps<{
  demand: ContentDemand;
  currentUserId: number;
  permissions: string[];
}>();

const emit = defineEmits<{
  review: [];
  assign: [];
  claim: [];
  withdraw: [];
  confirmPublish: [];
  delete: [];
}>();

const has = (code: string): boolean => props.permissions.includes(code);
const isSubmitter = computed(
  () => props.demand.submitterId === props.currentUserId,
);

const canReview = computed(
  () =>
    has('content.request.review') &&
    !isSubmitter.value &&
    props.demand.status === 'submitted',
);
const canAssign = computed(
  () => has('content.request.assign') && props.demand.status === 'pooled',
);
const canClaim = computed(
  () => has('content.request.claim') && props.demand.status === 'pooled',
);
const canWithdraw = computed(
  () => isSubmitter.value && props.demand.status === 'submitted',
);
const canConfirmPublish = computed(
  () => isSubmitter.value && props.demand.status === 'published',
);
const canDelete = computed(
  () =>
    has('content.request.delete') &&
    (props.demand.status === 'submitted' ||
      props.demand.status === 'withdrawn'),
);
</script>

<template>
  <div class="content-actions">
    <BaseButton
      v-if="canReview"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('review')"
    >
      评估
    </BaseButton>
    <BaseButton
      v-if="canAssign"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('assign')"
    >
      指派
    </BaseButton>
    <BaseButton
      v-if="canClaim"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('claim')"
    >
      认领
    </BaseButton>
    <BaseButton
      v-if="canWithdraw"
      type="button"
      variant="secondary"
      size="sm"
      @click="emit('withdraw')"
    >
      撤回
    </BaseButton>
    <BaseButton
      v-if="canConfirmPublish"
      type="button"
      variant="primary"
      size="sm"
      @click="emit('confirmPublish')"
    >
      确认发布
    </BaseButton>
    <BaseButton
      v-if="canDelete"
      type="button"
      variant="danger"
      size="sm"
      @click="emit('delete')"
    >
      删除
    </BaseButton>
  </div>
</template>

<style scoped>
.content-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
</style>
