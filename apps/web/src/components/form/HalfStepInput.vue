<script setup lang="ts">
import { ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: number;
    label?: string;
    min?: number;
    max?: number;
    disabled?: boolean;
    error?: string;
  }>(),
  {
    label: '',
    min: 0,
    max: 100,
    disabled: false,
    error: '',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number];
}>();

const text = ref(String(props.modelValue));
const innerError = ref('');

watch(
  () => props.modelValue,
  (value) => {
    text.value = String(value);
  },
);

function setInvalid(target: HTMLInputElement, message: string) {
  text.value = String(props.modelValue);
  target.value = String(props.modelValue);
  innerError.value = message;
}

function commit(event: Event) {
  const target = event.target as HTMLInputElement;
  const raw = target.value.trim();

  if (raw === '') {
    setInvalid(target, '请输入 0.5 的整数倍');
    return;
  }

  const value = Number(raw);
  const isStepValid = Number.isInteger(value * 2);
  const isInRange = value >= props.min && value <= props.max;

  if (!Number.isFinite(value) || !isStepValid) {
    setInvalid(target, '请输入 0.5 的整数倍');
    return;
  }

  if (!isInRange) {
    setInvalid(target, `请输入 ${props.min} 到 ${props.max} 之间的值`);
    return;
  }

  innerError.value = '';
  text.value = String(value);
  target.value = String(value);

  if (value !== props.modelValue) {
    emit('update:modelValue', value);
  }
}
</script>

<template>
  <label class="half-step-input" :class="{ 'half-step-input--invalid': Boolean(innerError || error) }">
    <span v-if="label" class="half-step-input__label">{{ label }}</span>
    <input
      type="number"
      step="0.5"
      class="half-step-input__control"
      :value="text"
      :min="props.min"
      :max="props.max"
      :disabled="props.disabled"
      :aria-invalid="Boolean(innerError || error)"
      @input="text = ($event.target as HTMLInputElement).value"
      @change="commit"
    />
    <p v-if="innerError || error" class="field-error" role="alert">{{ innerError || error }}</p>
  </label>
</template>

<style scoped>
.half-step-input {
  display: inline-flex;
  flex-direction: column;
  gap: 6px;
  min-width: 160px;
}

.half-step-input__label {
  font-size: 12px;
  color: var(--muted);
}

.half-step-input__control {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  line-height: 1.4;
  transition:
    border-color var(--motion) var(--ease),
    box-shadow var(--motion) var(--ease);
}

.half-step-input__control:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--focus-ring);
}

.half-step-input__control:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.half-step-input--invalid .half-step-input__control {
  border-color: var(--danger-border);
}

.field-error {
  font-size: 11px;
  color: var(--state-danger);
  line-height: 1.4;
}
</style>
