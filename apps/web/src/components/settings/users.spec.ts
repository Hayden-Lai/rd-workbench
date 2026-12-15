import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

const { replaceMock } = vi.hoisted(() => ({ replaceMock: vi.fn() }));

vi.mock('vue-router', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    useRoute: () => ({ path: '/settings/users', params: {} }),
    useRouter: () => ({ replace: replaceMock }),
    RouterLink: defineComponent({
      name: 'RouterLink',
      props: { to: { type: String, required: true } },
      setup(props, { slots }) {
        return () => h('a', { href: props.to }, slots.default?.());
      },
    }),
    RouterView: defineComponent({
      name: 'RouterView',
      setup() {
        return () => null;
      },
    }),
  };
});
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
vi.mock('../../api/users', () => ({
  listUsers: vi.fn(),
  getUser: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  setUserStatus: vi.fn(),
  resetUserPassword: vi.fn(),
}));

import SettingsLayout from '../../views/settings/SettingsLayout.vue';
import UsersView from '../../views/settings/UsersView.vue';
import {
  listUsers,
  resetUserPassword,
  setUserStatus,
} from '../../api/users';
import { confirmDanger } from '../../utils/confirm';
import type { User } from '../../api/users';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listUsers);
const mockedStatus = vi.mocked(setUserStatus);
const mockedReset = vi.mocked(resetUserPassword);
const mockedConfirm = vi.mocked(confirmDanger);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function user(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'alice',
    displayName: '爱丽丝',
    email: 'alice@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: null,
    orgUnitName: null,
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    },
    roles: ['boss'],
    permissions,
  });
  return pinia;
}

function mountUsers(pinia: ReturnType<typeof createPinia>) {
  return mount(UsersView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 20,
    total: 1,
  });
  mockedStatus.mockResolvedValue(user({ status: 'disabled' }));
  mockedReset.mockResolvedValue({ temporaryPassword: 'Temp#12345' });
});

describe('users page', () => {
  it('设置台导航与用户列表、弹窗、停用调用', async () => {
    const pinia = setupStore(['settings.view', 'user.manage']);
    const layout = mount(SettingsLayout, {
      global: {
        plugins: [pinia],
        stubs: {
          RouterLink: defineComponent({
            props: ['to'],
            setup(props, { slots }) {
              return () => h('a', { href: String(props.to) }, slots.default?.());
            },
          }),
          RouterView: true,
        },
      },
    });
    expect(layout.text()).toContain('用户与权限');
    expect(layout.text()).toContain('规则与配置');
    expect(layout.text()).toContain('用户管理');

    const wrapper = mountUsers(pinia);
    await flushPromises();
    expect(wrapper.text()).toContain('alice');
    expect(wrapper.text()).toContain('爱丽丝');

    await buttonByText(wrapper, '新建用户')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('.user-form').exists()).toBe(true);

    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('.user-form').exists()).toBe(true);

    const disable = buttonByText(wrapper, '停用');
    expect(disable?.attributes('disabled')).toBeUndefined();
    await disable?.trigger('click');
    await flushPromises();
    expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
  });

  it('无 settings.view 时跳转 403', async () => {
    const pinia = setupStore(['user.manage']);
    const layout = mount(SettingsLayout, {
      global: { plugins: [pinia], stubs: { RouterView: true } },
    });
    await flushPromises();
    expect(layout.text()).toContain('无权限访问设置台');
    expect(replaceMock).toHaveBeenCalledWith('/403');
  });
});

describe('last boss hint', () => {
  it('最后一个 BOSS 停用按钮禁用并提示', async () => {
    mockedList.mockResolvedValue({
      items: [user({ username: 'boss1', primaryRoleCode: 'boss' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    const disable = buttonByText(wrapper, '停用');
    expect(disable?.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('不能停用最后一个 BOSS');
  });
});

describe('reset password once', () => {
  it('临时密码关闭后不再显示', async () => {
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '重置密码')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Temp#12345');

    await buttonByText(wrapper, '关闭')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).not.toContain('Temp#12345');

    mockedReset.mockReturnValue(new Promise(() => undefined));
    await buttonByText(wrapper, '重置密码')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).not.toContain('Temp#12345');
  });
});
