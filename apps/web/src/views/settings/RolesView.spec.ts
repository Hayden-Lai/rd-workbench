import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

vi.mock('../../api/roles', () => ({
  getRoles: vi.fn(),
  getRole: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  resetRole: vi.fn(),
  deleteRole: vi.fn(),
}));

import RolesView from './RolesView.vue';
import { getRoles, updateRole } from '../../api/roles';
import type { Role } from '../../api/roles';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(getRoles);
const mockedUpdate = vi.mocked(updateRole);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function role(overrides: Partial<Role>): Role {
  return {
    id: 1,
    code: 'engineer',
    name: '工程师',
    description: '',
    dataScope: 'self',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissions: [],
    ...overrides,
  };
}

const ROLES: Role[] = [
  role({ id: 1, code: 'engineer', name: '工程师', permissions: [] }),
  role({
    id: 2,
    code: 'boss',
    name: 'BOSS',
    isDefault: false,
    isImmutable: true,
    dataScope: 'all',
    permissions: ['role.manage', 'mywork.view'],
  }),
  role({
    id: 3,
    code: 'admin',
    name: '管理员',
    isDefault: false,
    permissions: ['task.create', 'mywork.view'],
  }),
];

function mountView(permissions: string[] = ['role.manage']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(RolesView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function checkbox(wrapper: ReturnType<typeof mount>, value: string) {
  return wrapper.find(`input[type="checkbox"][value="${value}"]`);
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue(ROLES);
  mockedUpdate.mockResolvedValue(ROLES[0]!);
});

describe('roles matrix', () => {
  it('角色列表、BOSS 只读、保存调用 updateRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('engineer');
    expect(wrapper.text()).toContain('BOSS');

    const bossRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('boss'));
    expect(bossRow?.text()).toContain('BOSS 角色不可修改');
    for (const button of bossRow?.findAll('button') ?? []) {
      expect(button.attributes('disabled')).toBeDefined();
    }

    await checkbox(wrapper, 'task.create').setValue(true);
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, {
      permissions: ['mywork.view', 'task.create'],
    });
    expect(wrapper.text()).toContain('保存成功');
  });

  it('无 role.manage 显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限管理角色');
  });
});

describe('auto menu', () => {
  it('勾选功能权限自动补齐菜单，取消菜单时移除功能权限', async () => {
    const wrapper = mountView();
    await flushPromises();

    await checkbox(wrapper, 'task.create').setValue(true);
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await checkbox(wrapper, 'mywork.view').setValue(false);
    expect(
      (checkbox(wrapper, 'task.create').element as HTMLInputElement).checked,
    ).toBe(false);
  });
});
