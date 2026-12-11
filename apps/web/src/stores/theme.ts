import { defineStore } from 'pinia';

export const THEME_STORAGE_KEY = 'rdw-theme';
export const DEFAULT_THEME = 'default';

export const THEME_OPTIONS = [
  { value: 'default', label: '雾青' },
  { value: 'indigo', label: '靛蓝' },
  { value: 'sand', label: '暖砂' },
  { value: 'night', label: '夜墨' },
] as const;

export type ThemeValue = (typeof THEME_OPTIONS)[number]['value'];

function readStoredTheme(): string {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored && THEME_OPTIONS.some((option) => option.value === stored)) {
      return stored;
    }
  } catch {
    // localStorage 不可用时回退到默认主题
  }
  return DEFAULT_THEME;
}

function applyTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    theme: readStoredTheme(),
  }),
  actions: {
    setTheme(theme: string) {
      if (!THEME_OPTIONS.some((option) => option.value === theme)) {
        return;
      }
      this.theme = theme;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // localStorage 不可用时仅应用内存状态
      }
      applyTheme(theme);
    },
    initTheme() {
      const stored = readStoredTheme();
      this.theme = stored;
      applyTheme(stored);
    },
  },
});
