import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import ProjectFormDialog from './ProjectFormDialog.vue';
import {
  createProject,
  listMemberOptions,
  listProjects,
  type ProjectDetail,
  type ProjectSummary,
} from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);
const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);

const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
    show_points: false,
  },
];

const ACTIVE_ONLY: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
];

function mountView(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  return mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });
}

function mountViewWithRouter(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  const wrapper = mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });

  return { wrapper, router };
}

function buildProjectDetail(id: number): ProjectDetail {
  return {
    ...PROJECTS[0],
    id,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
  mockedListMemberOptions.mockReset();
  mockedListMemberOptions.mockResolvedValue([
    { id: 10, display_name: '张三' },
  ]);
  mockedCreateProject.mockReset();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('project list view', () => {
  it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('83%');
  });

  it('点「已暂停」标签只剩 paused 项目', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-paused"]').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(1);
    expect(wrapper.text()).toContain('网关项目');
    expect(wrapper.text()).not.toContain('研发工作台');
  });

  it('接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects', async () => {
    mockedListProjects
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-result').exists()).toBe(true);
    expect(wrapper.text()).toContain('加载失败');

    await wrapper.get('.el-result button').trigger('click');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
  });

  it('空数组显示「暂无项目」', async () => {
    mockedListProjects.mockResolvedValue([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无项目');
  });

  it('筛选后空显示「没有符合条件的项目」', async () => {
    mockedListProjects.mockResolvedValue(ACTIVE_ONLY);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-cancelled"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
  });

  it('无 project.create 权限不显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.text()).not.toContain('新建项目');
  });

  it('关键词回车后重新请求 listProjects', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('研发');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
  });

  it('关键词搜索无结果时保留搜索框并显示没有符合条件的项目', async () => {
    mockedListProjects
      .mockResolvedValueOnce(PROJECTS)
      .mockResolvedValueOnce([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('不存在的项目');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(wrapper.find('input[data-testid="project-keyword-input"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
    expect(wrapper.text()).not.toContain('暂无项目');
  });

  it('有 project.create 权限显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    expect(wrapper.find('[data-testid="new-project-button"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('新建项目');
  });

  it('点「新建项目」打开弹窗', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    expect(dialog.exists()).toBe(true);
    expect(dialog.props('mode')).toBe('create');
    expect(document.body.textContent).toContain('新建项目');
  });

  it('弹窗保存成功后跳转详情页', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);
    const saved = buildProjectDetail(99);

    const { wrapper, router } = mountViewWithRouter([
      'project.view',
      'project.create',
    ]);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    dialog.vm.$emit('saved', saved);
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/projects/99');
  });
});
