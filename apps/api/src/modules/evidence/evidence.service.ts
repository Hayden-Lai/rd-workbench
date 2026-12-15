import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import type { EvidenceBody } from './evidence.dto';
import {
  EvidenceRepository,
  type EvidenceRow,
  type EvidenceTaskRow,
} from './evidence.repository';

const MIN_EVIDENCE_CHARS = 50;
const SUPPORT_REQUIRED_KEYWORDS = ['根因', '动作', '验证'] as const;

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
export class EvidenceService {
  constructor(
    private readonly db: DbService,
    private readonly repository: EvidenceRepository,
    private readonly periodService: PeriodService,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async submit(
    taskId: number,
    userId: number,
    body: EvidenceBody,
  ): Promise<EvidenceRow> {
    const now = this.clock.now();
    const text = body.text;

    return this.db.tx(async (q) => {
      const task = await this.requireOwnTask(q, taskId, userId);
      if (task.status !== 'active' && task.status !== 'blocked') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中或阻塞的任务可以提交证据',
        );
      }

      this.assertMinimumLength(text);
      this.assertSupportFields(task, text);

      const isLate = await this.isLateSubmission(task.period_month, now);

      await this.repository.lockTask(q, taskId);
      const version = await this.repository.nextVersion(q, taskId);
      const evidence = await this.repository.insertEvidence(q, {
        taskId,
        version,
        text,
        links: body.links ?? [],
        attachmentIds: body.attachmentIds ?? [],
        now,
        isLate,
      });

      await this.repository.updateTaskStatus(q, taskId, 'pending', now);

      await this.auditService.write(
        {
          actorId: userId,
          action: 'evidence.submit',
          targetType: 'task_evidence',
          targetId: String(evidence.id),
          after: { taskId, version, isLate },
        },
        q,
      );

      return evidence;
    });
  }

  async update(
    taskId: number,
    version: number,
    userId: number,
    body: EvidenceBody,
  ): Promise<EvidenceRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const task = await this.requireOwnTask(q, taskId, userId);
      if (task.status === 'accepted' || task.status === 'rejected') {
        throw new AppError('RULE_EVIDENCE_LOCKED');
      }

      this.assertMinimumLength(body.text);
      this.assertSupportFields(task, body.text);

      const existing = await this.repository.findVersion(q, taskId, version);
      if (!existing) {
        throw new AppError('NOT_FOUND', '证据版本不存在');
      }

      const isLate = await this.isLateSubmission(task.period_month, now);

      await this.repository.lockTask(q, taskId);
      const nextVersion = await this.repository.nextVersion(q, taskId);
      const evidence = await this.repository.insertEvidence(q, {
        taskId,
        version: nextVersion,
        text: body.text,
        links: body.links ?? existing.links,
        attachmentIds: body.attachmentIds ?? existing.attachment_ids,
        now,
        isLate,
      });

      await this.auditService.write(
        {
          actorId: userId,
          action: 'evidence.update',
          targetType: 'task_evidence',
          targetId: String(evidence.id),
          before: { version: existing.version, text: existing.text },
          after: { version: evidence.version, text: evidence.text, isLate },
        },
        q,
      );

      return evidence;
    });
  }

  async list(taskId: number, userId: number): Promise<EvidenceRow[]> {
    await this.requireReadAccess(this.db, taskId, userId);
    return this.repository.listEvidence(this.db, taskId);
  }

  async getVersion(
    taskId: number,
    version: number,
    userId: number,
  ): Promise<EvidenceRow> {
    await this.requireReadAccess(this.db, taskId, userId);
    const evidence = await this.repository.findVersion(this.db, taskId, version);
    if (!evidence) {
      throw new AppError('NOT_FOUND', '证据版本不存在');
    }
    return evidence;
  }

  private async requireOwnTask(
    q: Queryable,
    taskId: number,
    userId: number,
  ): Promise<EvidenceTaskRow> {
    const task = await this.repository.findTask(q, taskId);
    if (!task || task.owner_id !== userId) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return task;
  }

  private async requireReadAccess(
    q: Queryable,
    taskId: number,
    userId: number,
  ): Promise<EvidenceTaskRow> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const hasWildcard = context.permissions.includes('*');
    const hasTaskEvidence =
      hasWildcard || context.permissions.includes('task.evidence');
    const hasAcceptanceReview =
      hasWildcard || context.permissions.includes('acceptance.review');

    // 二者权限都没有：明确返回 403，不判断任务是否存在，避免泄露存在性。
    if (!hasTaskEvidence && !hasAcceptanceReview) {
      throw new AppError('PERM_FORBIDDEN');
    }

    const task = await this.repository.findTask(q, taskId);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    // (a) 任务负责人本人可读。
    if (task.owner_id === userId) {
      return task;
    }

    // (b) 非负责人只有验收人且任务负责人在其数据范围内才可读。
    // 持有 task.evidence 但不是负责人且无验收权限：范围不符，按 404 处理。
    if (!hasAcceptanceReview) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const ctx = await this.resolveScope(userId, q, context.scopes);
    const scopedTask = await this.repository.findTaskInScope(q, taskId, ctx);
    if (!scopedTask) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return scopedTask;
  }

  private async resolveScope(
    userId: number,
    q: Queryable,
    scopes: string[],
  ): Promise<ScopeContext> {
    let best: Scope = 'self';
    for (const value of scopes) {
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

  private assertMinimumLength(text: string): void {
    if ([...text].length < MIN_EVIDENCE_CHARS) {
      throw new AppError('RULE_EVIDENCE_TOO_SHORT');
    }
  }

  private assertSupportFields(task: EvidenceTaskRow, text: string): void {
    if (task.category !== 'B' || task.source_type !== 'support_ticket') {
      return;
    }
    const missing = SUPPORT_REQUIRED_KEYWORDS.filter(
      (keyword) => !text.includes(keyword),
    );
    if (missing.length > 0) {
      throw new AppError('RULE_EVIDENCE_INCOMPLETE', undefined, { missing });
    }
  }

  private async isLateSubmission(
    month: string,
    now: Date,
  ): Promise<boolean> {
    const timeline = await this.periodService.getTimeline(month);
    const dueTime = Date.parse(String(timeline.stages.evidence_due));
    return now.getTime() > dueTime;
  }
}
