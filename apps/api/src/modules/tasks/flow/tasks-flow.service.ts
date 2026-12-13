import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import { TasksCrudRepository } from '../crud/tasks-crud.repository';
import {
  TasksFlowRepository,
  type TaskListFilter,
  type TaskRow,
} from './tasks-flow.repository';
import { assertTransition, type TaskStatus } from './task-status';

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

function isDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

@Injectable()
export class TasksFlowService {
  constructor(
    private readonly db: DbService,
    private readonly repository: TasksFlowRepository,
    private readonly crudRepository: TasksCrudRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async list(
    actor: Actor,
    filter: TaskListFilter,
  ): Promise<{ items: TaskRow[]; page: number; pageSize: number; total: number }> {
    const ctx = await this.resolveScope(actor.id);
    const { items, total } = await this.repository.list(this.db, ctx, filter);
    return { items, page: filter.page, pageSize: filter.pageSize, total };
  }

  async getDetail(actor: Actor, id: number): Promise<TaskRow> {
    const ctx = await this.resolveScope(actor.id);
    const task = await this.repository.findVisible(this.db, id, ctx);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return task;
  }

  async transition(
    actor: Actor,
    id: number,
    to: TaskStatus,
    reason?: string,
  ): Promise<TaskRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const visible = await this.repository.findVisible(q, id, ctx);
      if (!visible) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      const locked = await this.repository.lockTask(q, id);
      if (!locked) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      assertTransition(locked.status, to);

      const trimmedReason = reason?.trim() ?? '';
      if (to === 'cancelled' && trimmedReason.length === 0) {
        throw new AppError('VALIDATION_FAILED', '取消任务必须填写原因');
      }

      const affected = await this.repository.updateStatus(
        q,
        id,
        locked.status,
        to,
        locked.version,
        now,
      );
      if (affected === 0) {
        throw await this.conflictError(q, id, locked.status);
      }

      if (to === 'cancelled') {
        await this.repository.insertChangeLog(q, {
          taskId: id,
          changedBy: actor.id,
          type: 'cancel_prepaid_reversal',
          before: { status: locked.status },
          after: { status: 'cancelled', cancelPrepaid: true },
          reason: trimmedReason || null,
          now,
        });
      }

      await this.repository.insertChangeLog(q, {
        taskId: id,
        changedBy: actor.id,
        type: 'status_change',
        before: { status: locked.status },
        after: { status: to },
        reason: trimmedReason || null,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.transition',
          targetType: 'task',
          targetId: String(id),
          before: { status: locked.status },
          after: { status: to },
          reason: trimmedReason || null,
        },
        q,
      );

      return this.requireVisible(q, id, ctx);
    });
  }

  async block(
    actor: Actor,
    id: number,
    reason: string,
    followUpDate: string,
  ): Promise<TaskRow> {
    if (reason.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', '阻塞必须填写原因');
    }
    if (!isDateString(followUpDate)) {
      throw new AppError('VALIDATION_FAILED', '阻塞必须填写跟进日期');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const visible = await this.repository.findVisible(q, id, ctx);
      if (!visible) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      const locked = await this.repository.lockTask(q, id);
      if (!locked) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      assertTransition(locked.status, 'blocked');

      const affected = await this.repository.updateStatus(
        q,
        id,
        locked.status,
        'blocked',
        locked.version,
        now,
      );
      if (affected === 0) {
        throw await this.conflictError(q, id, locked.status);
      }

      await this.repository.insertChangeLog(q, {
        taskId: id,
        changedBy: actor.id,
        type: 'block',
        before: { status: locked.status },
        after: { status: 'blocked', follow_up_date: followUpDate },
        reason: reason.trim(),
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.block',
          targetType: 'task',
          targetId: String(id),
          before: { status: locked.status },
          after: { status: 'blocked', followUpDate },
          reason: reason.trim(),
        },
        q,
      );

      return this.requireVisible(q, id, ctx);
    });
  }

  async updateProgress(
    actor: Actor,
    id: number,
    progress: number,
  ): Promise<TaskRow> {
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      throw new AppError('VALIDATION_FAILED', '进度必须是 0–100 的整数');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ctx = await this.resolveScope(actor.id, q);
      const visible = await this.repository.findVisible(q, id, ctx);
      if (!visible) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      const locked = await this.repository.lockTask(q, id);
      if (!locked) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      const affected = await this.repository.updateProgress(
        q,
        id,
        progress,
        locked.version,
        now,
      );
      if (affected === 0) {
        throw new AppError('CONFLICT_VERSION', '任务已被他人修改，请刷新后重试');
      }

      await this.repository.insertChangeLog(q, {
        taskId: id,
        changedBy: actor.id,
        type: 'progress',
        before: { progress: visible.progress },
        after: { progress },
        reason: null,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.progress',
          targetType: 'task',
          targetId: String(id),
          before: { progress: visible.progress },
          after: { progress },
        },
        q,
      );

      return this.requireVisible(q, id, ctx);
    });
  }

  async stale(actor: Actor, days = 3): Promise<{ items: TaskRow[] }> {
    const before = new Date(this.clock.now().getTime() - days * 24 * 60 * 60 * 1000);
    const ctx = await this.resolveScope(actor.id);
    const items = await this.repository.listStale(this.db, ctx, before, 100);
    return { items };
  }

  private async requireVisible(
    q: Queryable,
    id: number,
    ctx: ScopeContext,
  ): Promise<TaskRow> {
    const task = await this.repository.findVisible(q, id, ctx);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return task;
  }

  private async conflictError(
    q: Queryable,
    id: number,
    expectedStatus: string,
  ): Promise<AppError> {
    const current = await this.repository.lockTask(q, id);
    if (current && current.status !== expectedStatus) {
      return new AppError(
        'RULE_TASK_STATE_INVALID',
        `任务状态不能从 ${current.status} 流转`,
      );
    }
    return new AppError('CONFLICT_VERSION', '任务已被他人修改，请刷新后重试');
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
