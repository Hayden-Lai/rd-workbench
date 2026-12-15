<script setup lang="ts">
import { computed, ref } from 'vue';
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

const statusTagType = computed(() =>
  props.plan?.status === 'confirmed' ? 'success' : 'info',
);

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
      <el-tag v-if="!isDraft" :type="statusTagType" size="small">
        {{ statusLabel }}
      </el-tag>
      <template v-else>
        <el-button
          type="primary"
          size="small"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </el-button>
        <el-button
          size="small"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </el-button>
      </template>
    </template>

    <el-dialog v-model="modalVisible" title="提出计划异议" width="480px">
      <el-form label-position="top">
        <el-form-item label="异议原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请输入异议原因"
            @input="reasonError = ''"
          />
          <p v-if="reasonError" class="plan-actions-error">
            {{ reasonError }}
          </p>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-actions-error {
  margin-top: 4px;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.4;
}
</style>
