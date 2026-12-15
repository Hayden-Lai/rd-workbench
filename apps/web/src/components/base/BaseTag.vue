<script setup lang="ts">
type TagColor = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
type TagSize = 'sm' | 'md';

withDefaults(
  defineProps<{
    color?: TagColor;
    size?: TagSize;
    closable?: boolean;
    round?: boolean;
  }>(),
  {
    color: 'default',
    size: 'md',
    closable: false,
    round: false,
  },
);

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <span
    class="tag"
    :class="[
      color !== 'default' ? `tag-${color}` : '',
      `tag-${size}`,
      {
        'tag-round': round,
      },
    ]"
  >
    <slot />
    <button
      v-if="closable"
      type="button"
      class="tag-close"
      aria-label="关闭"
      @click.stop="emit('close')"
    >
      <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </span>
</template>

<style scoped>
.tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 10px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 12px;
  font-weight: 500;
  color: var(--fg-2);
  white-space: nowrap;
}

.tag-primary {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent);
}

.tag-success {
  background: var(--success-soft);
  border-color: var(--success-border);
  color: var(--state-success);
}

.tag-warning {
  background: var(--warn-soft);
  border-color: var(--warn-border);
  color: var(--state-warn);
}

.tag-danger {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--state-danger);
}

.tag-info {
  background: var(--surface-2);
  border-color: var(--border-strong);
  color: var(--meta);
}

.tag-sm {
  height: 20px;
  padding: 0 8px;
  font-size: 11px;
}

.tag-md {
  height: 24px;
}

.tag-round {
  border-radius: var(--radius-pill);
}

.tag-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  margin-right: -4px;
  border-radius: 3px;
  color: currentColor;
  opacity: 0.7;
  transition:
    opacity var(--motion) var(--ease),
    background var(--motion) var(--ease);
}

.tag-close:hover {
  opacity: 1;
  background: var(--surface-3);
}
</style>
