<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';

const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  claim: [];
  process: [];
  submit: [];
  confirm: [];
  reopen: [];
}>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code);

const canClaim = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.claim'),
);

const canProcess = computed(() => {
  if (isSales.value) return false;
  if (props.ticket.status !== 'claimed' && props.ticket.status !== 'processing') {
    return false;
  }
  const isAssignee = props.ticket.assigneeId === props.currentUser.id;
  return isAssignee || hasPerm('support.assign');
});

const evidenceComplete = computed(
  () =>
    Boolean(props.ticket.rootCause?.trim()) &&
    Boolean(props.ticket.action?.trim()) &&
    Boolean(props.ticket.verification?.trim()),
);

const canSubmit = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id,
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed',
);

const withinReopenWindow = computed(() => {
  if (!props.ticket.confirmedAt) return true;
  const confirmed = new Date(props.ticket.confirmedAt).getTime();
  if (Number.isNaN(confirmed)) return true;
  return Date.now() - confirmed <= 7 * 24 * 60 * 60 * 1000;
});

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);
</script>

<template>
  <div class="support-actions">
    <BaseButton
      v-if="canClaim"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('claim')"
    >
      领取
    </BaseButton>

    <BaseButton
      v-if="canProcess"
      type="button"
      variant="secondary"
      size="sm"
      :disabled="loading"
      @click="emit('process')"
    >
      处理
    </BaseButton>

    <BaseButton
      v-if="canSubmit"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading || !evidenceComplete"
      @click="emit('submit')"
    >
      提交验收
    </BaseButton>

    <BaseButton
      v-if="canConfirm"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      @click="emit('confirm')"
    >
      销售确认
    </BaseButton>

    <BaseButton
      v-if="canReopen"
      type="button"
      variant="secondary"
      size="sm"
      :disabled="loading"
      @click="emit('reopen')"
    >
      重开
    </BaseButton>

    <p v-if="canSubmit && !evidenceComplete" class="support-actions-hint">
      需先填写根因、动作、验证三项证据
    </p>
  </div>
</template>

<style scoped>
.support-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.support-actions-hint {
  font-size: 10.5px;
  color: var(--state-warning);
}
</style>
