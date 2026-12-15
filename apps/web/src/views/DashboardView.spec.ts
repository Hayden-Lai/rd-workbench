import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
}));
vi.mock('echarts/core', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  })),
  use: vi.fn(),
  getInstanceByDom: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { listSupportTickets } from '../api/support';
import { listContentDemands } from '../api/content';
import type { SupportTicketListResponse } from '../api/support';
import type { ContentDemandListResponse } from '../api/content';
import { useSessionStore } from '../stores/session';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedQueue = vi.mocked(getQueue);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

const DASHBOARD_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 3 },
    { key: 'completed', label: '本月完成', value: 1 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 1 },
  ],
  tasks: [],
};

const POINTS_DATA = {
  a: 10,
  b: 7,
  c: 8,
  d: 3,
  total: 28,
  aRate: 100,
  aShare: 50,
  feedback: 'normal',
  planCaps: { a: 20, b: 10, c: 10, d: 5 },
  realtime: {
    settled: 0,
    confirmed: 46,
    pending: 5,
    estimatedMax: 0,
    estimatedTotal: 51,
  },
};

const SALES_DATA = {
  metrics: [
    { key: 'supportTickets', label: '我的支持单', value: 1 },
    { key: 'pendingConfirm', label: '待确认', value: 1 },
    { key: 'contentDemands', label: '我的内容需求', value: 1 },
    { key: 'pendingProcess', label: '待处理', value: 1 },
  ],
  tasks: [],
};

const QUEUE_DATA = {
  items: [
    {
      taskId: '12',
      taskNo: 'T-12',
      title: '待验收任务',
      ownerId: '2',
      ownerName: '李四',
      category: 'A',
      workTypeCode: 'A_L',
      submittedAt: '2026-12-12T10:00:00.000Z',
      evidenceText: '证据说明',
      evidenceVersion: 1,
      attachments: [],
      isSelfReview: false,
      sampled: false,
      dueAt: '2026-12-20',
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const SUPPORT_LIST_RESPONSE: SupportTicketListResponse = {
  items: [SUPPORT_ITEM],
  page: 1,
  pageSize: 5,
  total: 1,
};

const CONTENT_LIST_RESPONSE: ContentDemandListResponse = {
  items: [CONTENT_ITEM],
  page: 1,
  pageSize: 5,
  total: 1,
};

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
  mockedSupport.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
  mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    for (const role of ['engineer', 'group_leader'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(false);
      wrapper.unmount();
    }

    for (const role of ['manager', 'boss'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="team-progress"]').exists()).toBe(false);
    expect(sales.text()).toContain('我的支持单');
    expect(sales.text()).not.toContain('本月积分');
    expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
    expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
    expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
    expect(sales.find('.quick-actions').exists()).toBe(false);
  });

  it('销售看不到新建任务主按钮，经理可见', async () => {
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="create-task-button"]').exists()).toBe(false);

    const manager = mountAs(
      ['manager'],
      ['workbench.view', 'points.view', 'task.create'],
    );
    await settle();
    expect(manager.find('[data-testid="create-task-button"]').exists()).toBe(true);
  });

  it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
    const wrapper = mountAs(
      ['group_leader', 'manager'],
      ['workbench.view', 'points.view'],
    );
    await settle();
    expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
  });
});

describe('sales home card', () => {
  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(wrapper.find('[data-testid="sales-support-panel"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sales-content-panel"]').exists()).toBe(true);
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('验收');
    expect(wrapper.text()).not.toContain('结算');
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.find('[data-testid="empty-content-create"]').exists()).toBe(true);
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper.find('[data-testid="support-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).not.toContain('支持单列表加载失败');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper.find('[data-testid="content-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).not.toContain('内容需求列表加载失败');
  });
});

describe('greeting & month', () => {
  it.each([
    ['2026-12-11T22:00:00Z', '早上好', '2026 年 12 月'],
    ['2026-12-12T05:00:00Z', '下午好', '2026 年 12 月'],
    ['2026-12-12T10:00:00Z', '晚上好', '2026 年 12 月'],
  ])(
    '按 Asia/Shanghai 显示 %s 的问候为 %s',
    async (time, greetingText, monthText) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(time));

      const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
      expect(wrapper.text()).toContain(greetingText);
      expect(wrapper.text()).toContain(monthText);

      await vi.runAllTimersAsync();
      wrapper.unmount();
    },
  );
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('已结算');
    expect(text).toContain('已确认');
    expect(text).toContain('待确认');
    expect(text).toContain('最多可再得');
    expect(text).toContain('预计上限');
    expect(text).toContain('过程参考，以结算为准');
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.exists()).toBe(true);
    expect(todoCard.text()).toContain('T-12');
    expect(todoCard.text()).toContain('待验收任务');
    expect(todoCard.text()).toContain('去验收');
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', '*']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('待验收任务');
  });

  it('工程师不调用验收队列', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    expect(mockedQueue).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.text()).toContain('暂无待处理任务');
    expect(todoCard.text()).toContain('去我的计划与任务');
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedQueue
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.text()).toContain('待验收列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedQueue).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('待验收任务');
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('暂无本月任务');
    expect(taskListCard.text()).toContain('去我的计划与任务');
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 1,
          taskNo: 'T-100',
          title: '测试任务',
          status: 'active',
          priority: 'P1',
          dueDate: '2026-12-20',
          ownerName: '张三',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('T-100');
    expect(taskListCard.text()).toContain('测试任务');
    expect(taskListCard.text()).toContain('张三');
    expect(taskListCard.text()).toContain('2026-12-20');
    expect(taskListCard.text()).toContain('进行中');
  });

  it('点击任务行跳转任务详情', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 7,
          taskNo: 'T-107',
          title: '点击跳转任务',
          status: 'active',
          priority: 'P2',
          dueDate: '2026-12-21',
          ownerName: '赵六',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const row = wrapper.find('.el-table__row');
    expect(row.exists()).toBe(true);
    await row.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/tasks/7');
  });
});

describe('team progress card', () => {
  it('显示 A 实际值/上限与 B/C/D 百分比', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'points.view']);
    await settle();

    const teamProgress = wrapper.find('[data-testid="team-progress"]');
    expect(teamProgress.exists()).toBe(true);
    const text = teamProgress.text();
    expect(text).toContain('10/20');
    expect(text).toContain('70%');
    expect(text).toContain('80%');
    expect(text).toContain('60%');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'acceptance.review']);
    await settle();

    const metricButton = wrapper.find('[data-key="pendingAcceptance"]');
    expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
    await metricButton.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/acceptance');
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const metrics = wrapper.find('[data-testid="role-metrics"]');
    expect(metrics.text()).not.toContain('本月积分');
    expect(metrics.text()).not.toContain('分');
  });
});
