<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';

export interface SupportEvidencePayload {
  rootCause: string;
  action: string;
  verification: string;
}

const TIER_OPTIONS = ['S1', 'S2', 'S2L'] as const;
type SelectableTier = (typeof TIER_OPTIONS)[number];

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
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean];
  claim: [];
  process: [];
  submitEvidence: [evidence: SupportEvidencePayload];
  accept: [];
  close: [];
  confirm: [];
  reopen: [];
}>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const isManagerOrBoss = computed(
  () => roles.value.includes('manager') || roles.value.includes('boss'),
);
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code) ||
  props.currentUser.permissions.includes('*');

function isSelectableTier(value: string): value is SelectableTier {
  return value === 'S1' || value === 'S2' || value === 'S2L';
}

const selectedTier = ref<SelectableTier>('S2');
watch(
  () => props.ticket.tier,
  (tier) => {
    selectedTier.value = isSelectableTier(tier) ? tier : 'S2';
  },
  { immediate: true },
);

const evidence = reactive<SupportEvidencePayload>({
  rootCause: '',
  action: '',
  verification: '',
});

let evidenceTicketId: string | undefined;
watch(
  () => props.ticket.id,
  (id) => {
    if (evidenceTicketId !== id) {
      evidenceTicketId = id;
      evidence.rootCause = '';
      evidence.action = '';
      evidence.verification = '';
    }
  },
  { immediate: true },
);

const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const evidenceComplete = computed(
  () =>
    Boolean(evidence.rootCause.trim()) &&
    Boolean(evidence.action.trim()) &&
    Boolean(evidence.verification.trim()),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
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
    <template v-if="canEvaluate">
      <label class="tier-select">
        <span>档位</span>
        <select v-model="selectedTier" :disabled="loading">
          <option v-for="tier in TIER_OPTIONS" :key="tier" :value="tier">
            {{ tier }}
          </option>
        </select>
      </label>
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('evaluate', selectedTier)"
      >
        评估档位
      </BaseButton>
    </template>

    <template v-if="canApprove">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading"
        :loading="loading"
        @click="emit('approve', true)"
      >
        审批通过
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="loading"
        @click="emit('approve', false)"
      >
        驳回
      </BaseButton>
    </template>

    <BaseButton
      v-if="canClaim"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('claim')"
    >
      认领
    </BaseButton>

    <BaseButton
      v-if="canProcess"
      type="button"
      variant="secondary"
      size="sm"
      :disabled="loading"
      @click="emit('process')"
    >
      开始处理
    </BaseButton>

    <template v-if="canSubmitEvidence">
      <div class="evidence-form">
        <label>
          <span>根因</span>
          <textarea v-model="evidence.rootCause" :disabled="loading"></textarea>
        </label>
        <label>
          <span>处理动作</span>
          <textarea v-model="evidence.action" :disabled="loading"></textarea>
        </label>
        <label>
          <span>验证结果</span>
          <textarea v-model="evidence.verification" :disabled="loading"></textarea>
        </label>
      </div>
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="loading || !evidenceComplete"
        :loading="loading"
        @click="
          emit('submitEvidence', {
            rootCause: evidence.rootCause,
            action: evidence.action,
            verification: evidence.verification,
          })
        "
      >
        提交处理证据
      </BaseButton>
      <p v-if="!evidenceComplete" class="support-actions-hint">
        需先填写根因、处理动作、验证结果三项证据
      </p>
    </template>

    <BaseButton
      v-if="canAccept"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('accept')"
    >
      研发验收
    </BaseButton>

    <BaseButton
      v-if="canClose"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
      @click="emit('close')"
    >
      关闭
    </BaseButton>

    <BaseButton
      v-if="canConfirm"
      type="button"
      variant="primary"
      size="sm"
      :disabled="loading"
      :loading="loading"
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
  flex-basis: 100%;
  margin: 0;
  font-size: 10.5px;
  color: var(--state-warning);
}

.tier-select {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--muted);
}

.tier-select select {
  padding: 4px 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm, 4px);
  background: var(--bg);
  color: var(--fg);
  font: inherit;
  font-size: 11.5px;
}

.evidence-form {
  flex-basis: 100%;
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 2px 0 4px;
}

.evidence-form label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
  color: var(--muted);
}

.evidence-form textarea {
  min-height: 64px;
  resize: vertical;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm, 4px);
  background: var(--bg);
  color: var(--fg);
  font: inherit;
  font-size: 12px;
}

.evidence-form textarea:disabled {
  background: var(--muted-bg, #f5f5f5);
}
</style>
