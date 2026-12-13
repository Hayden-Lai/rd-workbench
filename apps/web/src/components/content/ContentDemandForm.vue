<script setup lang="ts">
import { computed, reactive } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import FormInput from '../form/FormInput.vue';
import FormTextarea from '../form/FormTextarea.vue';
import type {
  ContentDemandInput,
  ContentDemandKind,
} from '../../api/content';

const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();

const form = reactive({
  title: props.initial.title ?? '',
  audience: props.initial.audience ?? '',
  expectedAt: props.initial.expectedAt ?? '',
  kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind,
  refs: (props.initial.refs ?? []).join('\n'),
  format: props.initial.format ?? '',
});

const errors = computed(() => ({
  title: form.title.trim() ? '' : '该字段为必填项',
  audience: form.audience.trim() ? '' : '该字段为必填项',
  expectedAt: form.expectedAt ? '' : '该字段为必填项',
}));

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    title: form.title.trim(),
    audience: form.audience.trim(),
    expectedAt: form.expectedAt,
    kind: form.kind,
    refs: form.refs
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
    format: form.format.trim(),
  });
}
</script>

<template>
  <form class="content-form" @submit.prevent="submit">
    <FormInput v-model="form.title" label="标题" required />
    <p v-if="errors.title" class="field-error">{{ errors.title }}</p>

    <FormInput v-model="form.audience" label="目标受众" required />
    <p v-if="errors.audience" class="field-error">{{ errors.audience }}</p>

    <label class="native-label">
      <span>期望时间 <em>*</em></span>
      <input v-model="form.expectedAt" type="date" />
    </label>
    <p v-if="errors.expectedAt" class="field-error">{{ errors.expectedAt }}</p>

    <label class="native-label">
      <span>类型 <em>*</em></span>
      <select v-model="form.kind">
        <option value="ARTICLE">文档</option>
        <option value="VIDEO">视频</option>
        <option value="TUTORIAL">课程</option>
        <option value="OTHER">其他</option>
      </select>
    </label>

    <FormTextarea v-model="form.refs" label="参考链接" :rows="3" />
    <FormInput v-model="form.format" label="期望形式" />

    <div class="content-form-actions">
      <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
        取消
      </BaseButton>
      <BaseButton
        type="submit"
        variant="primary"
        size="sm"
        :disabled="invalid || submitting"
        :loading="submitting"
      >
        提交
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.content-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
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
  font-size: 10px;
  color: var(--state-danger);
}

.content-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>
