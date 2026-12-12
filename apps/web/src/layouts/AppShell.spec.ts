import { describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import type { Router } from 'vue-router';
import AppShell from './AppShell.vue';
import { createAppRouter } from '../router';
import { useSessionStore } from '../stores/session';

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
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (router.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  await router.isReady();
  expect(router.currentRoute.value.path).toBe(path);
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
