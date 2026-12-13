import { AppError } from '../../../common/errors/app-error';

export const TASK_STATUSES = [
  'draft',
  'todo',
  'active',
  'blocked',
  'pending',
  'accepted',
  'rejected',
  'cancelled',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

/** 合法状态流转（目标状态 -> 允许的来源状态集合）。 */
const TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  draft: [],
  todo: ['draft'],
  active: ['todo', 'blocked', 'rejected'],
  blocked: ['active'],
  pending: ['active'],
  accepted: ['pending'],
  rejected: ['pending'],
  cancelled: [
    'draft',
    'todo',
    'active',
    'blocked',
    'pending',
    'rejected',
  ],
};

export function canTransition(from: string, to: string): boolean {
  if (!isTaskStatus(from) || !isTaskStatus(to)) {
    return false;
  }
  return TRANSITIONS[to].includes(from);
}

export function assertTransition(from: string, to: string): void {
  if (!isTaskStatus(to)) {
    throw new AppError('RULE_TASK_STATE_INVALID', `未知任务状态：${to}`);
  }
  if (!canTransition(from, to)) {
    throw new AppError(
      'RULE_TASK_STATE_INVALID',
      `任务状态不能从 ${from} 流转到 ${to}`,
    );
  }
}

export function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}
