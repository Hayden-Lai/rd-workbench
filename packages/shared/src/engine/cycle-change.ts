/**
 * 周期变更规则纯函数模块。
 *
 * 不依赖 Nest、不访问数据库，仅依赖 packages/shared/src/calendar 的工作日纯函数。
 * 错误码中 RULE_CYCLE_EXTENSION_TOO_LONG、RULE_CYCLE_APPROVER_INVALID、
 * RULE_CYCLE_SELF_ADJUST 当前未进入 errors.ts 的 ERROR_CODES，
 * 按任务卡要求直接使用字符串字面量。
 */

import { addWorkdays } from '../calendar/index.js';

/** 本模块使用的角色代码。 */
export type RoleCode = 'engineer' | 'lead' | 'manager' | 'boss';

export interface CycleChangeRequest {
  taskId: string;
  applicantRole: RoleCode;
  applicantUserId: string;
  ownerUserId: string;
  reason: string;
  newDueDate: string;
  currentDueDate: string;
  previousRequestCount: number;
  taskStatus: 'active' | 'pending' | 'accepted' | 'cancelled' | 'blocked';
  isEffective: boolean;
  hasLead: boolean;
}

export interface CycleChangeDecision {
  allowed: boolean;
  errorCode?: string;
  approverRole?: RoleCode;
  approverUserId?: string;
}

export interface DirectAdjustRequest {
  taskId: string;
  actorRole: RoleCode;
  actorUserId: string;
  ownerUserId: string;
  reason: string;
  newDueDate: string;
  currentDueDate: string;
}

export interface DirectAdjustDecision {
  allowed: boolean;
  errorCode?: string;
}

const MIN_REASON_LENGTH = 20;
const MAX_EXTENSION_WORKDAYS = 5;

/** 按字符数统计（含中文、表情等按码点计数）。 */
function reasonLength(reason: string): number {
  return Array.from(reason).length;
}

/** 计算审批人角色；BOSS 无上级，返回 boss，供“审批人≠申请人”规则拒绝。 */
function resolveApproverRole(
  applicantRole: RoleCode,
  hasLead: boolean,
): RoleCode {
  if (applicantRole === 'engineer') {
    return hasLead ? 'lead' : 'manager';
  }

  const approverByRole: Record<Exclude<RoleCode, 'engineer'>, RoleCode> = {
    lead: 'manager',
    manager: 'boss',
    boss: 'boss',
  };

  return approverByRole[applicantRole];
}

/**
 * 校验周期变更申请。
 *
 * 规则顺序：
 * R-CYCLE-10 次数上限
 * R-CYCLE-11 已生效任务锁定
 * R-CYCLE-12 原因长度
 * R-CYCLE-13 顺延工作日上限
 * R-CYCLE-15 任务状态
 * R-CYCLE-14 审批人选择
 */
export function validateCycleChangeRequest(
  req: CycleChangeRequest,
): CycleChangeDecision {
  if (req.previousRequestCount >= 3) {
    return { allowed: false, errorCode: 'RULE_CYCLE_LIMIT_REACHED' };
  }

  if (
    req.isEffective &&
    req.applicantUserId === req.ownerUserId &&
    req.applicantRole !== 'boss'
  ) {
    return { allowed: false, errorCode: 'RULE_CYCLE_LOCKED' };
  }

  if (reasonLength(req.reason) < MIN_REASON_LENGTH) {
    return { allowed: false, errorCode: 'RULE_CYCLE_REASON_TOO_SHORT' };
  }

  const latestAllowedDueDate = addWorkdays(
    req.currentDueDate,
    MAX_EXTENSION_WORKDAYS,
    [],
    [],
  );

  if (req.newDueDate > latestAllowedDueDate) {
    return { allowed: false, errorCode: 'RULE_CYCLE_EXTENSION_TOO_LONG' };
  }

  if (req.taskStatus === 'cancelled' || req.taskStatus === 'accepted') {
    return { allowed: false, errorCode: 'RULE_TASK_STATE_INVALID' };
  }

  const approverRole = resolveApproverRole(req.applicantRole, req.hasLead);
  if (approverRole === req.applicantRole) {
    return { allowed: false, errorCode: 'RULE_CYCLE_APPROVER_INVALID' };
  }

  return { allowed: true, approverRole };
}

/**
 * 校验上级直接调整周期。
 *
 * 规则顺序：
 * 1. 必须有足够长的原因
 * 2. 自己的任务不可直接调整，BOSS 例外
 */
export function validateDirectAdjust(
  req: DirectAdjustRequest,
): DirectAdjustDecision {
  if (reasonLength(req.reason) < MIN_REASON_LENGTH) {
    return { allowed: false, errorCode: 'RULE_CYCLE_REASON_TOO_SHORT' };
  }

  if (req.actorUserId === req.ownerUserId && req.actorRole !== 'boss') {
    return { allowed: false, errorCode: 'RULE_CYCLE_SELF_ADJUST' };
  }

  return { allowed: true };
}
