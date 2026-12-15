import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DOMWrapper,
  flushPromises,
  mount,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
} from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
import { ApiError } from '../../api/client';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import type { Task } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

const messageMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

const permissionMocks = vi.hoisted(() => ({
  hasPermission: vi.fn(),
}));

const ganttCtorMock = vi.hoisted(() => vi.fn());

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock('frappe-gantt', () => {
  return {
    default: ganttCtorMock,
  };
});

vi.mock('../../../node_modules/frappe-gantt/dist/frappe-gantt.css', () => ({}));

vi.mock('element-plus', async () => {
  const actual = await vi.importActual<typeof import('element-plus')>(
    'element-plus',
  );
  return { ...actual, ElMessage: messageMocks };
});

vi.mock('../../api/projects', async () => {
  const actual = await vi.importActual<typeof import('../../api/projects')>(
    '../../api/projects',
  );
  return {
    ...actual,
    getProjectGantt: vi.fn(),
    setTaskPredecessor: vi.fn(),
    clearTaskPredecessor: vi.fn(),
  };
});

vi.mock('../../api/tasks', async () => {
  const actual = await vi.importActual<typeof import('../../api/tasks')>(
    '../../api/tasks',
  );
  return {
    ...actual,
    getTaskDetail: vi.fn(),
    updateTaskDates: vi.fn(),
  };
});

vi.mock('../../api/cycle-change', async () => {
  const actual = await vi.importActual<typeof import('../../api/cycle-change')>(
    '../../api/cycle-change',
  );
  return {
    ...actual,
    createCycleChangeRequest: vi.fn(),
    directAdjustCycle: vi.fn(),
  };
});

vi.mock('../../composables/usePermission', () => ({
  usePermission: () => ({
    hasPermission: permissionMocks.hasPermission,
  }),
}));

type MockFn = ReturnType<typeof vi.fn>;

interface GanttInstanceMock {
  change_view_mode: MockFn;
}

const mockedGantt = vi.mocked(Gantt);
const mockedGetProjectGantt = vi.mocked(getProjectGantt);
const mockedUpdateTaskDates = vi.mocked(updateTaskDates);
const mockedGetTaskDetail = vi.mocked(getTaskDetail);
const mockedCreateCycleChangeRequest = vi.mocked(createCycleChangeRequest);
const mockedDirectAdjustCycle = vi.mocked(directAdjustCycle);
const mockedSetTaskPredecessor = vi.mocked(setTaskPredecessor);
const mockedClearTaskPredecessor = vi.mocked(clearTaskPredecessor);

function makeTask(): Task {
  return {
    id: 100,
    taskNo: 'T-001',
    title: '任务A',
    status: 'draft',
    priority: 'P1',
    dueDate: '2025-03-14',
    progress: 0,
    category: '开发',
    planDays: 5,
    ownerName: '张三',
    periodMonth: '2025-03',
  };
}

function makeApiGanttTask(
  overrides: Partial<ApiGanttTask> = {},
): ApiGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeResponse(tasks: ApiGanttTask[]) {
  return {
    project: {
      id: 1,
      code: 'PRJ-001',
      name: '研发工作台',
      status: 'active',
    },
    can_manage: true,
    tasks,
  };
}

