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
  submit: [assigneeId: number];
  cancel: [];
}>();

const assignee = ref('');

const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(
  () => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0,
);

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', assigneeId.value);
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="指派内容需求"
    width="460px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="被指派人用户 ID" required>
        <el-input
          v-model="assignee"
          type="number"
          min="1"
          placeholder="请输入用户 ID"
        />
      </el-form-item>
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认指派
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
