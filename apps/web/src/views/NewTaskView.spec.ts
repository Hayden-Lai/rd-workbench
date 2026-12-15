import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));
const useRouteMock = vi.hoisted(() => vi.fn());

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
  useRoute: useRouteMock,
}));
vi.mock('../api/work-types', () => ({
  listWorkTypeOptions: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  createTask: vi.fn(),
  listOwnerOptions: vi.fn(),
}));
vi.mock('../api/projects', () => ({
  listProjectOptions: vi.fn(),
}));
vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import NewTaskView from './NewTaskView.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask, listOwnerOptions } from '../api/tasks';
import { listProjectOptions } from '../api/projects';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';
import { useRoute } from 'vue-router';

const mockedTypes = vi.mocked(listWorkTypeOptions);
const mockedCreate = vi.mocked(createTask);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);
const mockedProjectOptions = vi.mocked(listProjectOptions);
const mockedUseRoute = vi.mocked(useRoute);
const mockedConfirmDanger = vi.mocked(confirmDanger);

const WORK_TYPES = [
  {
    id: 1,
    code: 'A_S',
    name: '开发',
    category: 'A',
    fixedPoints: 7,
    defaultDays: 5,
    acceptMode: 'full',
    dodTemplate: [{ deliverable: '代码', criteria: '评审通过', evidenceReq: 'PR' }],
  },
  {
    id: 2,
    code: 'B_S',
    name: '支持',
    category: 'B',
    fixedPoints: 7,
    defaultDays: 2,
    acceptMode: 'sample',
    dodTemplate: [],
  },
];

const OWNER_OPTIONS = [
  {
    id: 7,
    displayName: '爱丽丝',
    orgUnitName: null,
    roles: ['engineer'],
  },
  {
    id: 8,
    displayName: '鲍勃',
    orgUnitName: null,
    roles: ['engineer'],
  },
];

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.user = {
    id: 7,
    username: 'alice',
    displayName: '爱丽丝',
    mustChangePassword: false,
  };
  session.permissions = ['task.create', 'mywork.view', 'project.view'];
  return mount(NewTaskView, {
    global: { plugins: [pinia, ElementPlus] },
    attachTo: document.body,
  });
}

async function openElSelect(
  wrapper: VueWrapper,
  selectIndex: number,
): Promise<HTMLElement[]> {
  const selects = wrapper.findAllComponents({ name: 'ElSelect' });
  const select = selects[selectIndex];
  if (!select) {
    throw new Error(`找不到第 ${selectIndex} 个 el-select`);
  }
  // 点击触发下拉
  await select.find('.el-select__wrapper').trigger('click');
  // 获取该 select 的 aria-controls，精确定位下拉菜单
  const input = select.find('input');
  const ariaControls = input.attributes('aria-controls');
  if (!ariaControls) {
    throw new Error('el-select 缺少 aria-controls 属性');
  }
  // 等待下拉菜单出现在 body 中
  await vi.waitFor(() => {
    const dropdown = document.getElementById(ariaControls);
    expect(dropdown).toBeTruthy();
    expect(dropdown?.querySelectorAll('.el-select-dropdown__item').length).toBeGreaterThan(0);
  });
  const dropdown = document.getElementById(ariaControls);
  if (!dropdown) {
    throw new Error('下拉菜单未找到');
  }
  return Array.from(
    dropdown.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
}

async function clickOption(options: HTMLElement[], text: string): Promise<void> {
  const target = options.find((option) =>
    (option.textContent ?? '').trim().includes(text),
  );
  if (!target) {
    throw new Error(`下拉中没有选项 ${text}`);
  }
  target.click();
  await flushPromises();
}

async function setElSelectValue(
  wrapper: VueWrapper,
  selectIndex: number,
  text: string,
): Promise<void> {
  const options = await openElSelect(wrapper, selectIndex);
  await clickOption(options, text);
}

async function setDateRange(
  wrapper: VueWrapper,
  start: string,
  end: string,
): Promise<void> {
  const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
  if (!datePicker.exists()) {
    throw new Error('找不到日期选择器');
  }
  datePicker.vm.$emit('update:modelValue', [start, end]);
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  document.body.replaceChildren();
  mockedTypes.mockResolvedValue(WORK_TYPES);
  mockedOwnerOptions.mockResolvedValue(OWNER_OPTIONS);
  mockedCreate.mockResolvedValue({
    id: 9,
    taskNo: 'T-9',
    title: '任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 5,
    ownerName: '爱丽丝',
    periodMonth: '2026-12',
  });
  mockedProjectOptions.mockResolvedValue([
    { id: 1, code: 'PRJ-001', name: '研发工作台' },
    { id: 2, code: 'PRJ-002', name: '网关项目' },
  ]);
  mockedUseRoute.mockReturnValue(
    { query: {} } as unknown as ReturnType<typeof useRoute>,
  );
  mockedConfirmDanger.mockResolvedValue(false);
});

