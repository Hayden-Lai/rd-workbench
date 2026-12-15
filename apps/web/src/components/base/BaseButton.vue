<script setup lang="ts">
import { computed } from 'vue';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'text';
type ButtonSize = 'sm' | 'md' | 'lg';
type NativeButtonType = 'button' | 'submit' | 'reset';

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    loading?: boolean;
    block?: boolean;
    type?: NativeButtonType;
    nativeType?: NativeButtonType;
  }>(),
  {
    variant: 'primary',
    size: 'md',
    disabled: false,
    loading: false,
    block: false,
    type: 'button',
    nativeType: undefined,
  },
);

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

const resolvedNativeType = computed<NativeButtonType>(() => props.nativeType ?? props.type);
const isDisabled = computed(() => props.disabled || props.loading);

function handleClick(event: MouseEvent) {
  if (isDisabled.value) {
    return;
  }
  emit('click', event);
}
</script>

<template>
  <button
    :type="resolvedNativeType"
    class="btn"
    :class="[
      `btn-${variant}`,
      `btn-${size}`,
      {
        'btn-block': block,
        'btn-loading': loading,
      },
    ]"
    :disabled="isDisabled"
    :aria-busy="loading"
    @click="handleClick"
  >
    <span v-if="loading" class="btn-spinner" aria-hidden="true"></span>
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  height: 38px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 13px;
  border: 1px solid transparent;
  border-radius: var(--r-md);
  font-size: 13px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  transition:
    background var(--motion) var(--ease),
    border-color var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-on);
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  text-decoration: none;
}

.btn-primary:active:not(:disabled) {
  background: var(--accent-active);
  border-color: var(--accent-active);
}

.btn-secondary {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--fg);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--surface-2);
  border-color: var(--border-strong);
  text-decoration: none;
}

.btn-secondary:active:not(:disabled) {
  background: var(--surface-3);
}

.btn-danger {
  background: var(--danger);
  border-color: var(--danger);
  color: var(--danger-on);
}

.btn-danger:hover:not(:disabled) {
  background: color-mix(in oklab, var(--danger), black 12%);
  border-color: color-mix(in oklab, var(--danger), black 12%);
}

.btn-ghost {
  background: transparent;
  color: var(--fg-2);
}

.btn-ghost:hover:not(:disabled) {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.btn-text {
  background: transparent;
  border-color: transparent;
  color: var(--muted);
}

.btn-text:hover:not(:disabled) {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
  pointer-events: none;
}

.btn-sm {
  height: 32px;
  padding: 0 10px;
  font-size: 12px;
  border-radius: var(--r-sm);
}

.btn-md {
  height: 38px;
}

.btn-lg {
  height: 42px;
  padding: 0 18px;
  font-size: 13.5px;
}

.btn-block {
  display: flex;
  width: 100%;
}

.btn-loading {
  cursor: progress;
}

.btn-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: btn-spin 700ms linear infinite;
}

@keyframes btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
