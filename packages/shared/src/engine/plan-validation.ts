/**
 * 计划校验与特殊月调整纯函数模块。
 *
 * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
 * 不读取环境变量、不使用 Date。
 */

export type PlanSeverity = 'block' | 'warning' | 'info';

export interface PlanIssue {
  code: string;
  severity: PlanSeverity;
  message: string;
  details?: Record<string, unknown>;
}

export interface PlanTaskInput {
  category: 'A' | 'B' | 'C' | 'D' | 'W4';
  hasDod: boolean;
  priority?: 'P0' | 'P1' | 'P2' | 'P3';
  isPrimary?: boolean;
  planDays?: number;
}

export interface SpecialMonthInput {
  leaveDays?: number;
  isNewHireMonth?: number;
  isAssaultMonth?: boolean;
  isExempt?: boolean;
}

export interface PlanValidationInput {
  tasks: PlanTaskInput[];
  specialMonth?: SpecialMonthInput;
  capacity?: { standard: number; buffer: number };
  nonScoringRatio?: number;
  loadRatio?: number;
}

/** 校验月度计划，返回阻断、警告与提示信息列表。 */
export function validatePlan(input: PlanValidationInput): PlanIssue[] {
  const issues: PlanIssue[] = [];
  const tasks = input.tasks ?? [];

  const aTasks = tasks.filter((task) => task.category === 'A');

  for (const task of aTasks) {
    if (!task.hasDod) {
      issues.push({
        code: 'PLAN_A_NO_DOD',
        severity: 'block',
        message: 'A 类任务必须填写 DoD，请补充后重新提交',
      });
    }
  }

  if (aTasks.length === 0) {
    issues.push({
      code: 'PLAN_A_ZERO',
      severity: 'block',
      message: '月度计划至少需要 1 项 A 类任务',
    });
  }

  if (aTasks.length > 5) {
    issues.push({
      code: 'PLAN_A_TOO_MANY',
      severity: 'warning',
      message: 'A 类任务超过 5 项，建议聚焦核心目标',
      details: { count: aTasks.length, max: 5 },
    });
  }

  if (input.nonScoringRatio !== undefined && input.nonScoringRatio > 0.15) {
    issues.push({
      code: 'PLAN_NON_SCORING_RATIO',
      severity: 'warning',
      message: '非计分任务占比超过 15%，请关注计分任务安排',
      details: { ratio: input.nonScoringRatio, max: 0.15 },
    });
  }

  if (input.loadRatio !== undefined && input.loadRatio > 1.1) {
    issues.push({
      code: 'PLAN_LOAD_HIGH',
      severity: 'warning',
      message: '负荷率超过 110%，请调整计划或申请缓冲',
      details: { loadRatio: input.loadRatio, max: 1.1 },
    });
  }

  const leaveDays = input.specialMonth?.leaveDays ?? 0;
  if (leaveDays > 3) {
    const hasP0Primary = tasks.some(
      (task) => task.priority === 'P0' && task.isPrimary === true,
    );
    if (hasP0Primary) {
      issues.push({
        code: 'PLAN_LEAVE_P0',
        severity: 'warning',
        message: '请假超过 3 天且排有 P0 主责任务，请确认交付风险',
        details: { leaveDays },
      });
    }
  }

  if (input.specialMonth) {
    issues.push(...validateSpecialMonth(input.specialMonth));
  }

  return issues;
}

/** 校验特殊月标记，返回提示信息列表。 */
export function validateSpecialMonth(input: SpecialMonthInput): PlanIssue[] {
  const issues: PlanIssue[] = [];

  const leaveDays = input.leaveDays ?? 0;
  if (leaveDays <= 3) {
    issues.push({
      code: 'SPECIAL_LEAVE_LOW',
      severity: 'info',
      message: `本月请假 ${leaveDays} 天，按常规容量计算`,
      details: { leaveDays },
    });
  } else {
    issues.push({
      code: 'SPECIAL_LEAVE_HIGH',
      severity: 'warning',
      message: `本月请假 ${leaveDays} 天，超过 3 天，请按特殊月调整容量`,
      details: { leaveDays },
    });
  }

  if (
    input.isNewHireMonth !== undefined &&
    input.isNewHireMonth >= 1 &&
    input.isNewHireMonth <= 4
  ) {
    issues.push({
      code: 'SPECIAL_NEW_HIRE',
      severity: 'info',
      message: `新人第 ${input.isNewHireMonth} 个月，按新人容量标准计算`,
      details: { month: input.isNewHireMonth },
    });
  }

  if (input.isAssaultMonth === true) {
    issues.push({
      code: 'SPECIAL_ASSAULT',
      severity: 'info',
      message: '本月为攻坚月，按攻坚容量标准计算',
    });
  }

  if (input.isExempt === true) {
    issues.push({
      code: 'SPECIAL_EXEMPT',
      severity: 'info',
      message: '本月免考核，不参与积分结算',
    });
  }

  return issues;
}
