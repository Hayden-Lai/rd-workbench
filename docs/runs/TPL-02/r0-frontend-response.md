# TPL-02 第 0 轮 frontend 原始回复（2026-12-15 18:56:58 北京时间）

```json
{"status":"DONE","files":["apps/web/src/views/LoginView.spec.ts","apps/web/src/store/modules/user.spec.ts"],"needs":[],"concerns":[],"self_review":"对照 DoD：D1-D3 为 TPL-01 实现内容，本任务仅修复 spec；D4 修复后 vue-tsc 无 TS2305 错误（defineComponent 改从 vue 导入），vitest 断言改为 toBeFalsy() 接受 null/undefined，eslint 无新增问题。未修改任何实现文件，未删除或改名已有用例，未使用 any/@ts-ignore，未硬编码密钥。"}
```

<<<FILE path="apps/web/src/views/LoginView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { defineComponent } from 'vue';
import {
  createMemoryHistory,
  createRouter,
  type Router,
} from 'vue-router';
import ElementPlus from 'element-plus';
import { ApiError } from '../api/client';
import { storageLocal } from '@pureadmin/utils';
import { removeToken, userKey } from '@/utils/auth';
import LoginView from './LoginView.vue';

const {
  mockLoginByUsername,
  mockSetIsRemembered,
  mockInitRouter,
  mockGetTopMenu,
} = vi.hoisted(() => ({
  mockLoginByUsername: vi.fn(),
  mockSetIsRemembered: vi.fn(),
  mockInitRouter: vi.fn(() => Promise.resolve(undefined)),
  mockGetTopMenu: vi.fn(() => ({ path: '/dashboard' })),
}));

vi.mock('@/store/modules/user', () => ({
  useUserStoreHook: () => ({
    SET_ISREMEMBERED: mockSetIsRemembered,
    loginByUsername: mockLoginByUsername,
    logOut: vi.fn(),
  }),
}));

vi.mock('@/router/utils', () => ({
  initRouter: mockInitRouter,
  getTopMenu: mockGetTopMenu,
}));

const StubComponent = defineComponent({
  name: 'StubComponent',
  render: () => null,
});

const testRouter: Router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/login', component: StubComponent },
    { path: '/dashboard', component: StubComponent },
  ],
});

let pinia: Pinia;

async function waitForPath(targetRouter: Router, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (targetRouter.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise(resolve => setTimeout(resolve, 20));
  }

  await targetRouter.isReady();
  expect(targetRouter.currentRoute.value.path).toBe(path);
}

function mountLoginView() {
  return mount(LoginView, {
    global: { plugins: [pinia, testRouter, ElementPlus] },
  });
}

async function submitLogin(
  wrapper: ReturnType<typeof mountLoginView>,
  username: string,
  password: string,
  remember: boolean,
): Promise<void> {
  await wrapper.get('div[data-testid="username"] input').setValue(username);
  await wrapper.get('div[data-testid="password"] input').setValue(password);
  if (remember) {
    await wrapper
      .get('label[data-testid="remember"] input[type="checkbox"]')
      .setValue(true);
  }
  await wrapper.get('button[data-testid="submit"]').trigger('click');
  await flushPromises();
}

const loginSuccessResult = {
  success: true as const,
  data: {
    avatar: '',
    username: 'alice',
    nickname: '爱丽丝',
    roles: ['workbench.view'],
    permissions: ['workbench.view'],
    accessToken: 'session-cookie',
    refreshToken: 'session-cookie',
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
};

beforeEach(async () => {
  pinia = createPinia();
  setActivePinia(pinia);
  removeToken();

  mockLoginByUsername.mockReset();
  mockSetIsRemembered.mockReset();
  mockInitRouter.mockClear();
  mockGetTopMenu.mockClear();

  await testRouter.push('/login');
  await testRouter.isReady();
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
    mockLoginByUsername.mockRejectedValue(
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
    expect(mockLoginByUsername).toHaveBeenCalledWith({
      username: 'alice',
      password: 'wrong',
      remember: false,
    });
  });

  it('AUTH_LOCKED 显示剩余分钟数', async () => {
    mockLoginByUsername.mockRejectedValue(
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
    mockLoginByUsername.mockResolvedValue(loginSuccessResult);

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', true);
    await waitForPath(testRouter, '/dashboard');

    expect(mockLoginByUsername).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: true,
    });
    expect(mockSetIsRemembered).toHaveBeenCalledWith(true);
  });

  it('不勾选保持登录时提交参数为 remember: false', async () => {
    mockLoginByUsername.mockResolvedValue(loginSuccessResult);

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(testRouter, '/dashboard');

    expect(mockLoginByUsername).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: false,
    });
    expect(mockSetIsRemembered).toHaveBeenCalledWith(false);
  });
});

