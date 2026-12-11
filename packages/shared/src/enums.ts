/**
 * 公共枚举定义（依据 requirements §3.1）。
 * 全部使用 as const 数组 + 派生类型，便于运行时遍历与类型收窄。
 */

/** 角色代码。 */
export const ROLE_CODES = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'] as const;
export type RoleCode = (typeof ROLE_CODES)[number];

/** 数据范围。 */
export const DATA_SCOPES = ['self', 'group', 'team', 'related', 'all'] as const;
export type DataScope = (typeof DATA_SCOPES)[number];

/** 任务状态。 */
export const TASK_STATUSES = [
  'draft',
  'todo',
  'active',
  'blocked',
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'closed',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** 工作类别。 */
export const WORK_CATEGORIES = ['A', 'B', 'C', 'D', 'W4'] as const;
export type WorkCategory = (typeof WORK_CATEGORIES)[number];

/** 优先级。 */
export const PRIORITIES = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = (typeof PRIORITIES)[number];
