<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: string | number;
    label?: string;
    options: { value: string | number; label: string }[];
    disabled?: boolean;
    error?: string;
    required?: boolean;
  }>(),
  {
    label: '',
    disabled: false,
    error: '',
    required: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
}>();

const selectId = useId();
const errorId = computed(() => `${selectId}-error`);

function handleChange(event: Event) {
  const target = event.target as HTMLSelectElement;
  const selectedOption = props.options.find((option) => String(option.value) === target.value);
  if (selectedOption) {
    emit('update:modelValue', selectedOption.value);
  }
}
</script>

<template>
  <div class="form-field" :class="{ 'form-field--error': Boolean(error) }">
    <label v-if="label" class="form-label" :for="selectId">
      {{ label }}
      <span v-if="required" class="form-required" aria-hidden="true">*</span>
    </label>
    <select
      :id="selectId"
      class="form-select"
      :value="String(modelValue)"
      :disabled="disabled"
      :required="required"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      @change="handleChange"
    >
      <option
        v-for="option in options"
        :key="String(option.value)"
        :value="String(option.value)"
      >
        {{ option.label }}
      </option>
    </select>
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

.form-select {
  width: 100%;
  height: 36px;
  padding: 0 32px 0 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 1.4;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23626e67' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  transition:
    border-color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease);
}

.form-select:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.form-select:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--focus);
}

.form-select:disabled {
  background: var(--surface-2);
  color: var(--muted);
  cursor: not-allowed;
  opacity: 0.7;
}

.form-field--error .form-select {
  border-color: var(--state-danger);
}

.form-field--error .form-select:focus {
  box-shadow: 0 0 0 4px color-mix(in oklab, var(--danger), transparent 80%);
}

.form-error {
  font-size: 11.5px;
  color: var(--state-danger);
  line-height: 1.5;
  margin: 0;
}
</style>