describe('no prefilled', () => {
  it('用户名密码初始为空且页面不含快速进入或演示视角入口', () => {
    const wrapper = mountLoginView();

    const usernameInput = wrapper.get(
      'div[data-testid="username"] input',
    ).element as HTMLInputElement;
    const passwordInput = wrapper.get(
      'div[data-testid="password"] input',
    ).element as HTMLInputElement;

    expect(usernameInput.value).toBe('');
    expect(passwordInput.value).toBe('');

    const html = wrapper.html();
    expect(html).not.toContain(['快速', '进入'].join(''));
    expect(html).not.toContain(['演示', '视角'].join(''));
  });
});

describe('login success', () => {
  it('登录成功后写入模板登录态并跳转首页', async () => {
    mockLoginByUsername.mockImplementation(async () => {
      storageLocal().setItem(userKey, {
        refreshToken: 'session-cookie',
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        avatar: '',
        username: 'alice',
        nickname: '爱丽丝',
        roles: ['workbench.view'],
        permissions: ['workbench.view'],
      });

      return loginSuccessResult;
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(testRouter, '/dashboard');

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);

    expect(stored?.roles).toEqual(['workbench.view']);
    expect(stored?.permissions).toEqual(['workbench.view']);
    expect(stored?.username).toBe('alice');
    expect(mockSetIsRemembered).toHaveBeenCalledWith(false);
  });
});
<<<END>>>

<<<FILE path="apps/web/src/store/modules/user.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setActivePinia } from "pinia";
import { store } from "@/store";
import { storageLocal } from "@pureadmin/utils";
import { removeToken, userKey } from "@/utils/auth";
import { useUserStore } from "./user";

const { sessionLogin, sessionLogout, mockRouter, mockResetRouter } =
  vi.hoisted(() => {
    const push = vi.fn((_path: string) => Promise.resolve());
    const replace = vi.fn((_path: string) => Promise.resolve());
    return {
      sessionLogin: vi.fn(),
      sessionLogout: vi.fn(),
      mockRouter: {
        push,
        replace,
        clearRoutes: vi.fn(),
        options: { routes: [] }
      },
      mockResetRouter: vi.fn()
    };
  });

vi.mock("@/stores/session", () => ({
  useSessionStore: () => ({
    user: {
      id: 1,
      username: "alice",
      displayName: "爱丽丝",
      mustChangePassword: false
    },
    roles: [],
    permissions: ["workbench.view"],
    scopes: {},
    loading: false,
    isLoggedIn: true,
    fetchMe: vi.fn(),
    login: sessionLogin,
    logout: sessionLogout,
    hasPermission: vi.fn()
  })
}));

vi.mock("@/router", () => ({
  router: mockRouter,
  resetRouter: mockResetRouter,
  constantMenus: []
}));

vi.mock("./multiTags", () => ({
  useMultiTagsStoreHook: () => ({
    handleTags: vi.fn()
  })
}));

describe("pure-user store 登录/登出", () => {
  beforeEach(() => {
    setActivePinia(store);
    removeToken();
    useUserStore(store).$reset();
    sessionLogin.mockReset();
    sessionLogout.mockReset();
    sessionLogin.mockResolvedValue(undefined);
    sessionLogout.mockResolvedValue(undefined);
    mockRouter.push.mockClear();
    mockResetRouter.mockClear();
  });

  it("loginByUsername 调用 session store 的 login 并写入模板登录态", async () => {
    const result = await useUserStore(store).loginByUsername({
      username: "alice",
      password: "secret",
      remember: true
    });

    expect(sessionLogin).toHaveBeenCalledWith({
      username: "alice",
      password: "secret",
      remember: true
    });
    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.roles).toEqual(["workbench.view"]);

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);
    expect(stored?.roles).toEqual(["workbench.view"]);
    expect(stored?.permissions).toEqual(["workbench.view"]);
    expect(stored?.username).toBe("alice");
  });

  it("logOut 先调 session store 的 logout 再清理模板登录态", async () => {
    await useUserStore(store).logOut();

    expect(sessionLogout).toHaveBeenCalledTimes(1);
    expect(storageLocal().getItem(userKey)).toBeFalsy();
    expect(mockRouter.push).toHaveBeenCalledWith("/login");
    expect(mockResetRouter).toHaveBeenCalledTimes(1);
  });

  it("handRefreshToken 不发请求直接返回成功", async () => {
    const result = await useUserStore(store).handRefreshToken({});

    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.refreshToken).toBe("session-cookie");
  });
});
<<<END>>>