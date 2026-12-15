import { describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import ForbiddenView from './ForbiddenView.vue';
import { useSessionStore } from '../stores/session';

function createAppRouter(history: ReturnType<typeof createMemoryHistory>) {
  return createRouter({
    history,
    routes: [
      { path: '/403', component: ForbiddenView },
      { path: '/dashboard', component: { template: '<div />' } },
    ],
  });
}

type TestRouter = ReturnType<typeof createAppRouter>;

async function waitForPath(router: TestRouter, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (router.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  await router.isReady();
  expect(router.currentRoute.value.path).toBe(path);
}

describe('ForbiddenView', () => {
  it('点击“返回工作台”按钮跳转 /dashboard', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const sessionStore = useSessionStore();
    sessionStore.user = {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    };
    sessionStore.permissions = ['workbench.view'];

    const router = createAppRouter(createMemoryHistory());
    await router.push('/403');
    await router.isReady();

    const wrapper = mount(ForbiddenView, {
      global: { plugins: [pinia, router] },
    });

    await wrapper.find('button').trigger('click');
    await waitForPath(router, '/dashboard');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/dashboard');
  });
});
