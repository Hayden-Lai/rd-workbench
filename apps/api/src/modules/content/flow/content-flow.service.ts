import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { isWorkday } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import {
  listGroupMemberIds,
  listTeamMemberIds,
  pickContentScope,
  type ContentScopeContext,
} from '../content-scope';
import {
  ContentFlowRepository,
  type FlowDemandRow,
} from './content-flow.repository';

export interface Actor {
  id: number;
}

const DB_TO_API: Record<string, string> = {
  POOLED: 'pooled',
  APPROVED: 'pooled',
  CLAIMED: 'claimed',
  EXECUTING: 'executing',
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  CONFIRMED: 'confirmed',
  DONE: 'done',
};

const KIND_WORK_TYPE: Record<string, string> = {
  ARTICLE: 'C_DEEP',
  VIDEO: 'C_VIDEO',
  TUTORIAL: 'C_TUTORIAL',
  CASE_STUDY: 'C_CASE',
  WHITEPAPER: 'C_DEEP',
  OTHER: 'C_WIKI',
};

const WORK_TYPE_POINTS: Record<string, number> = {
  C_DEEP: 10,
  C_VIDEO: 8,
  C_TUTORIAL: 8,
  C_CASE: 6,
  C_WIKI: 4,
};

const WORK_TYPE_DAYS: Record<string, number> = {
  C_DEEP: 1.5,
  C_VIDEO: 1.5,
  C_TUTORIAL: 1.5,
  C_CASE: 1,
  C_WIKI: 0.5,
};

