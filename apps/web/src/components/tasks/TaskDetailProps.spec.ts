import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
    constructor(params: {
      code: string;
      message: string;
      status: number;
      details?: Record<string, unknown>;
      requestId?: string;
    }) {
      super(params.message);
      this.name = 'ApiError';
      this.code = params.code;
      this.status = params.status;
      this.details = params.details;
      this.requestId = params.requestId;
    }
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountProps(
  task: TaskDetail,
  props: { canEditTask: boolean; canEditCycle: boolean } = {
    canEditTask: false,
    canEditCycle: false,
  },
) {
  const wrapper = mount(TaskDetailProps, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        Teleport: true,
      },
    },
    props: {
      task,
      extra: { workTypeName: '', createdBy: null },
      canEditTask: props.canEditTask,
      canEditCycle: props.canEditCycle,
      crossMonth: null,
      ownerOptions: makeOwnerOptions(),
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  successSpy.mockClear();
  vi.mocked(patch).mockResolvedValue({});
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('TaskDetailProps', () => {
  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.text()).toContain('P1');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(
      makeTask({ status: 'draft', planDays: 2 }),
      {
        canEditTask: true,
        canEditCycle: true,
      },
    );
    await flushPromises();

    const row = wrapper.find('[data-test="prop-planDays"]');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    await flushPromises();

    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { plan_days: 3 },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
