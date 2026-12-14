import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Router } from 'vue-router';
import { ApiError } from '../api/client';
import * as authApi from '../api/auth';
import { router } from '../router';
import { useSessionStore } from '../stores/session';
import LoginView from './LoginView.vue';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}));

const loginUser = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  mustChangePassword: false,
};

let pinia: ReturnType<typeof createPinia>;

async function waitForPath(targetRouter: Router, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (targetRouter.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  await targetRouter.isReady();
  expect(targetRouter.currentRoute.value.path).toBe(path);
}

function mountLoginView() {
  return mount(LoginView, { global: { plugins: [pinia, router] } });
}

async function submitLogin(
  wrapper: ReturnType<typeof mountLoginView>,
  username: string,
  password: string,
  remember: boolean,
): Promise<void> {
  await wrapper.find('input[data-testid="username"]').setValue(username);
  await wrapper.find('input[data-testid="password"]').setValue(password);
  if (remember) {
    await wrapper.find('input[data-testid="remember"]').setValue(true);
  }
  await wrapper.find('form').trigger('submit');
}

beforeEach(async () => {
  vi.resetAllMocks();
  pinia = createPinia();
  setActivePinia(pinia);

  const sessionStore = useSessionStore();
  sessionStore.$reset();

  if (router.currentRoute.value.path !== '/login') {
    await router.replace('/login');
  }
  await router.isReady();
});

describe('wecom disabled', () => {
  it('扫码区灰显标注未启用且不可点击', () => {
    const wrapper = mountLoginView();
    const wecom = wrapper.find('.login-view__wecom');

    expect(wecom.exists()).toBe(true);
    expect(wecom.text()).toContain('未启用');
    expect(wecom.attributes('aria-disabled')).toBe('true');
    expect(wecom.attributes('style')).toContain('pointer-events: none');
  });
});

describe('login errors', () => {
  it('AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: '账号或密码错误',
        status: 401,
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号或密码错误');
    expect(wrapper.text()).not.toContain('账号不存在');
    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'wrong',
      remember: false,
    });
  });

  it('AUTH_LOCKED 显示剩余分钟数', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_LOCKED',
        message: '账号已锁定，请稍后再试',
        status: 401,
        details: { minutes: 15 },
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号已锁定，请 15 分钟后再试');
    expect(wrapper.text()).not.toContain('账号不存在');
  });
});

describe('remember', () => {
  it('勾选保持登录后提交参数包含 remember: true', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', true);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: true,
    });
  });

  it('不勾选保持登录时提交参数为 remember: false', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: false,
    });
  });
});

describe('no prefilled', () => {
  it('用户名密码初始为空且页面不含快速进入或演示视角入口', () => {
    const wrapper = mountLoginView();

    const usernameInput = wrapper.get('input[data-testid="username"]').element as HTMLInputElement;
    const passwordInput = wrapper.get('input[data-testid="password"]').element as HTMLInputElement;

    expect(usernameInput.value).toBe('');
    expect(passwordInput.value).toBe('');

    const html = wrapper.html();
    expect(html).not.toContain(['快速', '进入'].join(''));
    expect(html).not.toContain(['演示', '视角'].join(''));
  });
});
