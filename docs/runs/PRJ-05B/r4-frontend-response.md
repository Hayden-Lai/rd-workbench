# PRJ-05B 第 4 轮 frontend 原始回复（2026-12-16 02:45:30 北京时间）

```json
{"status":"DONE","files":["apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts"],"needs":[],"concerns":[],"self_review":"已按 P1 要求最小修改：筛选行在已加载且（有项目或有关键词）时显示；无项目且关键词为空显示「暂无项目」；有关键词或状态筛选后为空显示「没有符合条件的项目」。加载中、错误态保持不变。测试追加 1 个用例，未修改已有用例。"}
```
<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  listProjects,
  type ProjectStatus,
  type ProjectSummary,
} from '../../api/projects';

type StatusFilter = '' | ProjectStatus;

const router = useRouter();
const projects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const activeStatus = ref<StatusFilter>('');
const keyword = ref('');
let loadSequence = 0;

const STATUS_LABELS: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
};

const statusTabs = computed(() => {
  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: '', label: '全部' },
    { value: 'active', label: '进行中' },
    { value: 'paused', label: '已暂停' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
  ];
  return tabs.map((tab) => ({
    ...tab,
    count: countFor(tab.value),
  }));
});

const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (status === '') return projects.value;
  return projects.value.filter((project) => project.status === status);
});

const hasKeyword = computed(() => keyword.value.trim().length > 0);

const showFilters = computed(
  () => projects.value.length > 0 || hasKeyword.value,
);

function countFor(value: StatusFilter): number {
  if (value === '') return projects.value.length;
  return projects.value.filter((project) => project.status === value).length;
}

function statusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status] ?? status;
}

function priorityTagType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const keywordValue = keyword.value.trim();
    const rows = await listProjects({
      keyword: keywordValue || undefined,
    });
    if (sequence !== loadSequence) return;

    projects.value = rows;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

function handleKeywordSearch(): void {
  void load();
}

function handleRowClick(row: ProjectSummary): void {
  void router.push(`/projects/${row.id}`);
}

onMounted(load);
</script>

<template>
  <section class="project-list">
    <header class="project-list-head">
      <div>
        <h1>项目</h1>
        <p class="project-list-subtitle">
          项目只做协作与进度汇总，不做个人排名
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty
      v-else-if="projects.length === 0 && !hasKeyword"
      description="暂无项目"
    />

    <template v-else-if="showFilters">
      <div class="project-list-filters">
        <div class="project-status-tabs" aria-label="项目状态筛选">
          <button
            v-for="tab in statusTabs"
            :key="tab.value || 'all'"
            type="button"
            class="project-status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            :data-testid="`status-tab-${tab.value || 'all'}`"
            @click="activeStatus = tab.value"
          >
            {{ tab.label }}（{{ tab.count }}）
          </button>
        </div>

        <el-input
          v-model="keyword"
          class="project-keyword-input"
          placeholder="搜索项目名称或编号"
          clearable
          :prefix-icon="Search"
          data-testid="project-keyword-input"
          @keyup.enter="handleKeywordSearch"
          @clear="handleKeywordSearch"
        />
      </div>

      <el-empty
        v-if="filteredProjects.length === 0"
        description="没有符合条件的项目"
      />

      <el-table
        v-else
        :data="filteredProjects"
        class="project-table"
        data-testid="project-table"
        @row-click="handleRowClick"
      >
        <el-table-column label="编号" width="110">
          <template #default="{ row }">
            <span class="project-code">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column label="名称" min-width="180">
          <template #default="{ row }">
            <router-link
              :to="`/projects/${row.id}`"
              class="project-name-link"
              data-testid="project-name-link"
            >
              {{ row.name }}
            </router-link>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="project-status">
              <span
                class="project-status-dot"
                :data-status="row.status"
                aria-hidden="true"
              ></span>
              {{ statusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="PM" width="90">
          <template #default="{ row }">{{ row.pm_name }}</template>
        </el-table-column>
        <el-table-column label="成员数" width="80" align="right">
          <template #default="{ row }">{{ row.member_count }}</template>
        </el-table-column>
        <el-table-column label="任务" width="90" align="right">
          <template #default="{ row }">
            {{ row.task_accepted }}/{{ row.task_total }}
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160">
          <template #default="{ row }">
            <el-progress
              :percentage="row.progress"
              :stroke-width="6"
              :show-text="true"
            />
          </template>
        </el-table-column>
        <el-table-column label="周期" width="200">
          <template #default="{ row }">
            <span v-if="row.plan_start && row.plan_end">
              {{ row.plan_start }} ~ {{ row.plan_end }}
            </span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70" align="center">
          <template #default="{ row }">{{ row.difficulty }}</template>
        </el-table-column>
        <el-table-column label="优先级" width="80" align="center">
          <template #default="{ row }">
            <el-tag
              size="small"
              effect="plain"
              :type="priorityTagType(row.priority)"
            >
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </template>
  </section>
</template>

<style scoped>
.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-list-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.project-list-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.project-list-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.project-list-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.project-status-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.project-status-tab {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.project-status-tab:hover {
  background: var(--surface-2);
}

.project-status-tab.is-active {
  border-color: var(--accent);
  color: var(--accent);
}

.project-keyword-input {
  width: 260px;
}

.project-table {
  width: 100%;
}

.project-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.project-name-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-name-link:hover {
  text-decoration: underline;
}

.project-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  background: transparent;
  vertical-align: middle;
}

.project-status-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.project-status-dot[data-status='paused'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.project-status-dot[data-status='completed'] {
  border-color: var(--accent);
  background: var(--accent);
}

.project-status-dot[data-status='cancelled'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.project-list :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-list :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import { listProjects, type ProjectSummary } from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);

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
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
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
});

<<<END>>>