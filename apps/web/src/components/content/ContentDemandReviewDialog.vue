<script setup lang="ts">
import { computed, ref } from 'vue';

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

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (reasonMissing.value || props.submitting) return;
  emit('submit', { result: result.value, reason: reason.value.trim() });
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="评估内容需求"
    width="480px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="评估结果" required>
        <el-select v-model="result" style="width: 100%">
          <el-option label="通过" value="approve" />
          <el-option label="驳回" value="reject" />
        </el-select>
      </el-form-item>

      <el-form-item label="理由">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="驳回时理由必填"
        />
      </el-form-item>
      <p v-if="reasonMissing" class="field-error">驳回时理由必填</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="reasonMissing || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.field-error {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--state-danger);
}
</style>
