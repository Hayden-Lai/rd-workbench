<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';

type ToastType = 'success' | 'warning' | 'error' | 'info';

const props = withDefaults(
  defineProps<{
    type?: ToastType;
    message: string;
    duration?: number;
    visible?: boolean;
  }>(),
  {
    type: 'info',
    duration: 3000,
    visible: false,
  },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  close: [];
}>();

let timer: ReturnType<typeof setTimeout> | undefined;

function clearTimer() {
  if (timer !== undefined) {
    clearTimeout(timer);
    timer = undefined;
  }
}

function close() {
  clearTimer();
  emit('update:visible', false);
  emit('close');
}

watch(
  () => props.visible,
  (visible) => {
    clearTimer();
    if (visible && props.duration > 0) {
      timer = setTimeout(() => {
        close();
      }, props.duration);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  clearTimer();
});
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="toast" :class="`toast-${type}`" role="status">
      <span class="toast-icon" aria-hidden="true">
        <svg v-if="type === 'success'" class="ic ic-sm" viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        <svg v-else-if="type === 'warning'" class="ic ic-sm" viewBox="0 0 24 24">
          <path d="M12 8v5M12 16.5v.5" />
          <path d="M10.3 4.8L2.8 18a2 2 0 001.7 3h15a2 2 0 001.7-3L13.7 4.8a2 2 0 00-3.4 0z" />
        </svg>
        <svg v-else-if="type === 'error'" class="ic ic-sm" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16.5v.5" />
        </svg>
        <svg v-else class="ic ic-sm" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8v.5" />
        </svg>
      </span>
      <span class="toast-message">{{ message }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
.toast {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1100;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(480px, calc(100vw - 48px));
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: var(--shadow-pop);
  font-size: 12.5px;
  line-height: 1.5;
}

.toast-success {
  border-color: var(--success-border);
  background: var(--success-soft);
  color: var(--state-success);
}

.toast-warning {
  border-color: var(--warn-border);
  background: var(--warn-soft);
  color: var(--state-warn);
}

.toast-error {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}

.toast-info {
  border-color: var(--border-strong);
  background: var(--surface);
  color: var(--fg);
}

.toast-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.toast-message {
  word-break: break-word;
}
</style>
