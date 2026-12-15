import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type ProjectDetail,
} from '../../api/projects';
import ProjectFormDialog from './ProjectFormDialog.vue';

const apiMocks = vi.hoisted(() => ({
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

vi.mock('../../api/projects', () => ({
  listMemberOptions: apiMocks.listMemberOptions,
  createProject: apiMocks.createProject,
  updateProject: apiMocks.updateProject,
}));

const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);
const mockedUpdateProject = vi.mocked(updateProject);

const MEMBER_OPTIONS = [
  { id: 10, display_name: '张三' },
  { id: 11, display_name: '李四' },
];

let errorSpy: ReturnType<typeof vi.spyOn>;
let successSpy: ReturnType<typeof vi.spyOn>;

function buildProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 20,
    plan_start: '2025-01-01',
    plan_end: '2025-06-30',
    can_manage: true,
    show_points: true,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
    ...overrides,
  };
}

interface ExposedForm {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

function getState(wrapper: VueWrapper): {
  form: ExposedForm;
  submit: () => Promise<void>;
} {
  return wrapper.vm as unknown as {
    form: ExposedForm;
    submit: () => Promise<void>;
  };
}

function mountDialog(options: {
  mode?: 'create' | 'edit';
  project?: ProjectDetail | null;
} = {}): VueWrapper {
  return mount(ProjectFormDialog, {
    props: {
      mode: options.mode ?? 'create',
      project: options.project ?? null,
      modelValue: true,
    },
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  mockedListMemberOptions.mockReset().mockResolvedValue(MEMBER_OPTIONS);
  mockedCreateProject.mockReset().mockResolvedValue(buildProject());
  mockedUpdateProject.mockReset().mockResolvedValue(buildProject());
  errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined);
  successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined);
  document.body.replaceChildren();
});

afterEach(() => {
  errorSpy?.mockRestore();
  successSpy?.mockRestore();
  document.body.replaceChildren();
});

describe('ProjectFormDialog', () => {
  it('create 模式必填校验：名称为空不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith('请输入项目名称');
  });

  it('create 模式日期校验：结束早于开始不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.plan_start = '2025-03-01';
    state.form.plan_end = '2025-02-01';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith('结束日期不能早于开始日期');
  });

  it('create 模式提交参数正确', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.member_ids = [11, 12];
    state.form.deliverablesText = 'a\nb';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '测试项目',
        pm_id: 10,
        member_ids: [11, 12],
        deliverables: ['a', 'b'],
      }),
    );
  });

  it('create 模式后端 422 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('create 模式后端 409 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'CONFLICT_DUPLICATE',
      message: '项目编号已存在',
      status: 409,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目编号已存在');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('edit 模式回填字段', async () => {
    const project = buildProject({
      id: 1,
      name: '研发工作台',
      difficulty: 'L',
      priority: 'P1',
      pm_id: 12,
      plan_start: '2025-02-01',
      plan_end: '2025-05-31',
      deliverables: [
        { text: '需求文档', done: true },
        { text: '接口文档', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    expect(state.form.name).toBe('研发工作台');
    expect(state.form.difficulty).toBe('L');
    expect(state.form.priority).toBe('P1');
    expect(state.form.pm_id).toBe(12);
    expect(state.form.plan_start).toBe('2025-02-01');
    expect(state.form.plan_end).toBe('2025-05-31');
    expect(state.form.deliverablesText).toBe('需求文档\n接口文档');
  });

  it('edit 模式提交 deliverables 结构正确', async () => {
    const project = buildProject({
      id: 1,
      deliverables: [
        { text: 'a', done: true },
        { text: 'b', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    state.form.deliverablesText = 'a\nc';
    await state.submit();
    await flushPromises();

    expect(mockedUpdateProject).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        deliverables: [
          { text: 'a', done: true },
          { text: 'c', done: false },
        ],
      }),
    );
  });

  it('edit 模式后端 422 不关闭弹窗', async () => {
    const project = buildProject({ id: 1 });
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedUpdateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });
});
