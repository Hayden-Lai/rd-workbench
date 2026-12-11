<script setup lang="ts">
import { computed, useId } from 'vue';

withDefaults(
  defineProps<{
    modelValue: string;
    label?: string;
    type?: string;
    placeholder?: string;
    disabled?: boolean;
    error?: string;
    required?: boolean;
    ariaLabel?: string;
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    disabled: false,
    error: '',
    required: false,
    ariaLabel: '',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  blur: [event: FocusEvent];
}>();

const inputId = useId();
const errorId = computed(() => `${inputId}-error`);

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  emit('update:modelValue', target.value);
}

function handleBlur(event: FocusEvent) {
  emit('blur', event);
}
</script>

<template>
  <div class="form-field" :class="{ 'form-field--error': Boolean(error) }">
    <label v-if="label" class="form-label" :for="inputId">
      {{ label }}
      <span v-if="required" class="form-required" aria-hidden="true">*</span>
    </label>
    <input
      :id="inputId"
      class="form-input"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :aria-label="ariaLabel || label || undefined"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      @input="handleInput"
      @blur="handleBlur"
    />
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

.form-input {
  width: 100%;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 1.4;
  transition:
    border-color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease);
}

.form-input::placeholder {
  color: var(--faint);
}

.form-input:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.form-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--focus);
}

.form-input:disabled {
  background: var(--surface-2);
  color: var(--muted);
  cursor: not-allowed;
  opacity: 0.7;
}

.form-field--error .form-input {
  border-color: var(--state-danger);
}

.form-field--error .form-input:focus {
  box-shadow: 0 0 0 4px color-mix(in oklab, var(--danger), transparent 80%);
}

.form-error {
  font-size: 11.5px;
  color: var(--state-danger);
  line-height: 1.5;
  margin: 0;
}
</style>
