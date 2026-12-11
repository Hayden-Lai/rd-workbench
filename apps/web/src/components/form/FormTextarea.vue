<script setup lang="ts">
import { computed, useId } from 'vue';

withDefaults(
  defineProps<{
    modelValue: string;
    label?: string;
    rows?: number;
    disabled?: boolean;
    error?: string;
    required?: boolean;
  }>(),
  {
    label: '',
    rows: 4,
    disabled: false,
    error: '',
    required: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const textareaId = useId();
const errorId = computed(() => `${textareaId}-error`);

function handleInput(event: Event) {
  const target = event.target as HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}
</script>

<template>
  <div class="form-field" :class="{ 'form-field--error': Boolean(error) }">
    <label v-if="label" class="form-label" :for="textareaId">
      {{ label }}
      <span v-if="required" class="form-required" aria-hidden="true">*</span>
    </label>
    <textarea
      :id="textareaId"
      class="form-textarea"
      :value="modelValue"
      :rows="rows"
      :disabled="disabled"
      :required="required"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      @input="handleInput"
    ></textarea>
    <p v-if="error" :id="errorId" class="form-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.form-label {
  font-size: 12px;
  font-weight: 550;
  color: var(--fg-2);
  line-height: 1.4;
}

.form-required {
  color: var(--state-danger);
  margin-left: 2px;
}

.form-textarea {
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 1.6;
  resize: vertical;
  min-height: 80px;
  transition:
    border-color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease);
}

.form-textarea::placeholder {
  color: var(--faint);
}

.form-textarea:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.form-textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--focus);
}

.form-textarea:disabled {
  background: var(--surface-2);
  color: var(--muted);
  cursor: not-allowed;
  opacity: 0.7;
}

.form-field--error .form-textarea {
  border-color: var(--state-danger);
}

.form-field--error .form-textarea:focus {
  box-shadow: 0 0 0 4px color-mix(in oklab, var(--danger), transparent 80%);
}

.form-error {
  font-size: 11.5px;
  color: var(--state-danger);
  line-height: 1.5;
  margin: 0;
}
</style>