function makeFrappeTask(
  overrides: Partial<FrappeGanttTask> = {},
): FrappeGanttTask {
  return {
    id: '100',
    name: '实现登录接口（张三）',
    start: '2025-01-01',
    end: '2025-01-15',
    progress: 50,
    dependencies: '',
    custom_class: 'gantt-normal',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountGantt(
  overrides: {
    canManage?: boolean;
    status?: string;
    today?: string;
  } = {},
) {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: {
      projectId: '1',
      canManage: false,
      status: 'paused',
      today: '2025-01-10',
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function latestGanttArgs(): [
  HTMLElement | string,
  FrappeGanttTask[],
  FrappeGanttOptions,
] {
  const calls = mockedGantt.mock.calls;
  const args = calls[calls.length - 1];
  if (!args) throw new Error('Gantt 未被调用');
  return args as [HTMLElement | string, FrappeGanttTask[], FrappeGanttOptions];
}

function latestGanttOptions(): FrappeGanttOptions {
  return latestGanttArgs()[2];
}

function latestOnDateChange() {
  const options = latestGanttOptions();
  if (!options.on_date_change) throw new Error('未注册 on_date_change');
  return options.on_date_change;
}

function bodyButtonByText(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

beforeEach(() => {
  vi.clearAllMocks();
  ganttCtorMock.mockImplementation(() => ({
    change_view_mode: vi.fn(),
  }));
  mockedGetProjectGantt.mockReset();
  mockedUpdateTaskDates.mockReset();
  mockedGetTaskDetail.mockReset();
  mockedCreateCycleChangeRequest.mockReset();
  mockedDirectAdjustCycle.mockReset();
  mockedSetTaskPredecessor.mockReset();
  mockedClearTaskPredecessor.mockReset();
  permissionMocks.hasPermission.mockReset();
  messageMocks.success.mockReset();
  messageMocks.error.mockReset();
  routerMocks.push.mockReset();
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectGantt', () => {
  it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask(),
        makeApiGanttTask({
          id: 101,
          task_no: 'T-002',
          title: '实现鉴权接口',
          owner_id: 11,
          owner_name: '李四',
          status: 'todo',
          progress: 0,
          start_date: '2025-01-16',
          due_date: '2025-01-20',
          predecessor_task_id: 100,
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(1);
    expect(mockedGantt).toHaveBeenCalledTimes(1);

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');

    const tasks = firstCall[1] as FrappeGanttTask[] | undefined;
    const options = firstCall[2] as FrappeGanttOptions | undefined;

    expect(tasks ?? []).toHaveLength(2);
    expect(options?.readonly).toBe(true);
    expect(options?.view_mode).toBe('Day');
  });

  it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
    mockedGetProjectGantt.mockResolvedValue(makeResponse([]));

    const wrapper = mountGantt();
    await flushPromises();

    expect(mockedGantt).not.toHaveBeenCalled();
    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无可排期的任务');
  });

  it('切换视图调用 change_view_mode', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    const wrapper = mountGantt();
    await flushPromises();
    await nextTick();

    const weekLabel = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text() === '周');
    if (!weekLabel) throw new Error('未找到周按钮');
    await weekLabel.trigger('click');

    const firstResult = mockedGantt.mock.results[0];
    if (!firstResult) throw new Error('Gantt 未创建实例');
    const instance = firstResult.value as GanttInstanceMock | undefined;
    if (!instance) throw new Error('Gantt 实例为空');

    expect(instance.change_view_mode).toHaveBeenCalledWith('Week');
  });

  it('加载失败显示 ElAlert 错误信息', async () => {
    mockedGetProjectGantt.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '没有操作权限',
        status: 403,
      }),
    );

    const wrapper = mountGantt();
    await flushPromises();

    expect(wrapper.find('.el-alert').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有操作权限');
  });

  it('点击任务条跳转 /tasks/:id', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.on_click) throw new Error('未注册 on_click');

    const clickTask: FrappeGanttTask = {
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };
    options.on_click(clickTask);

    expect(routerMocks.push).toHaveBeenCalledWith('/tasks/100');
  });

  it('popup 内容对标题转义并显示前置延期天数', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          title: '<script>alert(1)</script>',
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.custom_popup_html) throw new Error('未注册 custom_popup_html');

    const task: FrappeGanttTask = {
      id: '100',
      name: '<script>alert(1)</script>（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };

    const popupHtml = options.custom_popup_html(task);

    expect(popupHtml).toContain('&lt;script&gt;');
    expect(popupHtml).toContain('前置延期 2 天');
    expect(popupHtml).not.toContain('<script>');
  });
});

describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );
    mockedUpdateTaskDates.mockResolvedValue(makeTask());

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedUpdateTaskDates).toHaveBeenCalledWith('100', {
      startDate: '2025-03-05',
      dueDate: '2025-03-14',
    });
    expect(messageMocks.success).toHaveBeenCalledWith('周期已更新');
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(true);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('调整周期');
    expect(document.body.textContent).not.toContain('申请周期变更');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('申请周期变更');
    expect(document.body.textContent).not.toContain('调整周期');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    const cancelButton = bodyButtonByText('取消');
    await cancelButton.trigger('click');
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('请求失败回滚', async () => {
    mockedUpdateTaskDates.mockRejectedValue(
      new ApiError({
        code: 'RULE_TASK_STATE_INVALID',
        message: '任务生效后开发周期字段已锁定，请通过周期变更调整',
        status: 422,
      }),
    );
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(messageMocks.error).toHaveBeenCalledWith(
      '任务生效后开发周期字段已锁定，请通过周期变更调整',
    );
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('无权限时 readonly true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    expect(latestGanttOptions().readonly).toBe(true);
  });

  it('已验收任务拖动回滚不发请求', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'accepted',
          progress: 80,
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const [, tasks] = latestGanttArgs();
    expect(tasks[0]?.custom_class).toContain('gantt-locked');

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
        custom_class: 'gantt-done gantt-locked',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('同一任务处理中忽略新拖拽', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    let resolveUpdate!: (value: Task) => void;
    mockedUpdateTaskDates.mockImplementation(
      () =>
        new Promise<Task>((resolve) => {
          resolveUpdate = resolve;
        }),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    const firstRun = onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-06T00:00:00+08:00'),
      new Date('2025-03-16T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    resolveUpdate(makeTask());
    await firstRun;
    await flushPromises();
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          predecessor_task_id: null,
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(1);
  });

  it('canManage=false 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });

  it('项目非 active 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: true, status: 'paused' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });
});
