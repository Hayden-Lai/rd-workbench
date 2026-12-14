import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory } from 'vue-router';
import { createAppRouter } from './index';
import { resetOnUnauthorized, setOnUnauthorized } from '../api/client';
import { useSessionStore } from '../stores/session';

function setSession(permissions: string[]) {
  const sessionStore = useSessionStore();
  sessionStore.user = {
    id: 1,
    username: 'alice',
    displayName: '爱丽丝',
    mustChangePassword: false,
  };
  sessionStore.permissions = permissions;
  return sessionStore;
}

describe('route guard', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    setActivePinia(createPinia());
    setOnUnauthorized(() => {});
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 'AUTH_UNAUTHENTICATED', message: '未登录' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetOnUnauthorized();
  });

  it('未登录访问受保护路由跳转 /login', async () => {
    const router = createAppRouter(createMemoryHistory());
    await router.push('/dashboard');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/login');
    expect(router.currentRoute.value.query.redirect).toBe('/dashboard');
  });

  it('未登录访问 /login 正常放行', async () => {
    const router = createAppRouter(createMemoryHistory());
    await router.push('/login');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/login');
  });

  it('已登录但无权限跳转 /403', async () => {
    setSession([]);
    const router = createAppRouter(createMemoryHistory());
    await router.push('/dashboard');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/403');
  });

  it('已登录且有权限正常放行', async () => {
    setSession(['workbench.view']);
    const router = createAppRouter(createMemoryHistory());
    await router.push('/dashboard');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/dashboard');
  });

  it('组织管理路由需要 user.manage 权限', async () => {
    setSession(['settings.view']);
    const router = createAppRouter(createMemoryHistory());
    await router.push('/settings/org-units');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/403');
  });

  it('拥有 user.manage 可访问组织管理', async () => {
    setSession(['settings.view', 'user.manage']);
    const router = createAppRouter(createMemoryHistory());
    await router.push('/settings/org-units');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/settings/org-units');
  });
});
