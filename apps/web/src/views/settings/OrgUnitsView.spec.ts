import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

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

const mounted: Array<{ unmount: () => void }> = [];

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
  const wrapper = mount(OrgUnitsView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function buttonsByText(text: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(
    (button) =>
      (button.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
}

function isDropdownItemVisible(element: HTMLElement): boolean {
  const popper = element.closest('.el-popper');
  const popperElement = popper instanceof HTMLElement ? popper : null;
  if (!popperElement) return true;
  return (
    popperElement.style.display !== 'none' &&
    popperElement.getAttribute('aria-hidden') !== 'true'
  );
}

function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
}

async function waitForDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!item) {
      throw new Error(`未找到下拉菜单项 ${text}`);
    }
  });
  if (!item) {
    throw new Error(`未找到下拉菜单项 ${text}`);
  }
  return item;
}

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await waitForDropdownItem(text);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

async function chooseSelectOption(
  triggerSelector: string,
  optionText: string,
): Promise<void> {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw new Error(`未找到选择触发器 ${triggerSelector}`);
  trigger.click();
  await nextTick();
  await flushPromises();

  const options = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
  const option = options.find((element) =>
    (element.textContent ?? '').includes(optionText),
  );
  if (!option) throw new Error(`未找到下拉选项 ${optionText}`);
  option.click();
  await nextTick();
  await flushPromises();
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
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

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('平台组');
    expect(bodyText()).toContain('前端组');
    expect(bodyText()).toContain('张三');
    expect(document.querySelector('.org-row--child')).not.toBeNull();
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '算法组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('更多', 0);
    await flushPromises();
    await clickDropdownItem('新建小组');

    await setNativeValue('.org-name-input input', '后端组');
    await chooseSelectOption('.org-parent-select', '平台组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const teamRow = tableRows().find((row) =>
      (row.textContent ?? '').includes('平台组'),
    );
    const moreButton = teamRow?.querySelector<HTMLButtonElement>('button');
    moreButton?.click();
    await nextTick();
    await flushPromises();

    await clickDropdownItem('分配成员');
    await chooseSelectOption('.org-user-select', '张三');
    await clickButtonText('确定分配');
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

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '重复组');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('名称已存在');
  });

  it('无 user.manage 权限时隐藏新建按钮和操作列', async () => {
    mountView(setupStore(['settings.view']));
    await flushPromises();

    expect(bodyText()).not.toContain('新建团队');
    expect(bodyText()).not.toContain('更多');
    expect(document.querySelector('.el-table__row .el-dropdown')).toBeNull();
  });

  it('加载中显示骨架屏', async () => {
    mockedListOrgUnits.mockReturnValue(new Promise(() => {}));

    mountView(setupStore(['settings.view', 'user.manage']));

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedListOrgUnits.mockResolvedValue({ items: [] });

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('暂无组织单元');
  });

  it('用户列表加载失败显示警告但表格正常', async () => {
    mockedListUsers.mockRejectedValue(new Error('用户服务不可用'));

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('用户服务不可用');
    expect(bodyText()).toContain('平台组');
  });
});
