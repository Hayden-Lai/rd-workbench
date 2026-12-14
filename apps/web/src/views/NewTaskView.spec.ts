import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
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
}));

import NewTaskView from './NewTaskView.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask } from '../api/tasks';
import { useSessionStore } from '../stores/session';

const mockedTypes = vi.mocked(listWorkTypeOptions);
const mockedCreate = vi.mocked(createTask);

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

beforeEach(() => {
  vi.clearAllMocks();
  mockedTypes.mockResolvedValue(WORK_TYPES);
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
    const dateInputs = wrapper.findAll('input[type="date"]');
    await dateInputs[0]?.setValue('2026-12-15');
    await dateInputs[1]?.setValue('2026-12-20');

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
    const dateInputs = wrapper.findAll('input[type="date"]');
    await dateInputs[0]?.setValue('2026-12-15');
    await dateInputs[1]?.setValue('2027-01-10');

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
