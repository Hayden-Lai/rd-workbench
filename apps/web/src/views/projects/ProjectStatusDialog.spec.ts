import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type PropType } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    default: actual.default,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/projects', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/projects')>();
  return {
    ...actual,
    pauseProject: vi.fn(),
    resumeProject: vi.fn(),
    completeProject: vi.fn(),
    reopenProject: vi.fn(),
    cancelProject: vi.fn(),
  };
});

const mockedPauseProject = vi.mocked(pauseProject);
const mockedResumeProject = vi.mocked(resumeProject);
const mockedCompleteProject = vi.mocked(completeProject);
const mockedReopenProject = vi.mocked(reopenProject);
const mockedCancelProject = vi.mocked(cancelProject);

type StatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const ModelDialogHarness = defineComponent({
  name: 'ProjectStatusDialogHarness',
  props: {
    action: {
      type: String as PropType<StatusAction>,
      required: true,
    },
    project: {
      type: Object as PropType<ProjectDetail>,
      required: true,
    },
  },
  emits: ['done'],
  setup(props, { emit }) {
    const visible = ref(true);

    function onUpdateModelValue(value: boolean): void {
      visible.value = value;
    }

    function onDone(result?: ProjectStatusResult): void {
      emit('done', result);
    }

    return () =>
      h(ProjectStatusDialog, {
        action: props.action,
        project: props.project,
        modelValue: visible.value,
        'onUpdate:modelValue': onUpdateModelValue,
        onDone,
      });
  },
});

function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 2,
    task_total: 3,
    task_accepted: 1,
    progress: 71,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
    deliverables: [
      { text: '需求文档', done: true },
      { text: '接口文档', done: false },
    ],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [
      {
        user_id: 10,
        display_name: '张三',
        member_role: 'member',
        is_pm: true,
        open_task_count: 2,
      },
      {
        user_id: 11,
        display_name: '李四',
        member_role: 'observer',
        is_pm: false,
        open_task_count: 0,
      },
    ],
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountDialog(
  action: StatusAction,
  project: ProjectDetail = makeProject(),
) {
  const wrapper = mount(ModelDialogHarness, {
    attachTo: document.body,
    props: {
      action,
      project,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function dialogElement(): HTMLElement | null {
  return document.body.querySelector('.project-status-dialog');
}

function isDialogVisible(): boolean {
  const dialog = dialogElement();
  if (!dialog) return false;
  const overlay = dialog.closest('.el-overlay');
  if (overlay instanceof HTMLElement) {
    return overlay.style.display !== 'none';
  }
  return true;
}

async function setReason(text: string): Promise<void> {
  const dialog = dialogElement();
  if (!dialog) throw new Error('project status dialog not found');
  const textarea = dialog.querySelector('textarea');
  if (!textarea) throw new Error('textarea not found');
  (textarea as HTMLTextAreaElement).value = text;
  textarea.dispatchEvent(new Event('input'));
  await nextTick();
}

async function clickButton(label: string): Promise<void> {
  const dialog = dialogElement();
  if (!dialog) throw new Error('project status dialog not found');
  const buttons = Array.from(dialog.querySelectorAll('button'));
  const button = buttons.find((item) =>
    (item.textContent ?? '').trim().includes(label),
  );
  if (!button) throw new Error(`button ${label} not found`);
  button.dispatchEvent(new Event('click'));
  await flushPromises();
  await nextTick();
}

beforeEach(() => {
  vi.clearAllMocks();
  // Element Plus teleport 到 body，需要使用真实 DOM。
  document.body.innerHTML = '';

  mockedPauseProject.mockReset();
  mockedResumeProject.mockReset();
  mockedCompleteProject.mockReset();
  mockedReopenProject.mockReset();
  mockedCancelProject.mockReset();

  mockedPauseProject.mockResolvedValue(makeProject());
  mockedResumeProject.mockResolvedValue({
    project: makeProject(),
    shifted_task_ids: [],
    needs_manual_adjust: [],
    shift_workdays: 0,
  });
  mockedCompleteProject.mockResolvedValue(makeProject());
  mockedReopenProject.mockResolvedValue(makeProject());
  mockedCancelProject.mockResolvedValue({
    project: makeProject(),
    cancelled_task_ids: [],
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('ProjectStatusDialog', () => {
  it('pause 原因必填校验：过短不提交', async () => {
    mountDialog('pause');
    await nextTick();
    await setReason('a');
    await clickButton('确定');

    expect(mockedPauseProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('必须填写原因');
  });

  it('pause 提交参数正确', async () => {
    mountDialog('pause');
    await nextTick();
    await setReason('客户项目暂停');
    await clickButton('确定');

    expect(mockedPauseProject).toHaveBeenCalledWith(1, '客户项目暂停');
    expect(ElMessage.success).toHaveBeenCalledWith('项目已暂停');
  });

  it('complete 原因选填默认值', async () => {
    mountDialog('complete');
    await nextTick();
    await clickButton('确定');

    expect(mockedCompleteProject).toHaveBeenCalledWith(1, '项目完成');
    expect(ElMessage.success).toHaveBeenCalledWith('项目已完成');
  });

  it('reopen 原因必填校验：过短不提交', async () => {
    mountDialog('reopen');
    await nextTick();
    await setReason('a');
    await clickButton('确定');

    expect(mockedReopenProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('必须填写原因');
  });

  it('resume needs_manual_adjust 展示', async () => {
    const statusResult: ProjectStatusResult = {
      project: makeProject(),
      shifted_task_ids: [],
      needs_manual_adjust: [102],
      shift_workdays: 0,
    };
    mockedResumeProject.mockResolvedValue(statusResult);

    const wrapper = mountDialog('resume');
    await nextTick();
    await setReason('恢复项目');
    await clickButton('确定');

    expect(mockedResumeProject).toHaveBeenCalledWith(1, '恢复项目');
    expect(document.body.textContent).toContain(
      '以下任务跨月或已到期，请手动调整周期',
    );
    expect(isDialogVisible()).toBe(true);
    expect(wrapper.emitted('done')).toBeUndefined();
    expect(ElMessage.success).not.toHaveBeenCalled();
  });

  it('resume needs_manual_adjust 点知道了关闭', async () => {
    const statusResult: ProjectStatusResult = {
      project: makeProject(),
      shifted_task_ids: [],
      needs_manual_adjust: [102],
      shift_workdays: 0,
    };
    mockedResumeProject.mockResolvedValue(statusResult);

    const wrapper = mountDialog('resume');
    await nextTick();
    await setReason('恢复项目');
    await clickButton('确定');
    await clickButton('知道了');
    await nextTick();

    expect(wrapper.emitted('done')).toBeTruthy();
    expect(isDialogVisible()).toBe(false);
  });

  it('后端 422 不关闭弹窗', async () => {
    mockedPauseProject.mockRejectedValue(
      new ApiError({
        code: 'RULE_TASK_STATE_INVALID',
        message: '只有进行中的项目可以暂停',
        status: 422,
      }),
    );

    mountDialog('pause');
    await nextTick();
    await setReason('客户项目暂停');
    await clickButton('确定');

    expect(ElMessage.error).toHaveBeenCalledWith('只有进行中的项目可以暂停');
    expect(isDialogVisible()).toBe(true);
  });
});
