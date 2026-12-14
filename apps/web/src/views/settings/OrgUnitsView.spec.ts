import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

const mocks = vi.hoisted(() => ({
  listOrgUnits: vi.fn(),
  createOrgUnit: vi.fn(),
  updateOrgUnit: vi.fn(),
  assignUserToOrgUnit: vi.fn(),
  listUsers: vi.fn(),
}));

vi.mock('../../api/org-units', () => ({
  listOrgUnits: mocks.listOrgUnits,
  createOrgUnit: mocks.createOrgUnit,
  updateOrgUnit: mocks.updateOrgUnit,
  assignUserToOrgUnit: mocks.assignUserToOrgUnit,
}));

vi.mock('../../api/users', () => ({
  listUsers: mocks.listUsers,
}));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';

const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);
const mockedCreateOrgUnit = vi.mocked(mocks.createOrgUnit);
const mockedUpdateOrgUnit = vi.mocked(mocks.updateOrgUnit);
const mockedAssignUserToOrgUnit = vi.mocked(mocks.assignUserToOrgUnit);
const mockedListUsers = vi.mocked(mocks.listUsers);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function org(overrides: Partial<OrgUnit> = {}): OrgUnit {
  return {
    id: 1,
    type: 'team',
    name: '平台组',
    parentId: null,
    leaderUserId: null,
    leaderName: null,
    ...overrides,
  };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 10,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: 2,
    orgUnitName: '前端组',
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

function mountView(pinia: ReturnType<typeof createPinia>) {
  return mount(OrgUnitsView, {
    global: {
      plugins: [pinia],
      stubs: { Teleport: TeleportStub },
    },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListOrgUnits.mockResolvedValue({
    items: [
      org({ id: 1, type: 'team', name: '平台组' }),
      org({ id: 2, type: 'group', name: '前端组', parentId: 1 }),
    ],
  });
  mockedListUsers.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 100,
    total: 1,
  });
  mockedCreateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedUpdateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedAssignUserToOrgUnit.mockResolvedValue(undefined);
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(wrapper.text()).toContain('平台组');
    expect(wrapper.text()).toContain('前端组');
    expect(wrapper.text()).toContain('张三');
    expect(wrapper.find('.org-row--child').exists()).toBe(true);
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建团队')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('算法组');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建小组')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('后端组');
    await wrapper.find('.org-form select').setValue('1');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '分配成员')?.trigger('click');
    await flushPromises();

    await wrapper.find('.assign-form select').setValue('10');
    await buttonByText(wrapper, '确定分配')?.trigger('click');
    await flushPromises();

    expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
  });

  it('后端报错时显示 message', async () => {
    mockedCreateOrgUnit.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '名称已存在',
        status: 409,
      }),
    );

    const wrapper = mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '新建团队')?.trigger('click');
    await flushPromises();

    await wrapper.find('.org-form input').setValue('重复组');
    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('名称已存在');
  });
});
