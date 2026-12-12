import { describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import ForbiddenView from './ForbiddenView.vue';
import { createAppRouter } from '../router';
import { useSessionStore } from '../stores/session';

type TestRouter = ReturnType<typeof createAppRouter>;

async function waitForPath(router: TestRouter, path: string): Promise<void> {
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
