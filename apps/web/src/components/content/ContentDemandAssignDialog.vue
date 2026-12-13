<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormInput from '../form/FormInput.vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [assigneeId: number];
  cancel: [];
}>();

const assignee = ref('');

const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(
  () => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0,
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', assigneeId.value);
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="指派内容需求"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <div class="assign-dialog">
      <FormInput
        v-model="assignee"
        label="被指派人用户 ID"
        type="number"
        required
      />
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
      <div class="dialog-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="invalid || submitting"
          :loading="submitting"
          @click="submit"
        >
          确认指派
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.assign-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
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
