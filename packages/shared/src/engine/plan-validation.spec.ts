import { describe, expect, it } from 'vitest';
import {
  validatePlan,
  validateSpecialMonth,
} from './plan-validation.js';

describe('plan blocks', () => {
  it('T-11 无 DoD 的 A 任务返回 block', () => {
    const issues = validatePlan({
      tasks: [{ category: 'A', hasDod: false }],
    });

    expect(issues).toContainEqual({
      code: 'PLAN_A_NO_DOD',
      severity: 'block',
      message: 'A 类任务必须填写 DoD，请补充后重新提交',
    });
  });

  it('T-11 A 任务 0 项返回 block', () => {
    const issues = validatePlan({
      tasks: [{ category: 'B', hasDod: true }],
    });

    expect(issues).toContainEqual({
      code: 'PLAN_A_ZERO',
      severity: 'block',
      message: '月度计划至少需要 1 项 A 类任务',
    });
  });

  it('T-11 A 任务 >5 项返回 warning', () => {
    const tasks = Array.from({ length: 6 }, () => ({
      category: 'A' as const,
      hasDod: true,
    }));

    const issues = validatePlan({ tasks });

    expect(issues).toContainEqual({
      code: 'PLAN_A_TOO_MANY',
      severity: 'warning',
      message: 'A 类任务超过 5 项，建议聚焦核心目标',
      details: { count: 6, max: 5 },
    });
  });
});

describe('special month', () => {
  it('T-11 请假 ≤3 天返回 info SPECIAL_LEAVE_LOW', () => {
    const issues = validateSpecialMonth({ leaveDays: 3 });

    expect(issues).toContainEqual({
      code: 'SPECIAL_LEAVE_LOW',
      severity: 'info',
      message: '本月请假 3 天，按常规容量计算',
      details: { leaveDays: 3 },
    });
  });

  it('T-11 请假 >3 天返回 warning SPECIAL_LEAVE_HIGH', () => {
    const issues = validateSpecialMonth({ leaveDays: 4 });

    expect(issues).toContainEqual({
      code: 'SPECIAL_LEAVE_HIGH',
      severity: 'warning',
      message: '本月请假 4 天，超过 3 天，请按特殊月调整容量',
      details: { leaveDays: 4 },
    });
  });

  it('T-11 新人第 1 个月返回 info SPECIAL_NEW_HIRE', () => {
    const issues = validateSpecialMonth({ isNewHireMonth: 1 });

    expect(issues).toContainEqual({
      code: 'SPECIAL_NEW_HIRE',
      severity: 'info',
      message: '新人第 1 个月，按新人容量标准计算',
      details: { month: 1 },
    });
  });

  it('T-11 新人第 4 个月返回 info SPECIAL_NEW_HIRE', () => {
    const issues = validateSpecialMonth({ isNewHireMonth: 4 });

    expect(issues).toContainEqual({
      code: 'SPECIAL_NEW_HIRE',
      severity: 'info',
      message: '新人第 4 个月，按新人容量标准计算',
      details: { month: 4 },
    });
  });

  it('T-11 攻坚月返回 info SPECIAL_ASSAULT', () => {
    const issues = validateSpecialMonth({ isAssaultMonth: true });

    expect(issues).toContainEqual({
      code: 'SPECIAL_ASSAULT',
      severity: 'info',
      message: '本月为攻坚月，按攻坚容量标准计算',
    });
  });

  it('T-11 免考核返回 info SPECIAL_EXEMPT', () => {
    const issues = validateSpecialMonth({ isExempt: true });

    expect(issues).toContainEqual({
      code: 'SPECIAL_EXEMPT',
      severity: 'info',
      message: '本月免考核，不参与积分结算',
    });
  });
});

describe('plan warnings', () => {
  it('T-11 非计分任务占比 >15% 返回 warning PLAN_NON_SCORING_RATIO', () => {
    const issues = validatePlan({
      tasks: [{ category: 'A', hasDod: true }],
      nonScoringRatio: 0.16,
    });

    expect(issues).toContainEqual({
      code: 'PLAN_NON_SCORING_RATIO',
      severity: 'warning',
      message: '非计分任务占比超过 15%，请关注计分任务安排',
      details: { ratio: 0.16, max: 0.15 },
    });
  });

  it('T-11 负荷率 >110% 返回 warning PLAN_LOAD_HIGH', () => {
    const issues = validatePlan({
      tasks: [{ category: 'A', hasDod: true }],
      loadRatio: 1.11,
    });

    expect(issues).toContainEqual({
      code: 'PLAN_LOAD_HIGH',
      severity: 'warning',
      message: '负荷率超过 110%，请调整计划或申请缓冲',
      details: { loadRatio: 1.11, max: 1.1 },
    });
  });

  it('T-11 请假 >3 天且排 P0 主责任务返回 warning PLAN_LEAVE_P0', () => {
    const issues = validatePlan({
      tasks: [
        {
          category: 'A',
          hasDod: true,
          priority: 'P0',
          isPrimary: true,
        },
      ],
      specialMonth: { leaveDays: 4 },
    });

    expect(issues).toContainEqual({
      code: 'PLAN_LEAVE_P0',
      severity: 'warning',
      message: '请假超过 3 天且排有 P0 主责任务，请确认交付风险',
      details: { leaveDays: 4 },
    });
  });
});