describe('new task validation', () => {
  it('优先级下拉包含 P0-P3，无 DoD 时禁用提交并提示', async () => {
    const wrapper = mountView();
    await flushPromises();

    const priorityOptions = await openElSelect(wrapper, 1);
    const priorityLabels = priorityOptions
      .map((option) => option.textContent?.trim() ?? '')
      .filter(Boolean);
    expect(priorityLabels).toEqual(['P0', 'P1', 'P2', 'P3']);
    await clickOption(priorityOptions, 'P2');

    await setElSelectValue(wrapper, 0, 'B_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('支持任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');

    expect(wrapper.text()).toContain('请先完善 DoD 验收标准');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    if (!submit) {
      throw new Error('找不到创建任务按钮');
    }
    await submit.trigger('click');
    await flushPromises();

    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('选择工作类型带出 DoD；跨月合计正确后可提交', async () => {
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    expect(
      wrapper
        .findAll('input')
        .some((input) => (input.element as HTMLInputElement).value === '代码'),
    ).toBe(true);

    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('跨月任务');
    await setDateRange(wrapper, '2026-12-15', '2027-01-10');
    await flushPromises();

    const numberInputs = wrapper.findAllComponents({ name: 'ElInputNumber' });
    expect(numberInputs.length).toBeGreaterThanOrEqual(3);

    await numberInputs[0]?.find('input').setValue('5');
    await flushPromises();

    const allocInputs = numberInputs.slice(1, 3);
    await allocInputs[0]?.find('input').setValue('3');
    await allocInputs[1]?.find('input').setValue('2');
    await flushPromises();

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/tasks/9');
  });
});

describe('new task assignee', () => {
  it('渲染负责人选项并默认选中当前登录人', async () => {
    const wrapper = mountView();
    await flushPromises();

    const ownerSelect = wrapper.findAllComponents({ name: 'ElSelect' })[2];
    if (!ownerSelect) {
      throw new Error('负责人下拉框未渲染');
    }

    expect(ownerSelect.props('modelValue')).toBe(7);

    const options = await openElSelect(wrapper, 2);
    const labels = options
      .map((option) => option.textContent?.trim() ?? '')
      .filter(Boolean);
    expect(labels).toEqual(['爱丽丝', '鲍勃']);
  });

  it('选择另一人后提交，createTask 收到该人 id', async () => {
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('指派任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');
    await setElSelectValue(wrapper, 2, '鲍勃');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith(expect.objectContaining({ ownerId: 8 }));
  });
});

describe('new task field errors', () => {
  it('页面打开时不显示必填错误，点击提交后显示', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).not.toContain('该字段为必填项');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    if (!submit) {
      throw new Error('找不到创建任务按钮');
    }
    await submit.trigger('click');
    // 等待错误信息渲染
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('该字段为必填项');
    });
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('填写必填字段后错误消失', async () => {
    const wrapper = mountView();
    await flushPromises();

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    if (!submit) {
      throw new Error('找不到创建任务按钮');
    }
    await submit.trigger('click');
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('该字段为必填项');
    });

    const titleItem = wrapper.get('[data-testid="task-title-item"]');
    expect(titleItem.text()).toContain('该字段为必填项');

    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('修复标题');
    await flushPromises();

    expect(titleItem.text()).not.toContain('该字段为必填项');
  });
});

describe('new task dod editor', () => {
  it('删除 DoD 条目需要二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await flushPromises();

    expect(
      wrapper
        .findAll('input')
        .some((input) => (input.element as HTMLInputElement).value === '代码'),
    ).toBe(true);

    const deleteButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '删除');
    if (!deleteButton) {
      throw new Error('找不到删除按钮');
    }
    await deleteButton.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(
      wrapper
        .findAll('input')
        .some((input) => (input.element as HTMLInputElement).value === '代码'),
    ).toBe(true);
  });
});

describe('new task project select', () => {
  it('A 类显示所属项目下拉，非 A 类不显示', async () => {
    const wrapper = mountView();
    await flushPromises();

    // 默认未选工作类型，不显示
    expect(wrapper.text()).not.toContain('所属项目');

    // 选择 A 类
    await setElSelectValue(wrapper, 0, 'A_S');
    await flushPromises();
    expect(wrapper.text()).toContain('所属项目');

    // 切换到 B 类
    await setElSelectValue(wrapper, 0, 'B_S');
    await flushPromises();
    expect(wrapper.text()).not.toContain('所属项目');
  });

  it('提交带 project_id', async () => {
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('项目任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');
    await setElSelectValue(wrapper, 3, 'PRJ-001 研发工作台');

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({ project_id: 1 }),
    );
  });

  it('?project_id 预选', async () => {
    mockedUseRoute.mockReturnValue({
      query: { project_id: '1' },
    } as unknown as ReturnType<typeof useRoute>);
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await flushPromises();

    const projectSelect = wrapper.findAllComponents({ name: 'ElSelect' })[3];
    expect(projectSelect?.props('modelValue')).toBe(1);
  });

  it('选项请求失败不显示下拉且仍可提交', async () => {
    mockedProjectOptions.mockRejectedValue(new Error('network'));
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('无项目任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');

    expect(wrapper.text()).not.toContain('所属项目');

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(mockedCreate).not.toHaveBeenCalledWith(
      expect.objectContaining({ project_id: expect.anything() }),
    );
  });
});
