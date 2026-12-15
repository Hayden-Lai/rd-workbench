import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
}));
vi.mock('../api/work-types', () => ({
  listWorkTypeOptions: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  createTask: vi.fn(),
  listOwnerOptions: vi.fn(),
}));

import NewTaskView from './NewTaskView.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask, listOwnerOptions } from '../api/tasks';
import { useSessionStore } from '../stores/session';

const mockedTypes = vi.mocked(listWorkTypeOptions);
const mockedCreate = vi.mocked(createTask);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);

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
  session.permissions = ['task.create', 'mywork.view'];
  return mount(NewTaskView, { global: { plugins: [pinia] } });
}

function extractMonth(text: string): string {
  return text.match(/\d{4}-\d{2}/)?.[0] ?? '';
}

async function ensurePanelOpen(picker: VueWrapper): Promise<void> {
  if (picker.find('.date-range-panel').exists()) {
    return;
  }
  await picker.find('.date-range-trigger').trigger('click');
  await flushPromises();
}

async function pickDate(picker: VueWrapper, dateStr: string): Promise<void> {
  await ensurePanelOpen(picker);

  const targetMonth = dateStr.slice(0, 7);
  const monthElement = picker.find('.date-range-month');
  if (!monthElement.exists()) {
    throw new Error('找不到日期范围面板的月份显示');
  }

  let currentMonth = extractMonth(monthElement.text());
  let guard = 0;
  while (currentMonth !== targetMonth && guard < 24) {
    if (currentMonth < targetMonth) {
      await picker.find('.date-range-next').trigger('click');
    } else {
      await picker.find('.date-range-prev').trigger('click');
    }
    await flushPromises();
    currentMonth = extractMonth(picker.find('.date-range-month').text());
    guard += 1;
  }

  const dayButton = picker.find(`button[aria-label="${dateStr}"]`);
  if (!dayButton.exists()) {
    throw new Error(`日历面板中没有日期 ${dateStr}`);
  }
  await dayButton.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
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
});

describe('new task validation', () => {
  it('优先级下拉包含 P0-P3，无 DoD 时禁用提交并提示', async () => {
    const wrapper = mountView();
    await flushPromises();

    const selects = wrapper.findAll('select');
    const priorityOptions = selects[1]?.findAll('option').map((option) => option.text());
    expect(priorityOptions).toEqual(['P0', 'P1', 'P2', 'P3']);

    await selects[0]?.setValue('B_S');
    await wrapper.find('input').setValue('支持任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2026-12-20');

    expect(wrapper.text()).toContain('请先完善 DoD 验收标准');
    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeDefined();
  });

  it('选择工作类型带出 DoD；跨月合计正确后可提交', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.findAll('select')[0]?.setValue('A_S');
    expect(wrapper.findAll('input').some((input) => input.element.value === '代码')).toBe(true);

    await wrapper.find('input').setValue('跨月任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2027-01-10');

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0]?.setValue('5');

    const allocInputs = wrapper.findAll('input[type="number"]').slice(1);
    expect(allocInputs).toHaveLength(2);
    await allocInputs[0]?.setValue('3');
    await allocInputs[1]?.setValue('2');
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

    const ownerSelect = wrapper.findAll('select')[2];
    if (!ownerSelect) {
      throw new Error('负责人下拉框未渲染');
    }

    const options = ownerSelect.findAll('option').map((option) => option.text());
    expect(options).toEqual(['爱丽丝', '鲍勃']);
    expect(ownerSelect.element.value).toBe('7');
  });

  it('选择另一人后提交，createTask 收到该人 id', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.findAll('select')[0]?.setValue('A_S');
    await wrapper.find('input').setValue('指派任务');

    const picker = wrapper.findComponent(DateRangePicker);
    await pickDate(picker, '2026-12-15');
    await pickDate(picker, '2026-12-20');

    const ownerSelect = wrapper.findAll('select')[2];
    if (!ownerSelect) {
      throw new Error('负责人下拉框未渲染');
    }
    await ownerSelect.setValue('8');

    const submit = wrapper
      .findAll('button')
      .find((button) => button.text() === '创建任务');
    expect(submit?.attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith(expect.objectContaining({ ownerId: 8 }));
  });
});
