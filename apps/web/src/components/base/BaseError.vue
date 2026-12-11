<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    code?: string;
    retryable?: boolean;
  }>(),
  {
    title: '出错了',
    description: '',
    code: '',
    retryable: false,
  },
);

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div class="error-state" role="alert">
    <div class="error-icon" aria-hidden="true">
      <svg class="ic ic-lg" viewBox="0 0 24 24">
        <path d="M12 8v5M12 16.5v.5" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    </div>
    <h3 class="error-title">{{ title }}</h3>
    <p v-if="description" class="error-description">{{ description }}</p>
    <p v-if="code" class="error-code">{{ code }}</p>
    <div v-if="retryable || $slots.actions" class="error-actions">
      <button v-if="retryable" type="button" class="error-retry-btn" @click="emit('retry')">
        重试
      </button>
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px 18px;
  text-align: center;
}

.error-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: var(--r-lg);
  background: var(--danger-soft);
  color: var(--state-danger);
}

.error-title {
  font-size: 14px;
  font-weight: 600;
}

.error-description {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  max-width: 420px;
}

.error-code {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--faint);
  letter-spacing: 0.02em;
}

.error-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.error-retry-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 12px;
  font-weight: 550;
  transition:
    background var(--motion) var(--ease),
    border-color var(--motion) var(--ease);
}

.error-retry-btn:hover {
  background: var(--surface-2);
  border-color: var(--border-strong);
}
</style>
