import { afterEach, describe, expect, it } from 'vitest';
import {
  DOMWrapper,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import GanttPredecessorDialog from './GanttPredecessorDialog.vue';
import type { ProjectGanttTask } from '../../api/projects';

interface MountOverrides {
  modelValue?: boolean;
  task?: ProjectGanttTask | null;
  tasks?: ProjectGanttTask[];
}

interface PredecessorDialogExposed {
  availableTaskIds: number[];
  setPredecessorTaskId: (id: number | null) => void;
}

const mountedWrappers: VueWrapper[] = [];

function makeTask(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 0,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function mountDialog(overrides: MountOverrides = {}) {
  const currentTask =
    overrides.task === undefined
      ? makeTask({
          id: 1,
          task_no: 'T-001',
          predecessor_task_id: null,
        })
      : overrides.task;
  const tasks =
    overrides.tasks ??
    [
      currentTask,
      makeTask({
        id: 2,
        task_no: 'T-002',
        title: '任务B',
        status: 'active',
      }),
      makeTask({
        id: 3,
        task_no: 'T-003',
        title: '任务C',
        status: 'cancelled',
      }),
    ].filter((item): item is ProjectGanttTask => item !== null);

  const wrapper = mount(GanttPredecessorDialog, {
    attachTo: document.body,
    props: {
      modelValue: true,
      projectId: '1',
      task: currentTask,
      tasks,
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

function getExposed(wrapper: VueWrapper): PredecessorDialogExposed {
  return wrapper.vm as unknown as PredecessorDialogExposed;
}

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('GanttPredecessorDialog', () => {
  it('前置任务列表不含自身', () => {
    const wrapper = mountDialog();

    expect(getExposed(wrapper).availableTaskIds).toEqual([2]);
  });

  it('前置任务列表不含已取消任务', () => {
    const wrapper = mountDialog({
      tasks: [
        makeTask({ id: 1, status: 'active' }),
        makeTask({ id: 2, status: 'cancelled' }),
        makeTask({ id: 3, status: 'active' }),
      ],
    });

    expect(getExposed(wrapper).availableTaskIds).toEqual([3]);
  });

  it('未选前置任务时保存按钮禁用', async () => {
    mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: null,
      }),
    });
    await nextTick();

    expect(bodyButton('保存').element.disabled).toBe(true);
  });

  it('选择前置任务后保存按钮可用', async () => {
    const wrapper = mountDialog();
    await nextTick();

    getExposed(wrapper).setPredecessorTaskId(2);
    await nextTick();

    expect(bodyButton('保存').element.disabled).toBe(false);
  });

  it('点击保存触发 saved 事件', async () => {
    const wrapper = mountDialog();
    await nextTick();

    getExposed(wrapper).setPredecessorTaskId(2);
    await nextTick();

    await bodyButton('保存').trigger('click');

    expect(wrapper.emitted('saved')?.[0]).toEqual([
      { predecessorTaskId: 2, lagDays: 0 },
    ]);
  });

  it('已有前置时显示清除按钮', async () => {
    mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: 2,
        predecessor_lag_days: 2,
      }),
    });
    await nextTick();

    expect(bodyButton('清除前置')).toBeTruthy();
  });

  it('点击清除触发 cleared 事件', async () => {
    const wrapper = mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: 2,
      }),
    });
    await nextTick();

    await bodyButton('清除前置').trigger('click');

    expect(wrapper.emitted('cleared')).toBeTruthy();
  });
});
