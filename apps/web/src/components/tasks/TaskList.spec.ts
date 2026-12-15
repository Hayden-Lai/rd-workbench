import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';

const TASK_ACTIVE = {
  id: 1,
  taskNo: 'T-1',
  title: '进行中的任务',
  status: 'active',
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 30,
  category: 'A',
  planDays: 2,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_BLOCKED = {
  id: 2,
  taskNo: 'T-2',
  title: '阻塞的任务',
  status: 'blocked',
  priority: 'P0',
  dueDate: '2026-12-18',
  progress: 50,
  category: 'B',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_DRAFT = {
  id: 3,
  taskNo: 'T-3',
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

const TASK_PENDING = {
  id: 4,
  taskNo: 'T-4',
  title: '待验收任务',
  status: 'pending',
  priority: 'P3',
  dueDate: '2026-12-21',
  progress: 80,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

function createWrapper(
  taskItems: Task[],
  extraProps: Partial<{
    total: number;
    page: number;
    pageSize: number;
    emptyText: string;
    loading: boolean;
  }> = {},
) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.permissions = ['task.progress'];

  return mount(TaskList, {
    props: { tasks: taskItems, ...extraProps },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
    attachTo: document.body,
  });
}

async function openRowMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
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
  vi.restoreAllMocks();
  installResizeObserver();
  document.body.replaceChildren();
});

describe('TaskList', () => {
  it('渲染任务行、状态标签颜色与操作按钮', async () => {
    const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]);
    await flushPromises();

    expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('T-1');
    expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain(
      'status-dot--active',
    );
    expect(wrapper.find('[data-task-id="2"] .status-dot').classes()).toContain(
      'status-dot--blocked',
    );

    await openRowMenu(wrapper, 1);
    await openRowMenu(wrapper, 2);

    expect(wrapper.text()).toContain('更新进度');
    expect(wrapper.text()).toContain('阻塞');
    expect(wrapper.text()).toContain('解除阻塞');
    expect(wrapper.text()).toContain('提交验收');
  });

  it('空态显示提示', async () => {
    const wrapper = createWrapper([], { emptyText: '暂无任务' });
    await flushPromises();
    expect(wrapper.text()).toContain('暂无任务');
  });

  it('草稿任务显示开始按钮和取消任务菜单项', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    await flushPromises();

    expect(wrapper.text()).toContain('开始');

    await openRowMenu(wrapper, 3);
    expect(wrapper.text()).toContain('取消任务');
  });

  it('待验收任务不显示操作按钮', async () => {
    const wrapper = createWrapper([TASK_PENDING]);
    await flushPromises();

    expect(wrapper.text()).not.toContain('更新进度');
    expect(wrapper.text()).not.toContain('阻塞');
    expect(wrapper.text()).not.toContain('提交验收');
    expect(wrapper.text()).not.toContain('取消任务');
    expect(wrapper.text()).not.toContain('开始');
  });

  it('点击取消任务 emit cancel 事件', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    await flushPromises();
    await openRowMenu(wrapper, 3);

    const cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');

    expect(wrapper.emitted('cancel')?.[0]?.[0]).toEqual(TASK_DRAFT);
  });

  it('分页变化 emit page-change 事件', async () => {
    const wrapper = createWrapper([TASK_ACTIVE], {
      total: 50,
      page: 1,
      pageSize: 20,
    });
    await flushPromises();

    const nextButton = wrapper.find('.el-pagination .btn-next');
    await nextButton.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({
      page: 2,
      pageSize: 20,
    });
  });
});
