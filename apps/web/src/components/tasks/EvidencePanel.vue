<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import FormTextarea from '../form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import { submitEvidence, type Evidence } from '../../api/evidence';

const MIN_EVIDENCE_CHARS = 50;

const props = withDefaults(
  defineProps<{
    taskId: string;
    evidence?: Evidence[];
    canSubmit?: boolean;
  }>(),
  { evidence: () => [], canSubmit: false },
);

const emit = defineEmits<{
  submitted: [evidence: Evidence];
}>();

const text = ref('');
const submitting = ref(false);
const error = ref('');

const length = computed(() => [...text.value].length);
const tooShort = computed(() => length.value < MIN_EVIDENCE_CHARS);
const disabled = computed(() => tooShort.value || !props.canSubmit || submitting.value);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '提交证据失败，请稍后重试';
}

async function submit(): Promise<void> {
  if (disabled.value) return;
  submitting.value = true;
  error.value = '';
  try {
    const created = await submitEvidence(props.taskId, { text: text.value });
    text.value = '';
    emit('submitted', created);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="evidence-panel">
    <header class="evidence-head">
      <h2>证据与验收</h2>
      <span class="evidence-count" :class="{ 'evidence-count--danger': tooShort }">
        {{ length }}/{{ MIN_EVIDENCE_CHARS }}
      </span>
    </header>

    <template v-if="canSubmit">
      <FormTextarea
        v-model="text"
        label="证据说明"
        :rows="4"
        placeholder="请填写 ≥50 字的证据说明"
      />

      <p v-if="error" class="evidence-error" role="alert">{{ error }}</p>

      <div class="evidence-actions">
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :disabled="disabled"
          :loading="submitting"
          @click="submit"
        >
          提交证据
        </BaseButton>
      </div>
    </template>

    <BaseEmpty v-if="evidence.length === 0" description="暂未提交证据" />
    <ul v-else class="evidence-list">
      <li v-for="item in evidence" :key="item.id">
        <div class="evidence-version">
          V{{ item.version }}
          <span v-if="item.isLate" class="evidence-late">迟交</span>
        </div>
        <p class="evidence-time">{{ item.submittedAt }}</p>
        <p class="evidence-text">{{ item.text }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.evidence-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.evidence-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.evidence-head h2 {
  font-size: 12px;
  font-weight: 600;
}

.evidence-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-count--danger {
  color: var(--state-danger);
}

.evidence-error {
  padding: 6px 9px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-sm);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 10.5px;
}

.evidence-actions {
  display: flex;
  justify-content: flex-end;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}
</style>
