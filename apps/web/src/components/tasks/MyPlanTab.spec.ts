import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('../../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan, type Plan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { ApiError } from '../../api/client';

const mockedGetMyPlan = vi.mocked(getMyPlan);
const mockedConfirmPlan = vi.mocked(confirmPlan);
const mockedObjectPlan = vi.mocked(objectPlan);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE_PLAN: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const wrappers: VueWrapper[] = [];

function createWrapper(canManage = true) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  const wrapper = mount(MyPlanTab, {
    props: { month: '2026-12', canManage },
    global: {
      plugins: [ElementPlus, router],
      stubs: {
        Teleport: true,
      },
    },
    attachTo: document.body,
  });

  wrappers.push(wrapper);
  return wrapper;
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
  mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
  mockedConfirmPlan.mockResolvedValue(undefined);
  mockedObjectPlan.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
  document.body.replaceChildren();
});

describe('MyPlanTab', () => {
  it('加载中显示骨架屏', async () => {
    let resolvePlan!: (value: Plan) => void;
    mockedGetMyPlan.mockReturnValue(
      new Promise<Plan>((resolve) => {
        resolvePlan = resolve;
      }),
    );

    const wrapper = createWrapper();
    expect(wrapper.find('.el-skeleton').exists()).toBe(true);

    resolvePlan(BASE_PLAN);
    await flushPromises();
    expect(wrapper.find('.el-skeleton').exists()).toBe(false);
  });

  it('加载失败显示错误提示和重试按钮', async () => {
    mockedGetMyPlan.mockRejectedValueOnce(
      new ApiError({ code: 'LOAD_FAILED', message: '加载失败', status: 500 }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    const retryButton = wrapper.find('.retry-button');
    expect(retryButton.exists()).toBe(true);

    mockedGetMyPlan.mockResolvedValueOnce(BASE_PLAN);
    await retryButton.trigger('click');
    await flushPromises();

    expect(mockedGetMyPlan).toHaveBeenCalledTimes(2);
    expect(wrapper.find('.el-skeleton').exists()).toBe(false);
  });

  it('无计划时显示空状态', async () => {
    mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('本月还没有计划，先新建一个任务吧');
  });

  it('draft 状态显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');
    expect(wrapper.find('.confirm-plan-button').exists()).toBe(true);
    expect(wrapper.find('.objection-button').exists()).toBe(true);
  });

  it('canManage false 时不显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapper(false);
    await flushPromises();

    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('确认计划');
    expect(wrapper.text()).not.toContain('提出异议');
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      status: 'confirmed',
    });

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
    expect(wrapper.find('.change-record-button').exists()).toBe(true);
    expect(wrapper.text()).toContain('变更记录');
  });

  it('点击确认计划打开二次确认，确认后调用 confirmPlan', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.confirm-plan-button').trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalled();
    expect(mockedConfirmPlan).toHaveBeenCalledWith('2026-12');
    expect(mockedGetMyPlan).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted('confirmed')).toBeTruthy();
  });

  it('点击确认计划后取消二次确认，不调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.confirm-plan-button').trigger('click');
    await flushPromises();

    expect(mockedConfirmPlan).not.toHaveBeenCalled();
    expect(mockedGetMyPlan).toHaveBeenCalledTimes(1);
  });

  it('提出异议校验至少 10 字', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.objection-button').trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('太短');
    await wrapper.find('.submit-objection-button').trigger('click');
    await flushPromises();

    expect(wrapper.find('.objection-error-text').exists()).toBe(true);
    expect(wrapper.find('.objection-error-text').text()).toContain(
      '异议原因至少 10 个字',
    );
    expect(mockedObjectPlan).not.toHaveBeenCalled();
  });

  it('提出异议提交成功调用 objectPlan 并 emit', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.objection-button').trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await wrapper.find('.submit-objection-button').trigger('click');
    await flushPromises();

    expect(mockedObjectPlan).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toBeTruthy();
  });

  it('分类筛选过滤任务表', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      tasks: [
        { id: 1, title: '研发任务', category: 'A', status: 'active', planDays: 1 },
        { id: 2, title: '支持任务', category: 'B', status: 'todo', planDays: 2 },
      ],
    });

    const wrapper = createWrapper();
    await flushPromises();

    const labels = wrapper
      .findAll('.el-radio-button')
      .map((item) => item.text().trim());
    expect(labels).toEqual([
      '全部',
      '研发交付(A)',
      '客户支持(B)',
      '技术文档(C)',
      '社区互动(D)',
      '协作运营(W4)',
    ]);

    const supportButton = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().includes('客户支持'));
    expect(supportButton).toBeDefined();
    await supportButton?.trigger('click');
    await flushPromises();

    const table = wrapper.findComponent({ name: 'ElTable' });
    const filteredData = table.props('data') as Plan['tasks'];
    expect(filteredData.map((task) => task.title)).toEqual(['支持任务']);

    const allButton = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '全部');
    await allButton?.trigger('click');
    await flushPromises();

    const allData = table.props('data') as Plan['tasks'];
    expect(allData.map((task) => task.title)).toEqual(['研发任务', '支持任务']);
  });

  it('不显示虚构的版本号与说明句', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    const statusLine = wrapper.find('.plan-status-line');
    expect(statusLine.exists()).toBe(true);
    expect(statusLine.text()).toContain('待确认');
    expect(statusLine.text()).not.toContain('版本 v2');
    expect(statusLine.text()).not.toContain('发票回传签名算法');
  });

  it('todo 状态显示为待开始', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      tasks: [
        { id: 1, title: '待开始任务', category: 'B', status: 'todo', planDays: 1 },
      ],
    });

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.find('.plan-status-text').text()).toContain('待开始');
  });

  it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
    const cases = [
      { rate: 50, flag: 'is-ok', text: '正常' },
      { rate: 90, flag: 'is-warn', text: '偏高' },
      { rate: 120, flag: 'is-over', text: '超载' },
    ] as const;

    for (const item of cases) {
      mockedGetMyPlan.mockResolvedValueOnce({
        ...BASE_PLAN,
        load: { ...BASE_PLAN.load, loadRate: item.rate },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(wrapper.find(`.plan-load-flag.${item.flag}`).exists()).toBe(true);
      expect(wrapper.text()).toContain(item.text);

      wrapper.unmount();
    }
  });
});
