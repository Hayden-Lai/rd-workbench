import { describe, expect, it } from 'vitest';
import {
  validateCycleChangeRequest,
  validateDirectAdjust,
} from './cycle-change.js';
import type {
  CycleChangeRequest,
  DirectAdjustRequest,
} from './cycle-change.js';

const validReason = '这是一段足够长的周期变更原因说明，超过二十个字。';

const baseCycleRequest: CycleChangeRequest = {
  taskId: 'task-1',
  applicantRole: 'engineer',
  applicantUserId: 'u-applicant',
  ownerUserId: 'u-owner',
  reason: validReason,
  newDueDate: '2026-12-08',
  currentDueDate: '2026-12-01',
  previousRequestCount: 0,
  taskStatus: 'active',
  isEffective: false,
  hasLead: true,
};

const baseDirectAdjust: DirectAdjustRequest = {
  taskId: 'task-2',
  actorRole: 'manager',
  actorUserId: 'u-manager',
  ownerUserId: 'u-owner',
  reason: validReason,
  newDueDate: '2026-12-08',
  currentDueDate: '2026-12-01',
};

describe('T-16', () => {
  it('同一任务第 4 次申请被拒（驳回也计数）', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      previousRequestCount: 3,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_LIMIT_REACHED');
  });
});

describe('T-17', () => {
  it('任务已生效后负责人直接改日期被拒（要求走申请）', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      isEffective: true,
      applicantUserId: baseCycleRequest.ownerUserId,
      applicantRole: 'engineer',
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_LOCKED');
  });
});

describe('cycle approver', () => {
  it('原因<20 字被拒', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      reason: '太短',
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_REASON_TOO_SHORT');
  });

  it('截止顺延超 5 个工作日被拒', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      currentDueDate: '2026-12-01',
      newDueDate: '2026-12-09',
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_EXTENSION_TOO_LONG');
  });

  it('审批人选择：工程师→组长', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      applicantRole: 'engineer',
      hasLead: true,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.approverRole).toBe('lead');
  });

  it('审批人选择：工程师无组长→经理', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      applicantRole: 'engineer',
      hasLead: false,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.approverRole).toBe('manager');
  });

  it('审批人选择：组长→经理', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      applicantRole: 'lead',
      hasLead: true,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.approverRole).toBe('manager');
  });

  it('审批人选择：经理→BOSS', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      applicantRole: 'manager',
      hasLead: true,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.approverRole).toBe('boss');
  });

  it('审批人≠申请人', () => {
    const decision = validateCycleChangeRequest({
      ...baseCycleRequest,
      applicantRole: 'boss',
      hasLead: true,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_APPROVER_INVALID');
  });
});

describe('direct adjust', () => {
  it('上级直接调整需原因', () => {
    const decision = validateDirectAdjust({
      ...baseDirectAdjust,
      reason: '太短',
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_REASON_TOO_SHORT');
  });

  it('自己的任务不可直接调整（BOSS 例外）', () => {
    const decision = validateDirectAdjust({
      ...baseDirectAdjust,
      actorRole: 'manager',
      actorUserId: baseDirectAdjust.ownerUserId,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.errorCode).toBe('RULE_CYCLE_SELF_ADJUST');
  });

  it('BOSS 可直接调整自己的任务', () => {
    const decision = validateDirectAdjust({
      ...baseDirectAdjust,
      actorRole: 'boss',
      actorUserId: baseDirectAdjust.ownerUserId,
    });

    expect(decision.allowed).toBe(true);
  });
});
