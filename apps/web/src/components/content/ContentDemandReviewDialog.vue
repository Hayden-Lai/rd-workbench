<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormTextarea from '../form/FormTextarea.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [input: { result: 'approve' | 'reject'; reason: string }];
  cancel: [];
}>();

const result = ref<'approve' | 'reject'>('approve');
const reason = ref('');

const reasonMissing = computed(
  () => result.value === 'reject' && reason.value.trim().length === 0,
);

function submit(): void {
  if (reasonMissing.value || props.submitting) return;
  emit('submit', { result: result.value, reason: reason.value.trim() });
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="评估内容需求"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="review-dialog">
      <label class="native-label">
        <span>评估结果</span>
        <select v-model="result">
          <option value="approve">通过</option>
          <option value="reject">驳回</option>
        </select>
      </label>
      <FormTextarea v-model="reason" label="理由" :rows="3" />
      <p v-if="reasonMissing" class="field-error">驳回时理由必填</p>
      <div class="dialog-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="reasonMissing || submitting"
          :loading="submitting"
          @click="submit"
        >
          确认
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.review-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.field-error {
  font-size: 10px;
  color: var(--state-danger);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