function shanghaiDate(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function currentMonth(now: Date): string {
  return shanghaiDate(now).slice(0, 7);
}

@Injectable()
export class ContentFlowService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ContentFlowRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async claim(actor: Actor, demandId: number): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const existing = await this.repository.findByIdForQueueAction(q, demandId, ctx);
      if (!existing) {
        throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
      }

      const updated = await this.repository.claim(q, demandId, actor.id, now);
      if (!updated) {
        await this.classifyClaimFailure(q, demandId);
      }
      const row = updated as FlowDemandRow;
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'POOLED',
        toStatus: 'CLAIMED',
        actorId: actor.id,
        comment: '认领内容需求',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.claim',
          targetType: 'content_demand',
          targetId: String(demandId),
          before: { status: 'pooled' },
          after: { status: 'claimed', claimerId: actor.id },
        },
        q,
      );
      return this.view(row);
    });
  }

  async assign(
    actor: Actor,
    demandId: number,
    assigneeId: number,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const existing = await this.repository.findByIdForQueueAction(q, demandId, ctx);
      if (!existing) {
        throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
      }

      const updated = await this.repository.assign(q, demandId, assigneeId, now);
      if (!updated) {
        await this.classifyClaimFailure(q, demandId);
      }
      const row = updated as FlowDemandRow;
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'POOLED',
        toStatus: 'CLAIMED',
        actorId: actor.id,
        comment: `指派给用户 ${assigneeId}`,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.assign',
          targetType: 'content_demand',
          targetId: String(demandId),
          before: { status: 'pooled' },
          after: { status: 'claimed', claimerId: assigneeId },
        },
        q,
      );
      return this.view(row);
    });
  }

  async start(actor: Actor, demandId: number): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const demand = await this.requireDemand(q, demandId, ctx);
      this.assertClaimer(demand, actor);
      if (demand.status !== 'CLAIMED') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅已认领需求可开始执行');
      }
      const updated = await this.repository.updateStatus(
        q,
        demandId,
        'CLAIMED',
        'EXECUTING',
        now,
      );
      if (!updated) {
        throw new AppError('RULE_TASK_STATE_INVALID');
      }
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'CLAIMED',
        toStatus: 'EXECUTING',
        actorId: actor.id,
        comment: '开始执行',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.start',
          targetType: 'content_demand',
          targetId: String(demandId),
          after: { status: 'executing' },
        },
        q,
      );
      return this.view(updated);
    });
  }

  async submitForReview(
    actor: Actor,
    demandId: number,
    evidence?: string,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const demand = await this.requireDemand(q, demandId, ctx);
      this.assertClaimer(demand, actor);
      if (demand.status !== 'EXECUTING') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅执行中需求可提交');
      }
      const counts = await this.repository.countAccepted(q, demandId);
      if (counts.total === 0) {
        await this.createTasks(q, demand, actor, now);
      }
      const updated = await this.repository.updateStatus(
        q,
        demandId,
        'EXECUTING',
        'PENDING_REVIEW',
        now,
      );
      if (!updated) {
        throw new AppError('RULE_TASK_STATE_INVALID');
      }
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'EXECUTING',
        toStatus: 'PENDING_REVIEW',
        actorId: actor.id,
        comment: evidence?.trim() || '提交发布审核',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.submit',
          targetType: 'content_demand',
          targetId: String(demandId),
          after: { status: 'pending_review', taskId: demand.task_id },
        },
        q,
      );
      return this.view(updated);
    });
  }

  async publish(actor: Actor, demandId: number): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const demand = await this.requireDemand(q, demandId, ctx);
      this.assertClaimer(demand, actor);
      if (demand.status !== 'PENDING_REVIEW') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅待审核需求可发布');
      }
      const counts = await this.repository.countAccepted(q, demandId);
      if (counts.total === 0 || counts.accepted !== counts.total) {
        throw new AppError('RULE_TASK_STATE_INVALID', '关联任务尚未全部验收');
      }
      const updated = await this.repository.updateStatus(
        q,
        demandId,
        'PENDING_REVIEW',
        'PUBLISHED',
        now,
      );
      if (!updated) {
        throw new AppError('RULE_TASK_STATE_INVALID');
      }
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'PENDING_REVIEW',
        toStatus: 'PUBLISHED',
        actorId: actor.id,
        comment: '发布内容',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.publish',
          targetType: 'content_demand',
          targetId: String(demandId),
          after: { status: 'published' },
        },
        q,
      );
      return this.view(updated);
    });
  }

  async confirm(actor: Actor, demandId: number): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveContentScope(actor.id, q);
      const demand = await this.requireDemand(q, demandId, ctx);
      const roles = await this.repository.findRoleCodes(q, actor.id);
      if (demand.submitter_id !== actor.id && !roles.includes('sales_ops')) {
        throw new AppError('PERM_FORBIDDEN', '仅提交人或销售可确认');
      }
      if (demand.status !== 'PUBLISHED') {
        throw new AppError('RULE_TASK_STATE_INVALID', '仅已发布需求可确认');
      }
      const updated = await this.repository.updateStatus(
        q,
        demandId,
        'PUBLISHED',
        'CONFIRMED',
        now,
      );
      if (!updated) {
        throw new AppError('RULE_TASK_STATE_INVALID');
      }
      await this.repository.insertEvent(q, {
        demandId,
        fromStatus: 'PUBLISHED',
        toStatus: 'CONFIRMED',
        actorId: actor.id,
        comment: '销售确认',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.confirm',
          targetType: 'content_demand',
          targetId: String(demandId),
          after: { status: 'confirmed' },
        },
        q,
      );
      return this.view(updated);
    });
  }

  async overdueForReview(
    actor: Actor,
    now: Date = this.clock.now(),
  ): Promise<Array<Record<string, unknown>>> {
    const ctx = await this.resolveContentScope(actor.id);
    const cutoff = this.cutoff(now, 2);
    const rows = await this.repository.listOverdue(this.db, ctx, cutoff);
    return rows.map((row) => this.view(row));
  }

  async overdueForUpgrade(
    actor: Actor,
    now: Date = this.clock.now(),
  ): Promise<Array<Record<string, unknown>>> {
    const ctx = await this.resolveContentScope(actor.id);
    const cutoff = this.cutoff(now, 5);
    const rows = await this.repository.listOverdue(this.db, ctx, cutoff);
    return rows.map((row) => this.view(row));
  }

  private cutoff(now: Date, workdays: number): Date {
    const date = new Date(`${shanghaiDate(now)}T00:00:00Z`);
    let count = 0;
    while (count < workdays) {
      date.setUTCDate(date.getUTCDate() - 1);
      if (isWorkday(date.toISOString().slice(0, 10), [], [])) {
        count += 1;
      }
    }
    return new Date(`${date.toISOString().slice(0, 10)}T00:00:00+08:00`);
  }

  private async createTasks(
    q: Queryable,
    demand: FlowDemandRow,
    actor: Actor,
    now: Date,
  ): Promise<void> {
    const period = await this.repository.findPeriod(q, currentMonth(now));
    if (!period) {
      throw new AppError('VALIDATION_FAILED', '当前月份周期不存在');
    }
    const workType = KIND_WORK_TYPE[demand.kind] ?? 'C_WIKI';
    const basePoints = WORK_TYPE_POINTS[workType] ?? 4;
    const planDays = WORK_TYPE_DAYS[workType] ?? 0.5;
    const claimerId = demand.claimer_id;
    if (claimerId === null) {
      throw new AppError('VALIDATION_FAILED', '缺少认领人');
    }

    let collaborator: number | null = null;
    let collaboratorShare = 0;
    if (demand.collaborator_id !== null) {
      if (demand.collaborator_share !== 40) {
        throw new AppError('VALIDATION_FAILED', '合作分成仅支持 60/40');
      }
      collaborator = demand.collaborator_id;
      collaboratorShare = 40;
    }

    const primaryPoints =
      Math.round(basePoints * ((100 - collaboratorShare) / 100) * 100) / 100;
    const primaryTask = await this.repository.insertTask(q, {
      taskNo: `TS-C-${randomBytes(4).toString('hex').toUpperCase()}`,
      title: `内容需求：${demand.title}`,
      ownerId: claimerId,
      workTypeCode: workType,
      snapshot: JSON.stringify({ code: workType }),
      fixedPoints: primaryPoints,
      startDate: shanghaiDate(now),
      dueDate: shanghaiDate(now),
      planDays,
      demandId: demand.id,
      createdBy: actor.id,
      periodId: period.id,
      now,
    });
    await this.repository.linkTask(q, demand.id, primaryTask.id, now);

    if (collaborator !== null) {
      const sharePoints =
        Math.round(basePoints * (collaboratorShare / 100) * 100) / 100;
      await this.repository.insertTask(q, {
        taskNo: `TS-C-${randomBytes(4).toString('hex').toUpperCase()}`,
        title: `内容需求协作：${demand.title}`,
        ownerId: collaborator,
        workTypeCode: workType,
        snapshot: JSON.stringify({ code: workType }),
        fixedPoints: sharePoints,
        startDate: shanghaiDate(now),
        dueDate: shanghaiDate(now),
        planDays,
        demandId: demand.id,
        createdBy: actor.id,
        periodId: period.id,
        now,
      });
    }
  }

  private async classifyClaimFailure(
    q: Queryable,
    demandId: number,
  ): Promise<never> {
    const row = await this.repository.findById(q, demandId);
    if (!row) {
      throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
    }
    if (row.claimer_id !== null) {
      throw new AppError('CONFLICT_CLAIMED');
    }
    throw new AppError('RULE_TASK_STATE_INVALID', '当前状态不可认领');
  }

  private async requireDemand(
    q: Queryable,
    id: number,
    ctx: ContentScopeContext,
  ): Promise<FlowDemandRow> {
    const demand = await this.repository.findByIdVisible(q, id, ctx);
    if (!demand) {
      throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
    }
    return demand;
  }

  private assertClaimer(demand: FlowDemandRow, actor: Actor): void {
    if (demand.claimer_id !== actor.id) {
      throw new AppError('PERM_FORBIDDEN', '仅认领人可操作');
    }
  }

  private view(demand: FlowDemandRow): Record<string, unknown> {
    return {
      id: demand.id,
      demandNo: demand.demand_no,
      title: demand.title,
      audience: demand.audience,
      expectedAt: demand.expected_at,
      kind: demand.kind,
      format: demand.format,
      submitterId: demand.submitter_id,
      status: DB_TO_API[demand.status] ?? demand.status,
      reviewerId: demand.reviewer_id,
      claimerId: demand.claimer_id,
      taskId: demand.task_id,
      collaboratorId: demand.collaborator_id,
      collaboratorShare: demand.collaborator_share,
      updatedAt: demand.updated_at,
      createdAt: demand.created_at,
    };
  }

  private async resolveContentScope(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ContentScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const scope = pickContentScope(context.scopes);
    const result: ContentScopeContext = {
      userId,
      scope,
      memberIds: [],
      hasPoolView: context.permissions.includes('content.pool.view'),
    };
    if (scope === 'group') {
      result.memberIds = await listGroupMemberIds(q, userId);
    } else if (scope === 'team') {
      result.memberIds = await listTeamMemberIds(q, userId);
    }
    return result;
  }
}
