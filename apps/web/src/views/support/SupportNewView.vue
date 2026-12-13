<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormInput from '../../components/form/FormInput.vue';
import FormTextarea from '../../components/form/FormTextarea.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  createSupportTicket,
  type SupportTicketPriority,
} from '../../api/support';

const router = useRouter();
const { hasPermission } = usePermission();
const canCreate = computed(() => hasPermission('support.create'));

const form = reactive({
  customer: '',
  model: '',
  fw_version: '',
  issue: '',
  repro: '',
  expected_at: '',
  contact: '',
  priority: 'P2' as SupportTicketPriority,
  tier: 'S2' as 'S1' | 'S2' | 'S2L' | 'project',
});

const submitting = ref(false);
const submitError = ref('');
const toastVisible = ref(false);
const toastMessage = ref('');

const today = new Date().toISOString().slice(0, 10);

const requiredErrors = computed(() => ({
  customer: form.customer.trim() ? '' : '该字段为必填项',
  model: form.model.trim() ? '' : '该字段为必填项',
  fw_version: form.fw_version.trim() ? '' : '该字段为必填项',
  issue: form.issue.trim() ? '' : '该字段为必填项',
  expected_at: form.expected_at ? '' : '该字段为必填项',
  contact: form.contact.trim() ? '' : '该字段为必填项',
}));

const expectedAtError = computed(() => {
  if (!form.expected_at) return '';
  return form.expected_at < today ? '期望时间不能早于今天' : '';
});

const hasErrors = computed(
  () =>
    Object.values(requiredErrors.value).some((message) => message !== '') ||
    expectedAtError.value !== '',
);

function validate(): boolean {
  return !hasErrors.value;
}

async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
  if (!validate()) return;
  submitting.value = true;
  submitError.value = '';
  try {
    const ticket = await createSupportTicket({
      customer: form.customer.trim(),
      model: form.model.trim(),
      fw_version: form.fw_version.trim(),
      issue: form.issue.trim(),
      repro: form.repro.trim(),
      expected_at: form.expected_at,
      contact: form.contact.trim(),
      priority: form.priority,
      tier: form.tier,
    });
    toastMessage.value = '提交成功';
    toastVisible.value = true;
    await router.push(`/support/${ticket.id}`);
  } catch (cause) {
    const message =
      cause instanceof ApiError ? cause.message : '提交失败，请稍后重试';
    submitError.value = message;
    toastMessage.value = message;
    toastVisible.value = true;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="support-new">
    <header class="support-head">
      <h1>新建支持单</h1>
      <p class="support-subtitle">提交客户问题，进入支持流程</p>
    </header>

    <BaseError v-if="!canCreate" description="无权限提交支持单（403）" />

    <form v-else class="support-form" @submit.prevent="submit">
      <div class="form-grid">
        <div>
          <FormInput v-model="form.customer" label="客户" required />
          <p v-if="requiredErrors.customer" class="field-error">
            {{ requiredErrors.customer }}
          </p>
        </div>
        <div>
          <FormInput v-model="form.model" label="型号" required />
          <p v-if="requiredErrors.model" class="field-error">
            {{ requiredErrors.model }}
          </p>
        </div>
        <div>
          <FormInput v-model="form.fw_version" label="固件版本" required />
          <p v-if="requiredErrors.fw_version" class="field-error">
            {{ requiredErrors.fw_version }}
          </p>
        </div>
        <div>
          <label class="native-label">
            <span>期望时间 <em>*</em></span>
            <input v-model="form.expected_at" type="date" :min="today" />
          </label>
          <p v-if="requiredErrors.expected_at" class="field-error">
            {{ requiredErrors.expected_at }}
          </p>
          <p v-else-if="expectedAtError" class="field-error">
            {{ expectedAtError }}
          </p>
        </div>
        <div>
          <FormInput v-model="form.contact" label="联系人" required />
          <p v-if="requiredErrors.contact" class="field-error">
            {{ requiredErrors.contact }}
          </p>
        </div>
        <div>
          <label class="native-label">
            <span>优先级 <em>*</em></span>
            <select v-model="form.priority">
              <option value="P0">P0</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
            </select>
          </label>
        </div>
        <div>
          <label class="native-label">
            <span>档位 <em>*</em></span>
            <select v-model="form.tier">
              <option value="S1">S1</option>
              <option value="S2">S2</option>
              <option value="S2L">S2L</option>
              <option value="project">项目支持</option>
            </select>
          </label>
        </div>
      </div>

      <div>
        <FormTextarea v-model="form.issue" label="问题描述" :rows="4" required />
        <p v-if="requiredErrors.issue" class="field-error">
          {{ requiredErrors.issue }}
        </p>
      </div>
      <div>
        <FormTextarea v-model="form.repro" label="复现步骤" :rows="3" />
      </div>

      <p v-if="submitError" class="submit-error" role="alert">
        {{ submitError }}
      </p>

      <div class="support-actions">
        <BaseButton
          type="submit"
          variant="primary"
          size="sm"
          :disabled="hasErrors || submitting"
          :loading="submitting"
        >
          提交
        </BaseButton>
      </div>
    </form>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.support-new {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.support-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.support-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.support-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label em {
  color: var(--state-danger);
  font-style: normal;
}

.native-label input,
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
  margin-top: 3px;
  font-size: 10px;
  color: var(--state-danger);
}

.submit-error {
  font-size: 11px;
  color: var(--state-danger);
}

.support-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
