import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
} from '../api/plans';
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
const mockedPlans = vi.mocked(getTeamPlans);
const mockedTasks = vi.mocked(getPlanTasks);
const mockedValidate = vi.mocked(validatePlan);
const mockedLockPlan = vi.mocked(lockPlan);

const LOADS = [
  { userId: 1, userName: '张三', orgUnit: '一组', capacity: 19, plannedDays: 20, loadRate: 105.3, wipCount: 2, overdueCount: 0 },
  { userId: 2, userName: '李四', orgUnit: '一组', capacity: 19, plannedDays: 15, loadRate: 78.9, wipCount: 1, overdueCount: 0 },
  { userId: 3, userName: '王五', orgUnit: '二组', capacity: 19, plannedDays: 25, loadRate: 131.6, wipCount: 3, overdueCount: 1 },
];

const PLANS = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
];

const PLANS_WITH_TARGET: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

const PLANS_ALL_BLOCKED: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  mockedPlans.mockResolvedValue(PLANS);
  mockedTasks.mockResolvedValue([]);
  mockedValidate.mockResolvedValue({ hardBlocks: [], warnings: [], infos: [] });
  mockedLockPlan.mockResolvedValue(undefined);
});

describe('team scope view', () => {
  it('组长只显示本组成员，经理显示全部，locked 显示已锁定', async () => {
    const leader = mountView(['group_leader'], ['team_plan.view']);
    await flushPromises();
    expect(leader.findAll('.el-table__row')).toHaveLength(2);
    expect(leader.text()).not.toContain('王五');
    expect(leader.text()).toContain('已锁定');

    const manager = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();
    expect(manager.findAll('.el-table__row')).toHaveLength(3);
  });

  it('加载中显示 BaseLoading，错误显示 BaseError', async () => {
    mockedLoads.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['manager'], ['team_plan.view']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedLoads.mockRejectedValue(new Error('boom'));
    const failed = mountView(['manager'], ['team_plan.view']);
    await flushPromises();
    expect(failed.find('.el-result').exists()).toBe(true);
    expect(failed.text()).toContain('加载失败');
  });
});

describe('team plan lock target', () => {
  it('锁定目标取第一个已确认且无硬阻塞的计划，并列出阻塞原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_WITH_TARGET);
    mockedValidate.mockImplementation(async (planId: number) => {
      if (planId === 12) {
        return {
          hardBlocks: [
            { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: 'A 类任务缺少 DoD' },
          ],
          warnings: [],
          infos: [],
        };
      }
      return { hardBlocks: [], warnings: [], infos: [] };
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeUndefined();
    expect(button.text()).toContain('王五');

    await button.trigger('click');
    await flushPromises();

    expect(mockedLockPlan).toHaveBeenCalledTimes(1);
    expect(mockedLockPlan).toHaveBeenCalledWith(13);
    expect(wrapper.text()).toContain('李四：A 类任务缺少 DoD');
  });

  it('全部未锁定计划都有硬阻塞时按钮禁用并显示原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_ALL_BLOCKED);
    mockedValidate.mockResolvedValue({
      hardBlocks: [
        { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: '计划未确认' },
      ],
      warnings: [],
      infos: [],
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('李四：计划未确认');
    expect(wrapper.text()).toContain('王五：计划未确认');
    expect(mockedLockPlan).not.toHaveBeenCalled();
  });
});
