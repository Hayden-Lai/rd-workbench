import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));
vi.mock('../../api/work-types', () => ({
  listWorkTypes: vi.fn(),
  createWorkType: vi.fn(),
  updateWorkType: vi.fn(),
  deleteWorkType: vi.fn(),
}));

import WorkTypesView from './WorkTypesView.vue';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
} from '../../api/work-types';
import { confirmDanger } from '../../utils/confirm';
import type { WorkType } from '../../api/work-types';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listWorkTypes);
const mockedCreate = vi.mocked(createWorkType);
const mockedUpdate = vi.mocked(updateWorkType);
const mockedDelete = vi.mocked(deleteWorkType);
const mockedConfirm = vi.mocked(confirmDanger);

const mounted: Array<{ unmount: () => void }> = [];

function workType(overrides: Partial<WorkType>): WorkType {
  return {
    id: 1,
    code: 'A_DEV',
    name: '开发任务',
    category: 'A',
    fixedPoints: 10,
    defaultDays: 1,
    acceptMode: 'full',
    dodTemplate: [],
    isSystem: true,
    isActive: true,
    ...overrides,
  };
}

const ITEMS: WorkType[] = [
  ...Array.from({ length: 7 }, (_, index) =>
    workType({
      id: index + 1,
      code: `A_${index + 1}`,
      name: `A 类型 ${index + 1}`,
      category: 'A',
    }),
  ),
  ...Array.from({ length: 5 }, (_, index) =>
    workType({
      id: 10 + index,
      code: `B_${index + 1}`,
      name: `B 类型 ${index + 1}`,
      category: 'B',
      fixedPoints: 5,
    }),
  ),
  ...Array.from({ length: 4 }, (_, index) =>
    workType({
      id: 20 + index,
      code: `C_${index + 1}`,
      name: `C 类型 ${index + 1}`,
      category: 'C',
      fixedPoints: 8,
    }),
  ),
  workType({ id: 30, code: 'D_1', name: 'D 类型 1', category: 'D' }),
  workType({ id: 31, code: 'W4_1', name: 'W4 类型 1', category: 'W4' }),
  workType({
    id: 100,
    code: 'CUSTOM_1',
    name: '自定义类型',
    category: 'A',
    isSystem: false,
  }),
];

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  const wrapper = mount(WorkTypesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

function rowByText(text: string): HTMLElement | undefined {
  return tableRows().find((row) => (row.textContent ?? '').includes(text));
}

async function clickButtonText(text: string): Promise<void> {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button'),
  ).find((element) =>
    (element.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

function isPopperVisible(element: HTMLElement): boolean {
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
  ).filter((element) => isPopperVisible(element));
}

async function waitForVisibleDropdownItems(): Promise<void> {
  await vi.waitFor(() => {
    if (visibleDropdownItems().length === 0) {
      throw new Error('未找到可见下拉菜单项');
    }
  });
}

async function resolveDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  });
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  return item;
}

async function clickRowMore(row: HTMLElement): Promise<void> {
  // 关闭之前可能打开的下拉菜单，避免菜单项残留
  document.body.click();
  await nextTick();
  await flushPromises();

  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw new Error('行内未找到更多按钮');
  button.click();
  await nextTick();
  await flushPromises();
  await waitForVisibleDropdownItems();
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await resolveDropdownItem(text);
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

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    mountView();
    await flushPromises();

    expect(tableRows()).toHaveLength(ITEMS.length);
    expect(bodyText()).toContain('A 类');
    expect(bodyText()).toContain('B 类');
    expect(bodyText()).toContain('C 类');
    expect(bodyText()).toContain('D 类');
    expect(bodyText()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    let menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(false);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(false);

    await clickRowMore(systemRow!);

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(true);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(true);
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    await clickDropdownItem('停用');
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'CUSTOM_2',
      category: 'A',
      name: '新增类型',
      fixedPoints: 9,
      defaultDays: 1.5,
      acceptMode: 'sample',
    });
  });

  it('ApiError 显示错误状态', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '无权访问工作类型',
        status: 403,
      }),
    );
    mountView();
    await flushPromises();

    expect(bodyText()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    mountView([]);
    await flushPromises();

    expect(bodyText()).toContain('无权限配置工作类型');
  });

  it('加载中显示骨架屏', async () => {
    mockedList.mockReturnValue(new Promise(() => {}));

    mountView();

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue([]);

    mountView();
    await flushPromises();

    expect(bodyText()).toContain('暂无工作类型');
  });

  it('删除取消时不调用 deleteWorkType', async () => {
    mockedConfirm.mockResolvedValue(false);

    mountView();
    await flushPromises();

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');

    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('保存成功后显示成功提示', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('保存成功');
  });
});
