export type SuggestionScope = 'personal' | 'manager';
export type SuggestionFrequency = 'daily' | 'weekly' | 'monthly';

export interface RuleCondition {
  field: string;
  operator: 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq';
  threshold: number;
}

export interface SuggestionRule {
  code: string;
  name: string;
  scope: SuggestionScope;
  priority: number;
  frequency: SuggestionFrequency;
  maxPerUser: number;
  enabled: boolean;
  condition: RuleCondition;
  prompt: string;
  outputConstraint: {
    allowedActions: string[];
    mustReferenceRule: boolean;
    mustHaveTarget: boolean;
    maxItems: number;
  };
}

export interface SuggestionInput {
  userId: string;
  month: string;
  isManager?: boolean;
  points: {
    a: number;
    b: number;
    c: number;
    d: number;
    total: number;
    aRate: number;
    aShare: number;
    feedback: string;
  };
  capacity: {
    workdays: number;
    standardCapacity: number;
    buffer: number;
    loadRate: number;
    wip: number;
  };
  tasks: Array<{
    id: string;
    title: string;
    category: 'A' | 'B' | 'C' | 'D';
    status: string;
    dueDate: string;
    priority: 'P0' | 'P1' | 'P2' | 'P3';
    ownerId: string;
  }>;
  overdueCount?: number;
  blockedCount?: number;
  planTooLow?: boolean;
}

export interface Suggestion {
  id: string;
  ruleCode: string;
  ruleName: string;
  priority: number;
  source: 'rule';
  title: string;
  description: string;
  targetType: 'task' | 'plan' | 'capacity' | 'points';
  targetId?: string;
  expectedPoints: number;
  gap: number;
  action: string;
  createdAt: string;
}

const MAX_SUGGESTIONS = 3;

function outputConstraint(actions: string[]): SuggestionRule['outputConstraint'] {
  return {
    allowedActions: actions,
    mustReferenceRule: true,
    mustHaveTarget: true,
    maxItems: MAX_SUGGESTIONS,
  };
}

export const PRESET_SUGGESTION_RULES: SuggestionRule[] = [
  {
    code: 'R1',
    name: 'A 完成率低于目标',
    scope: 'personal',
    priority: 100,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'aRate', operator: 'lt', threshold: 45 },
    prompt: 'A 完成率 {{value}} 低于目标 45，缺口 {{gap}}，建议优先推进到期 A 类任务。',
    outputConstraint: outputConstraint(['open_task']),
  },
  {
    code: 'R2',
    name: '负荷率超过 110%',
    scope: 'personal',
    priority: 95,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'loadRate', operator: 'gt', threshold: 110 },
    prompt: '当前负荷率 {{value}}% 超过 110%，建议与经理沟通或提交周期变更。',
    outputConstraint: outputConstraint(['open_load']),
  },
  {
    code: 'R3',
    name: 'WIP 超过 2',
    scope: 'personal',
    priority: 90,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'wip', operator: 'gt', threshold: 2 },
    prompt: '并行任务 {{value}} 个超过 WIP 上限 2，建议收敛在制品并先完成手头任务。',
    outputConstraint: outputConstraint(['open_task']),
  },
  {
    code: 'R4',
    name: 'B 类得分低于 5',
    scope: 'personal',
    priority: 85,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'b', operator: 'lt', threshold: 5 },
    prompt: 'B 类当前 {{value}} 分，低于 5 分，建议承接 S1 支持或巡检。',
    outputConstraint: outputConstraint(['open_support_center']),
  },
  {
    code: 'R5',
    name: 'C 类得分低于 4',
    scope: 'personal',
    priority: 80,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'c', operator: 'lt', threshold: 4 },
    prompt: 'C 类当前 {{value}} 分，低于 4 分，建议认领 WIKI/FAQ/教程等内容。',
    outputConstraint: outputConstraint(['open_content_pool']),
  },
  {
    code: 'R6',
    name: 'D 类得分低于 3',
    scope: 'personal',
    priority: 75,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'd', operator: 'lt', threshold: 3 },
    prompt: 'D 类当前 {{value}} 分，低于 3 分，建议登记互动或主题分享。',
    outputConstraint: outputConstraint(['open_d_form']),
  },
  {
    code: 'R7',
    name: '总分低于 60',
    scope: 'personal',
    priority: 70,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'total', operator: 'lt', threshold: 60 },
    prompt: '当前总分 {{value}} 低于 60，缺口 {{gap}}，建议优先补 A 类任务。',
    outputConstraint: outputConstraint(['open_task']),
  },
  {
    code: 'R8',
    name: 'A 占比低于 70%',
    scope: 'personal',
    priority: 65,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'aShare', operator: 'lt', threshold: 70 },
    prompt: 'A 类占比 {{value}}% 低于 70%，建议减少 B/C 类投入，优先承接 A 类。',
    outputConstraint: outputConstraint(['open_task']),
  },
  {
    code: 'R9',
    name: '有逾期任务',
    scope: 'personal',
    priority: 60,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'overdueCount', operator: 'gt', threshold: 0 },
    prompt: '存在 {{value}} 个逾期任务，请尽快更新进度或提交证据。',
    outputConstraint: outputConstraint(['open_task']),
  },
  {
    code: 'R10',
    name: '有阻塞任务',
    scope: 'personal',
    priority: 55,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'blockedCount', operator: 'gt', threshold: 0 },
    prompt: '存在 {{value}} 个阻塞任务，请说明阻塞原因并请求协助。',
    outputConstraint: outputConstraint(['open_task', 'request_help']),
  },
  {
    code: 'R11',
    name: '计划不足',
    scope: 'personal',
    priority: 50,
    frequency: 'daily',
    maxPerUser: 3,
    enabled: true,
    condition: { field: 'planTooLow', operator: 'eq', threshold: 1 },
    prompt: '本月计划未覆盖目标，请补充计划或与经理确认。',
    outputConstraint: outputConstraint(['go_confirm_plan']),
  },
];

