<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const MIN_REJECT_REASON_LENGTH = 5;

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
const errorText = computed(() => {
  if (trimmed.value.length === 0) return '驳回原因不能为空';
  if (trimmed.value.length < MIN_REJECT_REASON_LENGTH) {
    return `驳回原因至少 ${MIN_REJECT_REASON_LENGTH} 字`;
  }
  return '';
});
const invalid = computed(() => errorText.value !== '');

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

function handleVisibleChange(value: boolean): void {
  if (!value) {
    emit('cancel');
  }
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    title="驳回验收"
    width="480px"
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
  >
    <div class="reject-dialog">
      <p v-if="taskTitle" class="reject-task">任务：{{ taskTitle }}</p>

      <el-form label-position="top">
        <el-form-item label="驳回原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请填写驳回原因"
          />
          <p v-if="errorText" class="reject-error">{{ errorText }}</p>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="danger" :disabled="invalid" @click="confirm">
        确认驳回
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.reject-dialog {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.reject-task {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.reject-error {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--danger);
}
</style>
