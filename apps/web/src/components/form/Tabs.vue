<script setup lang="ts">
defineOptions({ name: 'FormTabs' });

const props = defineProps<{
  tabs: { key: string; label: string; disabled?: boolean }[];
  modelValue: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

function selectTab(key: string, disabled?: boolean) {
  if (disabled) {
    return;
  }
  emit('update:modelValue', key);
}

function handleKeydown(event: KeyboardEvent, key: string, disabled?: boolean) {
  if (disabled) {
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectTab(key, disabled);
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const enabledTabs = props.tabs.filter((tab) => !tab.disabled);
    const currentIndex = enabledTabs.findIndex((tab) => tab.key === key);
    if (currentIndex === -1) {
      return;
    }
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + direction + enabledTabs.length) % enabledTabs.length;
    const nextTab = enabledTabs[nextIndex];
    if (nextTab) {
      emit('update:modelValue', nextTab.key);
    }
  }
}
</script>

<template>
  <div class="tabs" role="tablist">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      class="tab"
      :class="{
        'tab--active': modelValue === tab.key,
        'tab--disabled': tab.disabled,
      }"
      role="tab"
      :aria-selected="modelValue === tab.key"
      :aria-disabled="tab.disabled"
      :aria-controls="`${tab.key}-panel`"
      :tabindex="tab.disabled ? -1 : 0"
      @click="selectTab(tab.key, tab.disabled)"
      @keydown="handleKeydown($event, tab.key, tab.disabled)"
    >
      {{ tab.label }}
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
  scrollbar-width: thin;
}

.tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 16px;
  border-radius: var(--r-md) var(--r-md) 0 0;
  font-size: 12.75px;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
  transition:
    color var(--motion) var(--ease),
    background var(--motion) var(--ease);
}

.tab:hover:not(.tab--disabled):not(.tab--active) {
  color: var(--fg);
  background: var(--surface-2);
}

.tab--active {
  color: var(--accent);
  font-weight: 600;
}

.tab--active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--accent);
}

.tab--disabled {
  color: var(--faint);
  cursor: not-allowed;
  opacity: 0.5;
}

.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>
