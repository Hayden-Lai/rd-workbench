import { Inject, Injectable } from '@nestjs/common';
import {
  determineAcceptanceMode,
  type AcceptanceMode,
  type TaskCategory,
  type TaskPriority,
} from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import { assertNotSelfReview, type Scope, type ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import {
  AcceptanceRepository,
  type QueueRow,
  type ReviewTaskRow,
} from './acceptance.repository';

export interface Actor {
  id: number;
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

@Injectable()
export class AcceptanceService {
  constructor(
    private readonly db: DbService,
    private readonly repository: AcceptanceRepository,
    private readonly periodService: PeriodService,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async getQueue(
    actor: Actor,
    filter: { month?: string; status?: string; workTypeCode?: string },
  ): Promise<{ items: QueueRow[] }> {
    const ctx = await this.resolveScope(actor.id);
    const items = await this.repository.findQueue(this.db, ctx, filter);
    return { items };
  }

  async accept(
    actor: Actor,
    taskId: number,
    reason?: string,
  ): Promise<QueueRow> {
    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const task = await this.requireTask(q, taskId, ctx);
      assertNotSelfReview(actor.id, task.owner_id);
      this.assertPending(task);

      const mode = this.modeOf(task);
      const inserted = await this.repository.insertAcceptance(q, {
        taskId,
        reviewerId: actor.id,
        result: 'pass',
        reason: reason?.trim() || null,
        mode,
        now,
      });
      if (!inserted) {
        throw new AppError('RULE_TASK_STATE_INVALID', '该任务已验收');
      }

      await this.repository.updateTaskStatus(q, taskId, 'accepted', now);
      await this.writeAudit(q, actor.id, task, 'acceptance.pass', 'accepted', reason);

      return this.requireTask(q, taskId, ctx);
    });
  }

  async reject(
    actor: Actor,
    taskId: number,
    reason: string,
  ): Promise<QueueRow> {
    if (reason.trim().length === 0) {
      throw new AppError('RULE_REASON_REQUIRED');
    }

    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const task = await this.requireTask(q, taskId, ctx);
      assertNotSelfReview(actor.id, task.owner_id);
      this.assertPending(task);

      const mode = this.modeOf(task);
      const inserted = await this.repository.insertAcceptance(q, {
        taskId,
        reviewerId: actor.id,
        result: 'fail',
        reason: reason.trim(),
        mode,
        now,
      });
      if (!inserted) {
        throw new AppError('RULE_TASK_STATE_INVALID', '该任务已验收');
      }

      await this.repository.updateTaskStatus(q, taskId, 'active', now);
      await this.writeAudit(q, actor.id, task, 'acceptance.reject', 'active', reason);

      return this.requireTask(q, taskId, ctx);
    });
  }

  async batchAccept(
    actor: Actor,
    taskIds: number[],
  ): Promise<{ processed: number; excluded: number }> {
    const now = this.clock.now();
    let processed = 0;
    let excluded = 0;

    await this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      for (const taskId of taskIds) {
        const task = await this.repository.findTask(q, taskId, ctx);
        if (!task) {
          continue;
        }
        if (task.owner_id === actor.id) {
          excluded += 1;
          continue;
        }
        if (task.status !== 'pending') {
          continue;
        }

        const mode = this.modeOf(task);
        const inserted = await this.repository.insertAcceptance(q, {
          taskId,
          reviewerId: actor.id,
          result: 'pass',
          reason: null,
          mode,
          now,
        });
        if (!inserted) {
          continue;
        }
        await this.repository.updateTaskStatus(q, taskId, 'accepted', now);
        await this.writeAudit(q, actor.id, task, 'acceptance.pass', 'accepted', null);
        processed += 1;
      }
    });

    return { processed, excluded };
  }

  async autoPassDue(now: Date = this.clock.now()): Promise<{ processed: number }> {
    const candidates = await this.repository.findAutoPassCandidates(this.db);
    let processed = 0;

    for (const task of candidates) {
      if (this.modeOf(task) !== 'sample') {
        continue;
      }

      const timeline = await this.periodService.getTimeline(task.period_month);
      if (now.getTime() < new Date(timeline.stages.acceptance_due).getTime()) {
        continue;
      }

      await this.db.tx(async (q) => {
        const inserted = await this.repository.insertAcceptance(q, {
          taskId: task.task_id,
          reviewerId: null,
          result: 'auto_pass',
          reason: '验收截止自动通过',
          mode: 'sample',
          now,
        });
        if (!inserted) {
          return;
        }
        await this.repository.updateTaskStatus(q, task.task_id, 'accepted', now);
        await this.auditService.write(
          {
            actorId: null,
            action: 'acceptance.auto_pass',
            targetType: 'task',
            targetId: String(task.task_id),
            before: { status: 'pending' },
            after: { status: 'accepted', result: 'auto_pass' },
            reason: '验收截止自动通过',
          },
          q,
        );
        processed += 1;
      });
    }

    return { processed };
  }

  private modeOf(task: ReviewTaskRow | QueueRow): AcceptanceMode {
    return determineAcceptanceMode({
      id: String(task.task_id),
      ownerId: String(task.owner_id),
      reviewerId: '0',
      category: task.category as TaskCategory,
      priority: task.priority as TaskPriority,
      workTypeCode: task.work_type_code,
      evidenceText: task.evidence_summary ?? '',
      isSampled: task.is_sampled,
    });
  }

  private assertPending(task: ReviewTaskRow): void {
    if (task.status !== 'pending') {
      throw new AppError('RULE_TASK_STATE_INVALID', '只有待验收任务可以处理');
    }
  }

  private async requireTask(
    q: Queryable,
    taskId: number,
    ctx: ScopeContext,
  ): Promise<ReviewTaskRow> {
    const task = await this.repository.findTask(q, taskId, ctx);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return task;
  }

  private async writeAudit(
    q: Queryable,
    actorId: number,
    task: ReviewTaskRow,
    action: string,
    status: string,
    reason: string | null | undefined,
  ): Promise<void> {
    await this.auditService.write(
      {
        actorId,
        action,
        targetType: 'task',
        targetId: String(task.task_id),
        before: { status: task.status },
        after: { status },
        reason: reason?.trim() || null,
      },
      q,
    );
  }

  private async resolveScope(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    let best: Scope = 'self';
    for (const value of context.scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    if (best === 'group') {
      const groupIds = await this.crudRepository.listDirectGroupUserIds(q, userId);
      return { userId, scope: best, groupIds };
    }
    if (best === 'team') {
      const teamIds = await this.crudRepository.listTeamUserIds(q, userId);
      return { userId, scope: best, teamIds };
    }
    return { userId, scope: best };
  }
}
