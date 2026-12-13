<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormTextarea from '../form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import {
  createCycleChangeRequest,
  type CycleChangeRequest,
} from '../../api/cycle-change';

const props = withDefaults(
  defineProps<{
    taskId: string;
    remainingCount?: number;
    visible?: boolean;
  }>(),
  { remainingCount: 3, visible: false },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  submitted: [request: CycleChangeRequest];
}>();

const reason = ref('');
const submitting = ref(false);
const error = ref('');

const length = computed(() => [...reason.value].length);
const tooShort = computed(() => length.value < 20);
const disabled = computed(
  () => tooShort.value || props.remainingCount <= 0 || submitting.value,
);

watch(
  () => props.visible,
  (value) => {
    if (value) {
      reason.value = '';
      error.value = '';
    }
  },
);

function close(): void {
  emit('update:visible', false);
}

async function submit(): Promise<void> {
  if (disabled.value) return;
  submitting.value = true;
  error.value = '';
  try {
    const created = await createCycleChangeRequest(props.taskId, {
      reason: reason.value.trim(),
    });
    emit('submitted', created);
    close();
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : '提交申请失败，请稍后重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="申请周期变更"
    :footer="false"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="cycle-dialog">
      <div class="cycle-dialog-meta">
        <span>剩余次数：{{ remainingCount }}</span>
        <span class="cycle-count" :class="{ 'cycle-count--danger': tooShort }">
          {{ length }}/20
        </span>
      </div>

      <FormTextarea
        v-model="reason"
        label="变更原因"
        :rows="4"
        placeholder="请填写 ≥20 字的变更原因"
      />

      <p v-if="error" class="cycle-error" role="alert">{{ error }}</p>

      <div class="cycle-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="close">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="disabled"
          :loading="submitting"
          @click="submit"
        >
          提交申请
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.cycle-dialog {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.cycle-dialog-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--muted);
}

.cycle-count {
  font-family: var(--font-mono);
}

.cycle-count--danger {
  color: var(--state-danger);
}

.cycle-error {
  padding: 6px 9px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-sm);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 10.5px;
}

.cycle-actions {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
}
</style>
