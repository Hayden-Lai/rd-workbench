import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import type { Router } from 'vue-router';
import AppShell from './AppShell.vue';
import { createAppRouter } from '../router';
import { useSessionStore } from '../stores/session';
import { THEME_STORAGE_KEY, useThemeStore } from '../stores/theme';

vi.mock('../api/notifications', () => ({
  getUnreadCount: vi.fn(),
}));

import { getUnreadCount } from '../api/notifications';

const mockedUnread = vi.mocked(getUnreadCount);

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  mockedUnread.mockResolvedValue({ count: 3 });
});

const ALL_PERMISSIONS = [
  'workbench.view',
  'mywork.view',
  'task.create',
  'acceptance.review',
  'settlement.view',
  'points.view',
  'notification.view',
  'settings.view',
  'user.manage',
  'role.manage',
  'config.admin',
];

function buildUser() {
  return {
    id: 1,
    username: 'alice',
    displayName: '爱丽丝',
    mustChangePassword: false,
  };
}

async function waitForPath(router: Router, path: string): Promise<void> {
  // 路由跳转是异步守卫链；高负载下固定轮询次数会偶发失败，改用 waitFor。
  await vi.waitFor(
    () => {
      expect(router.currentRoute.value.path).toBe(path);
    },
    { timeout: 3000, interval: 20 },
  );
}

async function mountAppShell(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const sessionStore = useSessionStore();
  sessionStore.user = buildUser();
  sessionStore.permissions = permissions;

  const router = createAppRouter(createMemoryHistory());
  await router.push('/dashboard');
  await router.isReady();

  const wrapper = mount(AppShell, {
    global: { plugins: [pinia, router] },
  });

  return { wrapper, router, sessionStore };
}

describe('topbar', () => {
  it('顶栏包含通知角标、主题切换、用户菜单', async () => {
    const { wrapper } = await mountAppShell(ALL_PERMISSIONS);
    await flushPromises();

    expect(wrapper.find('.app-shell__badge').exists()).toBe(true);
    expect(wrapper.find('.theme-switcher').exists()).toBe(true);
    expect(wrapper.find('.app-shell__user-menu').exists()).toBe(true);
  });

  it('点击退出调用 logout 并跳转 /login', async () => {
    const { wrapper, router, sessionStore } = await mountAppShell(ALL_PERMISSIONS);
    const logoutSpy = vi.spyOn(sessionStore, 'logout').mockImplementation(async () => {
      sessionStore.user = null;
      sessionStore.permissions = [];
    });

    await wrapper.find('.app-shell__user-menu-trigger').trigger('click');
    await wrapper.vm.$nextTick();

    const exitItem = wrapper.find('.app-shell__user-dropdown-item:last-child');
    expect(exitItem.exists()).toBe(true);

    await exitItem.trigger('click');
    await waitForPath(router, '/login');
    await router.isReady();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(router.currentRoute.value.path).toBe('/login');
  });
});

describe('sidebar', () => {
  it('根据权限过滤菜单项，无权限的菜单不显示', async () => {
    const { wrapper } = await mountAppShell(['workbench.view']);

    expect(wrapper.find('a[href="/dashboard"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-work"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('我的计划与任务');
  });
});

describe('topbar notification badge', () => {
  it('未读为 0 不显示，>0 显示数字，>99 显示 99+', async () => {
    mockedUnread.mockResolvedValue({ count: 0 });
    const zero = await mountAppShell(ALL_PERMISSIONS);
    await flushPromises();
    expect(zero.wrapper.find('.app-shell__badge').exists()).toBe(false);

    mockedUnread.mockResolvedValue({ count: 5 });
    const five = await mountAppShell(ALL_PERMISSIONS);
    await flushPromises();
    expect(five.wrapper.find('.app-shell__badge').text()).toBe('5');

    mockedUnread.mockResolvedValue({ count: 120 });
    const many = await mountAppShell(ALL_PERMISSIONS);
    await flushPromises();
    expect(many.wrapper.find('.app-shell__badge').text()).toBe('99+');
  });
});

describe('theme switching', () => {
  it('主题切换在 light/dark 间切换并写入 data-theme', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const { wrapper } = await mountAppShell(ALL_PERMISSIONS);
    const themeStore = useThemeStore();
    themeStore.initTheme();

    const switcher = wrapper.get('.theme-switcher');
    expect(themeStore.theme).toBe('light');
    expect(switcher.attributes('aria-label')).toBe('切换到深色');

    await switcher.trigger('click');
    expect(themeStore.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await switcher.trigger('click');
    expect(themeStore.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('旧值 night 映射为 dark', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'night');
    const { wrapper } = await mountAppShell(ALL_PERMISSIONS);
    const themeStore = useThemeStore();
    themeStore.initTheme();

    expect(themeStore.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(wrapper.find('.theme-switcher').attributes('aria-label')).toBe('切换到浅色');
  });
});

describe('sidebar collapse', () => {
  it('侧栏折叠按钮切换折叠类并写入 localStorage', async () => {
    localStorage.setItem('rdw-sidebar-collapsed', 'false');
    const { wrapper } = await mountAppShell(ALL_PERMISSIONS);

    expect(wrapper.find('.app-shell').classes()).not.toContain('app-shell--collapsed');

    await wrapper.get('.app-shell__collapse-btn').trigger('click');

    expect(wrapper.find('.app-shell').classes()).toContain('app-shell--collapsed');
    expect(localStorage.getItem('rdw-sidebar-collapsed')).toBe('true');
  });
});
