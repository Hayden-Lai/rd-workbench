<script setup lang="ts">
import { useThemeStore, THEME_OPTIONS } from '../../stores/theme';

const themeStore = useThemeStore();

function selectTheme(theme: string) {
  themeStore.setTheme(theme);
}
</script>

<template>
  <div class="theme-switcher" role="group" aria-label="选择色调模板">
    <button
      v-for="option in THEME_OPTIONS"
      :key="option.value"
      type="button"
      class="theme-switcher__option"
      :class="{ 'theme-switcher__option--active': themeStore.theme === option.value }"
      :aria-pressed="themeStore.theme === option.value"
      :data-theme-option="option.value"
      @click="selectTheme(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.theme-switcher {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-card);
}

.theme-switcher__option {
  height: 26px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  font-size: 10.5px;
  color: var(--muted);
  white-space: nowrap;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.theme-switcher__option:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.theme-switcher__option--active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}
</style>
