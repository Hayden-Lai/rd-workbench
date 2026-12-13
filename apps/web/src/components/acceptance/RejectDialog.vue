<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormTextarea from '../form/FormTextarea.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    taskTitle?: string;
  }>(),
  { visible: false, taskTitle: '' },
);

const emit = defineEmits<{
  confirm: [reason: string];
  cancel: [];
}>();

const reason = ref('');

const trimmed = computed(() => reason.value.trim());
const invalid = computed(() => trimmed.value.length === 0);

watch(
  () => props.visible,
  (value) => {
    if (value) {
      reason.value = '';
    }
  },
);

function confirm(): void {
  if (invalid.value) return;
  emit('confirm', trimmed.value);
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="驳回验收"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="reject-dialog">
      <p v-if="taskTitle" class="reject-task">任务：{{ taskTitle }}</p>
      <FormTextarea v-model="reason" label="驳回原因" :rows="4" required />
      <p v-if="invalid" class="reject-error">驳回原因不能为空</p>
      <div class="reject-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="danger"
          size="sm"
          :disabled="invalid"
          @click="confirm"
        >
          确认驳回
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.reject-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reject-task {
  font-size: 11px;
  color: var(--muted);
}

.reject-error {
  font-size: 10.5px;
  color: var(--state-danger);
}

.reject-actions {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
}
</style>
