import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { Task } from '../api/tasks';

vi.mock('../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  transitionTask: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyWorkView from './MyWorkView.vue';
import { getMyPlan } from '../api/plans';
import {
  blockTask,
  listTasks,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import { confirmDanger } from '@/utils/confirm';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedTasks = vi.mocked(listTasks);
const mockedUpdateProgress = vi.mocked(updateProgress);
const mockedTransitionTask = vi.mocked(transitionTask);
const mockedBlockTask = vi.mocked(blockTask);
const mockedConfirmDanger = vi.mocked(confirmDanger);

type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';

const PLAN = {
  id: 1,
  month: '2026-12',
  status: 'draft' as const,
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TASK_ACTIVE = {
  id: 1,
  taskNo: 'T-1',
  title: '任务一',
  status: 'active',
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 10,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASKS = {
  items: [TASK_ACTIVE],
  page: 1,
  pageSize: 20,
  total: 1,
};

const DRAFT_TASK = {
  id: 2,
  taskNo: 'T-2',
  title: '草稿任务',
  status: 'draft',
  priority: 'P2',
  dueDate: '2026-12-22',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const wrappers: VueWrapper[] = [];

function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;
  session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  const wrapper = mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus, router],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
    attachTo: document.body,
  });

  wrappers.push(wrapper);
  return wrapper;
}

async function openTaskTab(wrapper: VueWrapper): Promise<void> {
  const taskTab = wrapper
    .findAll('.el-tabs__item')
    .find((item) => item.text().trim() === '任务');
  await taskTab?.trigger('click');
  await nextTick();
  await flushPromises();
}

async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await nextTick();
  await flushPromises();
}

function findMenuItem(wrapper: VueWrapper, text: string) {
  const items = wrapper
    .findAll('.el-dropdown-menu__item')
    .filter((item) => item.text().includes(text));
  return items[items.length - 1];
}

function installResizeObserver(): void {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedPlan.mockResolvedValue(PLAN);
  mockedTasks.mockResolvedValue(TASKS);
  mockedUpdateProgress.mockResolvedValue(TASK_ACTIVE);
  mockedTransitionTask.mockResolvedValue(DRAFT_TASK);
  mockedBlockTask.mockResolvedValue(TASK_ACTIVE);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('确认计划');

    await openTaskTab(wrapper);
    expect(wrapper.find('.task-list').exists()).toBe(true);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );

    const boardTab = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '看板');
    await boardTab?.trigger('click');
    await flushPromises();
    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthInput = wrapper.find('.my-work-month input');
    await monthInput.setValue('2026-11');
    await monthInput.trigger('change');
    await nextTick();
    await flushPromises();

    expect(mockedPlan).toHaveBeenLastCalledWith('2026-11');
    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledTimes(1);
    const taskParams = mockedTasks.mock.calls[0]?.[0];
    expect(taskParams).toBeDefined();
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });

  it('更新进度对话框提交调用接口一次且参数正确', async () => {
    const successSpy = vi.spyOn(ElMessage, 'success');
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    const input = wrapper.find('.el-input-number input');
    await input.setValue('50');
    await input.trigger('input');
    await nextTick();
    await flushPromises();

    const saveButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '保存');
    await saveButton?.trigger('click');
    await flushPromises();

    expect(mockedUpdateProgress).toHaveBeenCalledTimes(1);
    expect(mockedUpdateProgress).toHaveBeenCalledWith('1', 50);
    expect(successSpy).toHaveBeenCalled();
  });

  it('阻塞原因少于 5 字提交按钮禁用', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);
    await openMoreMenu(wrapper, 1);

    const blockItem = findMenuItem(wrapper, '阻塞');
    await blockItem?.trigger('click');
    await flushPromises();

    const reasonInput = wrapper.find('.block-reason-form-item textarea');
    await reasonInput.setValue('太短了');
    await nextTick();
    await flushPromises();

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    expect(submitButton?.element.disabled).toBe(true);
    expect(mockedBlockTask).not.toHaveBeenCalled();
  });

  it('取消草稿任务确认后才调用接口、取消确认不调用', async () => {
    mockedTasks.mockResolvedValue({
      items: [DRAFT_TASK],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    mockedConfirmDanger.mockResolvedValueOnce(false);
    await openMoreMenu(wrapper, 2);
    let cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();
    expect(mockedTransitionTask).not.toHaveBeenCalled();

    mockedConfirmDanger.mockResolvedValueOnce(true);
    await openMoreMenu(wrapper, 2);
    cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();

    expect(mockedTransitionTask).toHaveBeenCalledTimes(1);
    expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
  });

  it('页面不再调用 window.prompt/confirm', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => false);

    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});
