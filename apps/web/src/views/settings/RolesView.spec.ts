import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import type { ComponentPublicInstance } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/roles', () => ({
  getRoles: vi.fn(),
  getRole: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  resetRole: vi.fn(),
  deleteRole: vi.fn(),
}));

vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));

import RolesView from './RolesView.vue';
import {
  createRole,
  deleteRole,
  getRoles,
  resetRole,
  updateRole,
} from '../../api/roles';
import type { Role } from '../../api/roles';
import { confirmDanger } from '@/utils/confirm';
import { useSessionStore } from '../../stores/session';

if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverPolyfill {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver =
    ResizeObserverPolyfill as unknown as typeof ResizeObserver;
}

type ViewWrapper = VueWrapper<ComponentPublicInstance>;

const mockedList = vi.mocked(getRoles);
const mockedUpdate = vi.mocked(updateRole);
const mockedDelete = vi.mocked(deleteRole);
const mockedReset = vi.mocked(resetRole);
const mockedCreate = vi.mocked(createRole);
const mockedConfirmDanger = vi.mocked(confirmDanger);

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

function mountView(permissions: string[] = ['role.manage']): ViewWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(RolesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function checkbox(wrapper: ViewWrapper, code: string) {
  return wrapper.find(`.el-checkbox input[type="checkbox"][value="${code}"]`);
}

function buttonByText(wrapper: ViewWrapper, text: string) {
  return wrapper.findAll('.el-button').find((button) => button.text().includes(text));
}

function tableRow(wrapper: ViewWrapper, text: string) {
  return wrapper.findAll('.el-table__row').find((row) => row.text().includes(text));
}

function dropdownItem(text: string): HTMLElement | undefined {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  return items.find((item) => item.textContent?.includes(text) ?? false);
}

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue(ROLES);
  mockedUpdate.mockResolvedValue(ROLES[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedReset.mockResolvedValue(ROLES[0]!);
  mockedCreate.mockResolvedValue(
    role({
      id: 4,
      code: 'custom_ops',
      name: '运营专员',
      isDefault: false,
      isImmutable: false,
      permissions: [],
    }),
  );
  mockedConfirmDanger.mockResolvedValue(true);
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('roles matrix', () => {
  it('角色列表、BOSS 只读、保存调用 updateRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('engineer');
    expect(wrapper.text()).toContain('BOSS');

    const bossRow = tableRow(wrapper, 'boss');
    expect(bossRow?.text()).toContain('BOSS 角色不可修改');
    for (const button of bossRow?.findAll('button') ?? []) {
      expect(button.attributes('disabled')).toBeDefined();
    }

    await checkbox(wrapper, 'task.create').setValue(true);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await buttonByText(wrapper, '保存')?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, {
      permissions: ['mywork.view', 'task.create'],
    });
    expect(document.body.textContent).toContain('保存成功');
  });

  it('无 role.manage 显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限管理角色');
  });

  it('删除自定义角色调用 confirmDanger 和 deleteRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    const adminRow = tableRow(wrapper, 'admin');
    expect(adminRow).toBeDefined();
    await adminRow!.find('.el-dropdown').find('button').trigger('click');
    await flushPromises();

    const deleteItem = dropdownItem('删除');
    expect(deleteItem).toBeDefined();
    deleteItem!.click();
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalledWith(
      expect.stringContaining('确认删除角色 管理员？'),
    );
    expect(mockedDelete).toHaveBeenCalledWith(3);
    expect(document.body.textContent).toContain('角色已删除');
  });

  it('恢复默认角色调用 resetRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    const engineerRow = tableRow(wrapper, 'engineer');
    expect(engineerRow).toBeDefined();
    await engineerRow!.find('.el-dropdown').find('button').trigger('click');
    await flushPromises();

    const resetItem = dropdownItem('恢复默认');
    expect(resetItem).toBeDefined();
    resetItem!.click();
    await flushPromises();

    expect(mockedReset).toHaveBeenCalledWith(1);
    expect(document.body.textContent).toContain('已恢复默认权限');
  });

  it('新建自定义角色调用 createRole', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '新建自定义角色')?.trigger('click');
    await flushPromises();

    const codeInput = wrapper.find('input[placeholder="如：custom_ops"]');
    const nameInput = wrapper.find('input[placeholder="如：运营专员"]');
    expect(codeInput.exists()).toBe(true);
    expect(nameInput.exists()).toBe(true);

    await codeInput.setValue('custom_ops');
    await nameInput.setValue('运营专员');
    await flushPromises();

    await buttonByText(wrapper, '创建')?.trigger('click');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'custom_ops',
      name: '运营专员',
      description: '',
      data_scope: 'self',
      permissions: [],
    });
    expect(document.body.textContent).toContain('角色已创建');
    expect(wrapper.find('.el-dialog').isVisible()).toBe(false);
  });
});

describe('auto menu', () => {
  it('勾选功能权限自动补齐菜单，取消菜单时移除功能权限', async () => {
    const wrapper = mountView();
    await flushPromises();

    await checkbox(wrapper, 'task.create').setValue(true);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'mywork.view').element as HTMLInputElement).checked,
    ).toBe(true);

    await checkbox(wrapper, 'mywork.view').setValue(false);
    await flushPromises();
    expect(
      (checkbox(wrapper, 'task.create').element as HTMLInputElement).checked,
    ).toBe(false);
  });
});
