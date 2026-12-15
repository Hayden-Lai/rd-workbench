import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';
import { getProject, type ProjectDetail } from '../api/projects';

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

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
}));

vi.mock('../api/projects', () => ({
  listProjectOptions: vi.fn(),
  getProject: vi.fn(),
}));

vi.mock('../api/client', () => ({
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

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' }, query: {} }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);
const mockedGetProject = vi.mocked(getProject);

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

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: '1',
    taskId: '9',
    version: 1,
    text: '证'.repeat(50),
    links: [],
    attachmentIds: [],
    submittedAt: '2026-12-13T10:00:00Z',
    isLate: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

function makeProjectDetail(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P1',
    status: 'active',
    pm_id: 1,
    pm_name: '项目经理',
    member_count: 1,
    task_total: 0,
    task_accepted: 0,
    progress: 0,
    plan_start: null,
    plan_end: null,
    can_manage: false,
    show_points: false,
    deliverables: [],
    paused_at: null,
    created_at: '2026-12-01T00:00:00Z',
    members: [],
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
  mockedGetProject.mockResolvedValue(makeProjectDetail());
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('task detail start and evidence', () => {
  it('draft 负责人点击开始依次流转 todo 和 active', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    expect(wrapper.text()).toContain('开始');

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    expect(startButton).toBeDefined();
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(1, '9', 'todo');
    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(2, '9', 'active');
  });

  it('todo 负责人点击开始只调用 active', async () => {
    const task = makeTask({ status: 'todo' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'active');
  });

  it('无 task.progress 权限时不显示开始', async () => {
    const wrapper = mountView(makeTask({ status: 'draft' }), [], 1);
    await flushPromises();
    expect(wrapper.text()).not.toContain('开始');
  });

  it('当前用户是负责人且 owner-options 请求失败时显示当前用户姓名', async () => {
    const task = makeTask({ status: 'draft', ownerId: 1, ownerName: '' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    vi.mocked(listOwnerOptions).mockRejectedValue(new Error('403'));

    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('测试用户');
    expect(wrapper.text()).not.toContain('用户 1');
  });

  it('active 负责人可提交证据，提交后重新加载记录', async () => {
    const task = makeTask({ status: 'active' });
    const submitted = makeEvidence({
      id: '2',
      version: 2,
      text: '提交后的新证据'.padEnd(50, '字'),
    });

    vi.mocked(getTaskDetail)
      .mockResolvedValueOnce(task)
      .mockResolvedValueOnce(makeTask({ status: 'pending' }));
    vi.mocked(getEvidence)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([submitted]);
    vi.mocked(submitEvidence).mockResolvedValue(submitted);

    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);

    await textarea.setValue('证'.repeat(49));
    const submitButton = () =>
      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
    expect(submitButton()?.attributes('disabled')).toBeDefined();

    await textarea.setValue('证'.repeat(50));
    expect(submitButton()?.attributes('disabled')).toBeUndefined();

    await submitButton()?.trigger('click');
    await flushPromises();

    expect(vi.mocked(submitEvidence)).toHaveBeenCalledWith('9', {
      text: '证'.repeat(50),
    });
    expect(vi.mocked(getEvidence)).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-test="task-status"]').text()).toContain(
      '待验收',
    );
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      2,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
  });
});

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不出现编辑图标', async () => {
    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(
      false,
    );
  });

  it('取消草稿走 confirmDanger', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    expect(dropdown.exists()).toBe(true);
    dropdown.vm.$emit('command', 'cancel');
    await flushPromises();

    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
    await flushPromises();
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
      '9',
      'cancelled',
      '草稿或未开始任务取消',
    );
  });

  it('页面不再调用 window.prompt/confirm/alert', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(
      makeTask({ status: 'draft' }),
      ['task.progress'],
      1,
    );
    await flushPromises();

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      dropdown.vm.$emit('command', 'cancel');
      await flushPromises();
    }

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});

describe('task detail project link', () => {
  it('有 projectId 显示链接与名称', async () => {
    const task = makeTask({ projectId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('所属项目');
    expect(wrapper.text()).toContain('PRJ-001 研发工作台');

    const link = wrapper.findComponent(RouterLinkStub);
    expect(link.exists()).toBe(true);
    expect(link.props('to')).toBe('/projects/1');
  });

  it('getProject 失败显示「项目 #id」', async () => {
    const task = makeTask({ projectId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    mockedGetProject.mockRejectedValue(new Error('404'));
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('所属项目');
    expect(wrapper.text()).toContain('项目 #1');
    expect(wrapper.text()).not.toContain('PRJ-001');
  });

  it('无 projectId 不显示', async () => {
    const task = makeTask({ projectId: null });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).not.toContain('所属项目');
    expect(mockedGetProject).not.toHaveBeenCalled();
  });
});
