<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    title?: string;
    width?: string | number;
    closable?: boolean;
    maskClosable?: boolean;
    footer?: boolean;
    loading?: boolean;
  }>(),
  {
    visible: false,
    title: '',
    width: 520,
    closable: true,
    maskClosable: true,
    footer: true,
    loading: false,
  },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  open: [];
  close: [];
  confirm: [];
}>();

const modalWidth = computed(() => {
  if (typeof props.width === 'number') {
    return `${props.width}px`;
  }
  return props.width;
});

function close() {
  if (!props.closable) {
    return;
  }
  emit('update:visible', false);
  emit('close');
}

function handleMaskClick() {
  if (props.maskClosable) {
    close();
  }
}

function handleConfirm() {
  if (props.loading) {
    return;
  }
  emit('confirm');
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.visible && props.closable) {
    close();
  }
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      emit('open');
      document.addEventListener('keydown', handleKeydown);
    } else {
      document.removeEventListener('keydown', handleKeydown);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-mask" @click.self="handleMaskClick">
      <div
        class="modal"
        role="dialog"
        aria-modal="true"
        :aria-label="title || '弹窗'"
        :style="{ width: modalWidth }"
      >
        <header class="modal-header">
          <h3 class="modal-title">{{ title }}</h3>
          <button
            v-if="closable"
            type="button"
            class="modal-close"
            aria-label="关闭"
            @click="close"
          >
            <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div class="modal-body">
          <slot />
        </div>

        <footer v-if="footer || $slots.footer" class="modal-footer">
          <slot name="footer">
            <button type="button" class="modal-btn modal-btn--secondary" @click="close">
              取消
            </button>
            <button
              type="button"
              class="modal-btn modal-btn--primary"
              :disabled="loading"
              @click="handleConfirm"
            >
              {{ loading ? '提交中...' : '确认' }}
            </button>
          </slot>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--scrim);
}

.modal {
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 48px);
  max-height: calc(100vh - 48px);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-xl);
  box-shadow: var(--elev-raised);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 0;
}

.modal-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.005em;
}

.modal-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--r-sm);
  color: var(--muted);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.modal-close:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.modal-body {
  padding: 16px 20px 20px;
  overflow-y: auto;
  font-size: 12.75px;
  line-height: 1.6;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid var(--border);
}

.modal-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--r-md);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1;
  transition:
    background var(--motion) var(--ease),
    border-color var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.modal-btn--secondary {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--fg);
}

.modal-btn--secondary:hover {
  background: var(--surface-2);
}

.modal-btn--primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-on);
}

.modal-btn--primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
}

.modal-btn--primary:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
</style>
