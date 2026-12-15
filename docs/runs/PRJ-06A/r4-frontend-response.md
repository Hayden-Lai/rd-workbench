# PRJ-06A 第 4 轮 frontend 原始回复（2026-12-16 04:06:14 北京时间）

```json
{"status":"DONE","files":["apps/web/src/views/projects/ProjectGantt.vue","apps/web/src/views/projects/ProjectGantt.spec.ts","apps/web/src/types/frappe-gantt.d.ts"],"needs":[],"concerns":["相对路径导入 node_modules 中的 CSS 依赖 pnpm 的依赖提升行为；若未来改为独立安装或 pnpm 配置变化，该路径可能失效。但当前任务卡明确要求此修法，且总管已验证可解析。"],"self_review":"已按任务卡要求修改三处样式导入路径：ProjectGantt.vue 改为相对路径导入；ProjectGantt.spec.ts 的 CSS mock 改为相同相对路径；frappe-gantt.d.ts 的模块声明改为通配符匹配。未改动其他逻辑、组件行为或测试用例。TypeScript 严格模式无 any/断言问题。"}
```

<<<FILE path="apps/web/src/views/projects/ProjectGantt.vue">>>
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Gantt from 'frappe-gantt';
import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import { getProjectGantt, type ProjectGanttTask } from '../../api/projects';
import {
  escapeHtml,
  toGanttTasks,
  type GanttTask,
  type UnscheduledTask,
} from './gantt-mapping';

const props = defineProps<{
  projectId: string | number;
  canManage: boolean; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
  status: string; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
  today: string; // 由父组件注入本地日期 YYYY-MM-DD，避免组件内直接 new Date()
}>();

const router = useRouter();

const loading = ref(true);
const error = ref('');
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;
// 保存后端原始任务列表，用于 popup 中查 predecessor_lag_days。
const rawTasks = ref<ProjectGanttTask[]>([]);

function todayString(): string {
  return props.today;
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function destroyGantt(): void {
  // frappe-gantt 1.4.0 未提供公开 destroy 方法；清空容器以释放其子节点及监听器。
  ganttInstance = null;
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;

  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: true,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    custom_popup_html: (task) => {
      // 所有来自接口的文本先转义，避免 XSS。
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      const rawLag = row?.predecessor_lag_days ?? 0;
      const lag = Number(rawLag);
      const safeLag =
        Number.isFinite(lag) && lag > 0 ? Math.trunc(lag) : 0;
      const lagText =
        safeLag > 0
          ? `<p>前置延期 ${escapeHtml(String(safeLag))} 天</p>`
          : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  rawTasks.value = [];
  ganttTasks.value = [];
  unscheduled.value = [];
  destroyGantt();

  try {
    const response = await getProjectGantt(props.projectId);
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks;
    unscheduled.value = result.unscheduled;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleViewModeChange(
  mode: string | number | boolean | undefined,
): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
</script>

<template>
  <section class="project-gantt">
    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-toolbar">
          <el-radio-group
            v-model="viewMode"
            size="small"
            @change="handleViewModeChange"
          >
            <el-radio-button value="Day">日</el-radio-button>
            <el-radio-button value="Week">周</el-radio-button>
            <el-radio-button value="Month">月</el-radio-button>
          </el-radio-group>
        </div>

        <div ref="ganttEl" class="project-gantt-chart"></div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        <p class="project-gantt-unscheduled-title">
          未排期任务 {{ unscheduled.length }} 个
        </p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">
            {{ item.task_no }} {{ item.title }}
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<style scoped>
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectGantt.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import { getProjectGantt } from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
import { ApiError } from '../../api/client';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock('frappe-gantt', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      change_view_mode: vi.fn(),
    })),
  };
});

vi.mock('../../../node_modules/frappe-gantt/dist/frappe-gantt.css', () => ({}));

vi.mock('../../api/projects', () => ({
  getProjectGantt: vi.fn(),
}));

type MockFn = ReturnType<typeof vi.fn>;

interface GanttInstanceMock {
  change_view_mode: MockFn;
}

const mockedGantt = vi.mocked(Gantt);
const mockedGetProjectGantt = vi.mocked(getProjectGantt);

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

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountGantt() {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: {
      projectId: '1',
      canManage: true,
      status: 'active',
      today: '2025-01-10',
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetProjectGantt.mockReset();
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
<<<END>>>

<<<FILE path="apps/web/src/types/frappe-gantt.d.ts">>>
declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (task: FrappeGanttTask, start: string, end: string) => void;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}

declare module '*frappe-gantt/dist/frappe-gantt.css';
<<<END>>>