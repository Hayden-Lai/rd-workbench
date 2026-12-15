import { defineStore } from 'pinia';

export const THEME_STORAGE_KEY = 'rdw-theme';
export const DEFAULT_THEME = 'light';

export const THEME_OPTIONS = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
] as const;

export type ThemeValue = (typeof THEME_OPTIONS)[number]['value'];

const LEGACY_THEME_MAP: Record<string, ThemeValue | undefined> = {
  default: 'light',
  indigo: 'light',
  sand: 'light',
  night: 'dark',
};

function isThemeValue(value: string): value is ThemeValue {
  return value === 'light' || value === 'dark';
}

function normalizeStoredTheme(value: string | null | undefined): ThemeValue {
  if (isThemeValue(value ?? '')) {
    return value as ThemeValue;
  }
  return LEGACY_THEME_MAP[value ?? ''] ?? DEFAULT_THEME;
}

function readStoredTheme(): ThemeValue {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return normalizeStoredTheme(stored);
  } catch {
    // localStorage 不可用时回退到浅色主题
    return DEFAULT_THEME;
  }
}

function applyTheme(theme: ThemeValue): void {
  document.documentElement.dataset.theme = theme;
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    theme: readStoredTheme(),
  }),
  actions: {
    setTheme(theme: string) {
      const normalized: ThemeValue | undefined = isThemeValue(theme)
        ? theme
        : LEGACY_THEME_MAP[theme];
      if (!normalized) {
        return;
      }
      this.theme = normalized;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch {
        // localStorage 不可用时仅应用内存状态
      }
      applyTheme(normalized);
    },
    initTheme() {
      const stored = readStoredTheme();
      this.theme = stored;
      applyTheme(stored);
    },
  },
});