const TARGET_TYPE: Record<string, Suggestion['targetType']> = {
  R1: 'points',
  R2: 'capacity',
  R3: 'capacity',
  R4: 'points',
  R5: 'points',
  R6: 'points',
  R7: 'points',
  R8: 'points',
  R9: 'task',
  R10: 'task',
  R11: 'plan',
};

const ACTION: Record<string, string> = {
  R1: 'open_task',
  R2: 'open_load',
  R3: 'open_task',
  R4: 'open_support_center',
  R5: 'open_content_pool',
  R6: 'open_d_form',
  R7: 'open_task',
  R8: 'open_task',
  R9: 'open_task',
  R10: 'open_task',
  R11: 'go_confirm_plan',
};

function numberField(input: SuggestionInput, field: string): number {
  if (field in input.points) {
    return Number((input.points as unknown as Record<string, unknown>)[field]);
  }
  if (field in input.capacity) {
    return Number((input.capacity as unknown as Record<string, unknown>)[field]);
  }
  if (field === 'overdueCount') return input.overdueCount ?? 0;
  if (field === 'blockedCount') return input.blockedCount ?? 0;
  if (field === 'planTooLow') return input.planTooLow ? 1 : 0;
  return 0;
}

function evaluate(condition: RuleCondition, value: number): boolean {
  switch (condition.operator) {
    case 'lt':
      return value < condition.threshold;
    case 'lte':
      return value <= condition.threshold;
    case 'gt':
      return value > condition.threshold;
    case 'gte':
      return value >= condition.threshold;
    case 'eq':
      return value === condition.threshold;
    case 'neq':
      return value !== condition.threshold;
    default:
      return false;
  }
}

function computeGap(rule: SuggestionRule, value: number): number {
  switch (rule.code) {
    case 'R1':
      return Math.max(0, rule.condition.threshold - value);
    case 'R2':
      return Math.max(0, value - rule.condition.threshold);
    case 'R3':
      return Math.max(0, value - rule.condition.threshold);
    case 'R4':
    case 'R5':
    case 'R6':
      return Math.max(0, rule.condition.threshold - value);
    case 'R7':
      return Math.max(0, rule.condition.threshold - value);
    case 'R8':
      return Math.max(0, rule.condition.threshold - value);
    case 'R9':
    case 'R10':
      return value;
    case 'R11':
      return 1;
    default:
      return 0;
  }
}

function expectedPoints(rule: SuggestionRule, gap: number): number {
  if (rule.code === 'R1' || rule.code === 'R7' || rule.code === 'R4') {
    return Math.max(0, Math.round(gap * 100) / 100);
  }
  if (rule.code === 'R5' || rule.code === 'R6') {
    return Math.max(0, Math.round(gap * 100) / 100);
  }
  return 0;
}

function targetFor(
  rule: SuggestionRule,
  input: SuggestionInput,
  today: string,
): { targetType: Suggestion['targetType']; targetId?: string } {
  const targetType = TARGET_TYPE[rule.code] ?? 'points';
  if (rule.code === 'R9') {
    const task = input.tasks.find(
      (item) =>
        item.dueDate < today &&
        item.status !== 'accepted' &&
        item.status !== 'cancelled',
    );
    return { targetType, ...(task ? { targetId: task.id } : {}) };
  }
  if (rule.code === 'R10') {
    const task = input.tasks.find((item) => item.status === 'blocked');
    return { targetType, ...(task ? { targetId: task.id } : {}) };
  }
  return { targetType };
}

function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function generateSuggestions(
  input: SuggestionInput,
  rules: SuggestionRule[],
  now: Date = new Date(),
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const date = dayKey(now);
  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.scope === 'manager' && input.isManager !== true) continue;
    const value = numberField(input, rule.condition.field);
    if (!evaluate(rule.condition, value)) continue;
    const gap = computeGap(rule, value);
    const target = targetFor(rule, input, date);
    suggestions.push({
      id: `${date}-${input.userId}-${rule.code}`,
      ruleCode: rule.code,
      ruleName: rule.name,
      priority: rule.priority,
      source: 'rule',
      title: rule.name,
      description: rule.prompt
        .replace('{{value}}', String(value))
        .replace('{{gap}}', String(gap)),
      targetType: target.targetType,
      ...(target.targetId ? { targetId: target.targetId } : {}),
      expectedPoints: expectedPoints(rule, gap),
      gap,
      action: ACTION[rule.code] ?? rule.outputConstraint.allowedActions[0] ?? 'open_task',
      createdAt: now.toISOString(),
    });
  }
  suggestions.sort((left, right) => right.priority - left.priority);
  return suggestions.slice(0, MAX_SUGGESTIONS);
}
