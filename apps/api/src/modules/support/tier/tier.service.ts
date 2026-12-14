import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { addWorkdays } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import { TierRepository, type TierTicketRow } from './tier.repository';

export interface Actor {
  id: number;
}

interface EvaluateResult {
  duplicate: boolean;
  tier: string;
  points: number;
  taskId: number | null;
  status: string;
}

const TIER_POINTS: Record<string, number> = { S1: 3, S2: 7, S2L: 13 };
const TIER_WORK_TYPE: Record<string, string> = {
  S1: 'B_S1',
  S2: 'B_S2',
  S2L: 'B_S2L',
};
const TIER_PLAN_DAYS: Record<string, number> = { S1: 0.5, S2: 1, S2L: 2 };

function shanghaiDate(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function currentMonth(now: Date): string {
  return shanghaiDate(now).slice(0, 7);
}

@Injectable()
export class TierService {
  constructor(
    private readonly db: DbService,
    private readonly repository: TierRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async evaluate(
    actor: Actor,
    ticketId: number,
    tier?: 'S1' | 'S2' | 'S2L',
  ): Promise<EvaluateResult> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      if (ticket.converted_to_project) {
        throw new AppError('RULE_SUPPORT_ALREADY_CONVERTED');
      }
      if (ticket.tier_status === 'approved') {
        return {
          duplicate: ticket.is_duplicate,
          tier: ticket.tier,
          points: TIER_POINTS[ticket.tier] ?? 0,
          taskId: ticket.task_id,
          status: 'approved',
        };
      }

      if (
        tier !== undefined &&
        ticket.tier_status !== 'approved' &&
        !ticket.converted_to_project
      ) {
        await q.query('UPDATE support_ticket SET tier = $2 WHERE id = $1', [
          ticketId,
          tier,
        ]);
      }

      const effectiveTier = tier ?? ticket.tier;
      if (
        effectiveTier !== 'S1' &&
        effectiveTier !== 'S2' &&
        effectiveTier !== 'S2L'
      ) {
        throw new AppError('VALIDATION_FAILED', '不支持的档位');
      }
      const points = TIER_POINTS[effectiveTier] ?? 0;

      const duplicateOf = await this.repository.findDuplicate(q, {
        ticketId,
        customer: ticket.customer,
        model: ticket.model ?? '',
        fwVersion: ticket.fw_version ?? '',
        issue: ticket.issue,
      });
      if (duplicateOf !== null) {
        await this.repository.markDuplicate(q, ticketId, now);
        await this.repository.insertEvent(q, {
          ticketId,
          fromStatus: ticket.status,
          toStatus: ticket.status,
          actorId: actor.id,
          comment: `重复问题，不重复计分（原单 ${duplicateOf}）`,
          now,
        });
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'support.tier.evaluate',
            targetType: 'support_ticket',
            targetId: String(ticketId),
            after: { duplicate: true, duplicateOf },
          },
          q,
        );
        return {
          duplicate: true,
          tier: effectiveTier,
          points,
          taskId: null,
          status: 'approved',
        };
      }

      if (effectiveTier === 'S2') {
        await this.repository.updateTierStatus(q, ticketId, 'pending', now);
        await this.repository.insertEvent(q, {
          ticketId,
          fromStatus: ticket.status,
          toStatus: ticket.status,
          actorId: actor.id,
          comment: 'S2 档位待经理审批',
          now,
        });
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'support.tier.evaluate',
            targetType: 'support_ticket',
            targetId: String(ticketId),
            after: { tier: effectiveTier, tierStatus: 'pending', points: 7 },
          },
          q,
        );
        return {
          duplicate: false,
          tier: effectiveTier,
          points: 7,
          taskId: null,
          status: 'pending',
        };
      }

      const task = await this.createScoredTask(q, ticket, points, now, effectiveTier);
      await this.repository.updateTierStatus(q, ticketId, 'approved', now);
      await this.repository.setTaskId(q, ticketId, task.id, now);
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: ticket.status,
        toStatus: ticket.status,
        actorId: actor.id,
        comment: `档位 ${effectiveTier}，生成 B 类任务 ${task.task_no}`,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.tier.evaluate',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          after: { tier: effectiveTier, points, taskId: task.id },
        },
        q,
      );
      return {
        duplicate: false,
        tier: effectiveTier,
        points,
        taskId: task.id,
        status: 'approved',
      };
    });
  }

  async approve(
    actor: Actor,
    ticketId: number,
    approve: boolean,
    reason?: string,
  ): Promise<EvaluateResult> {
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    if (!roles.includes('manager') && !roles.includes('boss')) {
      throw new AppError('PERM_FORBIDDEN', '仅经理可审批 S2 档位');
    }
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      if (ticket.tier !== 'S2' || ticket.tier_status !== 'pending') {
        throw new AppError('RULE_TASK_STATE_INVALID', '该支持单没有待审批的 S2 档位');
      }
      if (!approve) {
        await this.repository.updateTierStatus(q, ticketId, 'rejected', now);
        await this.repository.updateStatus(q, ticketId, 'PENDING_EVAL', now);
        await this.repository.insertEvent(q, {
          ticketId,
          fromStatus: ticket.status,
          toStatus: 'PENDING_EVAL',
          actorId: actor.id,
          comment: reason ?? '档位审批拒绝',
          now,
        });
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'support.tier.reject',
            targetType: 'support_ticket',
            targetId: String(ticketId),
            after: { tierStatus: 'rejected' },
            reason: reason ?? null,
          },
          q,
        );
        return { duplicate: false, tier: 'S2', points: 7, taskId: null, status: 'rejected' };
      }

      const task = await this.createScoredTask(q, ticket, 7, now, 'S2');
      await this.repository.updateTierStatus(q, ticketId, 'approved', now);
      await this.repository.setTaskId(q, ticketId, task.id, now);
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: ticket.status,
        toStatus: ticket.status,
        actorId: actor.id,
        comment: `S2 档位审批通过，生成 B 类任务 ${task.task_no}`,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.tier.approve',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          after: { tier: 'S2', points: 7, taskId: task.id },
        },
        q,
      );
      return { duplicate: false, tier: 'S2', points: 7, taskId: task.id, status: 'approved' };
    });
  }

  async submitEvidence(
    actor: Actor,
    ticketId: number,
    evidence: { rootCause: string; action: string; verification: string },
  ): Promise<{ status: string }> {
    const rootCause = evidence.rootCause.trim();
    const action = evidence.action.trim();
    const verification = evidence.verification.trim();
    if (!rootCause || !action || !verification) {
      throw new AppError('RULE_SUPPORT_EVIDENCE_REQUIRED');
    }
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      if (ticket.status !== 'IN_PROGRESS') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅处理中的支持单可提交证据');
      }
      if (ticket.assignee_id !== actor.id) {
        throw new AppError('PERM_FORBIDDEN', '仅当前处理人可操作');
      }
      await this.repository.updateEvidence(
        q,
        ticketId,
        { rootCause, action, verification },
        now,
      );
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: ticket.status,
        toStatus: 'PENDING_DEV_ACCEPT',
        actorId: actor.id,
        comment: '提交根因/动作/验证证据',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.evidence.submit',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          after: { rootCause, action, verification },
        },
        q,
      );
      return { status: 'pending_rd_acceptance' };
    });
  }

  async confirm(actor: Actor, ticketId: number): Promise<{ status: string }> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      await this.assertSalesOwner(q, actor, ticket);
      if (ticket.status !== 'CLOSED') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅已关闭支持单可确认');
      }
      const closedAt =
        (await this.repository.findLastEventTo(q, ticketId, 'CLOSED')) ??
        ticket.confirmed_at;
      if (!closedAt) {
        throw new AppError('RULE_TASK_STATE_INVALID', '缺少关闭时间');
      }
      const deadlineDate = addWorkdays(shanghaiDate(closedAt), 3, [], []);
      const deadline = new Date(`${deadlineDate}T23:59:59+08:00`);
      if (now.getTime() > deadline.getTime()) {
        throw new AppError('RULE_SUPPORT_CONFIRM_WINDOW_CLOSED');
      }

      await this.repository.confirm(q, ticketId, now);
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: 'CLOSED',
        toStatus: 'CLOSED',
        actorId: actor.id,
        comment: '销售确认关闭',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.confirm',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          after: { confirmedAt: now.toISOString() },
        },
        q,
      );
      return { status: 'closed' };
    });
  }

  async reopen(
    actor: Actor,
    ticketId: number,
    reason: string,
  ): Promise<{ status: string }> {
    if (reason.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', '重开原因必填');
    }
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      await this.assertSalesOwner(q, actor, ticket);
      if (!ticket.confirmed_at) {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅已确认支持单可重开');
      }
      if (now.getTime() - ticket.confirmed_at.getTime() > 7 * 24 * 60 * 60 * 1000) {
        throw new AppError('RULE_SUPPORT_REOPEN_WINDOW_CLOSED');
      }

      await this.repository.reopen(q, ticketId, now);
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: 'CLOSED',
        toStatus: 'IN_PROGRESS',
        actorId: actor.id,
        comment: reason.trim(),
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.reopen',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          before: { status: 'CLOSED' },
          after: { status: 'IN_PROGRESS' },
          reason: reason.trim(),
        },
        q,
      );
      return { status: 'processing' };
    });
  }

  async convertToProject(
    actor: Actor,
    ticketId: number,
  ): Promise<{ taskId: number; points: number }> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.requireTicket(q, ticketId);
      if (ticket.converted_to_project) {
        throw new AppError('RULE_SUPPORT_ALREADY_CONVERTED');
      }
      const period = await this.repository.findPeriod(q, currentMonth(now));
      if (!period) {
        throw new AppError('VALIDATION_FAILED', '当前月份周期不存在');
      }
      if (ticket.task_id !== null) {
        await this.repository.cancelTask(q, ticket.task_id, now);
      }

      const taskNo = `TS-A-${randomBytes(4).toString('hex').toUpperCase()}`;
      const task = await this.repository.createTask(q, {
        taskNo,
        title: `项目支持：${ticket.ticket_no}`,
        ownerId: ticket.assignee_id ?? ticket.submitter_id,
        category: 'A',
        workTypeCode: 'A_PROJECT',
        fixedPoints: 20,
        priority: ticket.priority,
        date: shanghaiDate(now),
        planDays: 3,
        ticketId,
        createdBy: actor.id,
        periodId: period.id,
        now,
      });
      await this.repository.markConverted(q, ticketId, now);
      await this.repository.setTaskId(q, ticketId, task.id, now);
      await this.repository.insertEvent(q, {
        ticketId,
        fromStatus: ticket.status,
        toStatus: ticket.status,
        actorId: actor.id,
        comment: `转为项目支持，生成 A 类任务 ${task.task_no}`,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.convert_to_project',
          targetType: 'support_ticket',
          targetId: String(ticketId),
          after: { taskId: task.id, points: 20 },
        },
        q,
      );
      return { taskId: task.id, points: 20 };
    });
  }

  async lowSupportMonth(
    userId: number,
    month: string,
  ): Promise<{
    userId: number;
    month: string;
    total: number;
    belowMinimum: boolean;
    needsFloor: boolean;
  }> {
    const total = await this.repository.scoreSum(this.db, userId, month);
    return {
      userId,
      month,
      total: Math.round(total * 10) / 10,
      belowMinimum: total < 5,
      needsFloor: total < 5,
    };
  }

  private async assertSalesOwner(
    q: Queryable,
    actor: Actor,
    ticket: TierTicketRow,
  ): Promise<void> {
    const roles = await this.repository.findRoleCodes(q, actor.id);
    if (!roles.includes('sales_ops') || ticket.submitter_id !== actor.id) {
      throw new AppError('PERM_FORBIDDEN', '仅提交人销售可操作');
    }
  }

  private async requireTicket(
    q: Queryable,
    ticketId: number,
  ): Promise<TierTicketRow> {
    const ticket = await this.repository.findTicket(q, ticketId);
    if (!ticket) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }
    return ticket;
  }

  private async createScoredTask(
    q: Queryable,
    ticket: TierTicketRow,
    points: number,
    now: Date,
    tier: 'S1' | 'S2' | 'S2L',
  ) {
    const period = await this.repository.findPeriod(q, currentMonth(now));
    if (!period) {
      throw new AppError('VALIDATION_FAILED', '当前月份周期不存在');
    }
    const taskNo = `TS-B-${randomBytes(4).toString('hex').toUpperCase()}`;
    return this.repository.createTask(q, {
      taskNo,
      title: `支持单：${ticket.ticket_no}`,
      ownerId: ticket.assignee_id ?? ticket.submitter_id,
      category: 'B',
      workTypeCode: TIER_WORK_TYPE[tier] ?? 'B_S2',
      fixedPoints: points,
      priority: ticket.priority,
      date: shanghaiDate(now),
      planDays: TIER_PLAN_DAYS[tier] ?? 1,
      ticketId: ticket.id,
      createdBy: ticket.submitter_id,
      periodId: period.id,
      now,
    });
  }
}
