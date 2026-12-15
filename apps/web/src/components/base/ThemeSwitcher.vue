<script setup lang="ts">
import { computed } from 'vue';
import { useThemeStore } from '../../stores/theme';

const themeStore = useThemeStore();

const isDark = computed(() => themeStore.theme === 'dark');
const toggleLabel = computed(() => (isDark.value ? '切换到浅色' : '切换到深色'));

function toggleTheme() {
  themeStore.setTheme(isDark.value ? 'light' : 'dark');
}
</script>

<template>
  <button
    type="button"
    class="theme-switcher"
    :aria-label="toggleLabel"
    :title="toggleLabel"
    @click="toggleTheme"
  >
    <svg
      v-if="isDark"
      class="theme-switcher__icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M20 12.5A8.5 8.5 0 1 1 11.5 4a7 7 0 0 0 8.5 8.5z" />
      <path d="M17 3l.9 2.1L20 6l-2.1.9L17 9l-.9-2.1L14 6l2.1-.9z" />
    </svg>
    <svg v-else class="theme-switcher__icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
      />
    </svg>
  </button>
</template>

<style scoped>
.theme-switcher {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--r-md);
  background: transparent;
  color: var(--fg-2);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.theme-switcher:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.theme-switcher__icon {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
