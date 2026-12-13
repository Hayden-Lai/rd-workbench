<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import BaseTag from '../base/BaseTag.vue';
import FormTextarea from '../form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import { confirmPlan, objectPlan, type Plan } from '../../api/plans';

const props = withDefaults(
  defineProps<{
    plan: Plan | null;
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const submitting = ref(false);
const modalVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  modalVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="plan-actions">
    <template v-if="plan">
      <BaseTag v-if="!isDraft" color="success">{{ statusLabel }}</BaseTag>
      <template v-else>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </BaseButton>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </BaseButton>
      </template>
    </template>

    <BaseModal v-model:visible="modalVisible" title="提出计划异议" :footer="false">
      <FormTextarea
        v-model="reason"
        label="异议原因"
        :rows="4"
        required
        :error="reasonError"
      />
      <div class="plan-actions-modal-footer">
        <BaseButton type="button" variant="secondary" size="sm" @click="modalVisible = false">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </BaseButton>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-actions-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
