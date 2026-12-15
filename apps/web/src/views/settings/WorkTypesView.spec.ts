import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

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

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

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
  return mount(WorkTypesView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.findAll('tbody tr')).toHaveLength(ITEMS.length);
    expect(wrapper.text()).toContain('A 类');
    expect(wrapper.text()).toContain('B 类');
    expect(wrapper.text()).toContain('C 类');
    expect(wrapper.text()).toContain('D 类');
    expect(wrapper.text()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    expect(systemRow?.text()).not.toContain('编辑');
    expect(systemRow?.text()).not.toContain('删除');

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    expect(customRow?.text()).toContain('编辑');
    expect(customRow?.text()).toContain('删除');
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    const disable = systemRow
      ?.findAll('button')
      .find((button) => button.text() === '停用');
    await disable?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    const remove = customRow
      ?.findAll('button')
      .find((button) => button.text() === '删除');
    await remove?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '新增工作类型')?.trigger('click');
    await flushPromises();
    const form = wrapper.find('.work-type-form');
    const inputs = form.findAll('input');
    await inputs[0]?.setValue('CUSTOM_2');
    await inputs[1]?.setValue('A');
    await inputs[2]?.setValue('新增类型');
    await inputs[3]?.setValue('9');
    await inputs[4]?.setValue('1.5');
    await form.trigger('submit');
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
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置工作类型');
  });
});
