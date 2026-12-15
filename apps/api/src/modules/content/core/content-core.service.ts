import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { NotificationService } from '../../notifications/notification.service';
import { PermissionService } from '../../rbac/permission.service';
import {
  isDemandInContentScope,
  listGroupMemberIds,
  listTeamMemberIds,
  pickContentScope,
  type ContentScopeContext,
} from '../content-scope';
import {
  type CreateContentDemandDto,
  type UpdateContentDemandDto,
} from './content-core.dto';
import {
  ContentCoreRepository,
  type ContentDemandRow,
} from './content-core.repository';

export interface Actor {
  id: number;
}

interface ContentAccess {
  ctx: ContentScopeContext;
  canReviewAllSubmitted: boolean;
}

const DB_TO_API: Record<string, string> = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  POOLED: 'pooled',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
};

const API_TO_DB: Record<string, string> = {
  draft: 'DRAFT',
  submitted: 'SUBMITTED',
  pooled: 'POOLED',
  rejected: 'REJECTED',
  withdrawn: 'WITHDRAWN',
};

const DELETABLE_STATUSES = new Set([
  'DRAFT',
  'SUBMITTED',
  'WITHDRAWN',
  'REJECTED',
]);

function shanghaiDate(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '');
}

function parseRefs(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

@Injectable()
export class ContentCoreService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ContentCoreRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly notificationService: NotificationService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async create(
    actor: Actor,
    dto: CreateContentDemandDto,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      let demand: ContentDemandRow | null = null;
      for (let attempt = 0; attempt < 5 && !demand; attempt += 1) {
        const demandNo = `CD-${shanghaiDate(now)}-${randomBytes(2)
          .toString('hex')
          .toUpperCase()}`;
        demand = await this.repository.create(q, {
          demandNo,
          title: dto.title,
          audience: dto.audience,
          expectedAt: dto.expectedAt,
          kind: dto.kind,
          refs: JSON.stringify(dto.refs),
          format: dto.format,
          submitterId: actor.id,
          now,
        });
      }
      if (!demand) {
        throw new AppError('CONFLICT_DUPLICATE', '需求编号生成冲突，请重试');
      }
      await this.repository.insertEvent(q, {
        demandId: demand.id,
        fromStatus: null,
        toStatus: 'SUBMITTED',
        actorId: actor.id,
        comment: '提交内容需求',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.create',
          targetType: 'content_demand',
          targetId: String(demand.id),
          after: { demandNo: demand.demand_no, status: 'SUBMITTED' },
        },
        q,
      );
      return this.view(demand);
    });
  }

  async list(
    actor: Actor,
    filter: {
      page: number;
      pageSize: number;
      status?: string;
      kind?: string;
      submitter?: number;
    },
  ): Promise<{
    items: Array<Record<string, unknown>>;
    page: number;
    pageSize: number;
    total: number;
  }> {
    const { ctx, canReviewAllSubmitted } = await this.resolveContentAccess(
      actor.id,
    );
    const status = filter.status ? API_TO_DB[filter.status] : undefined;
    const result = await this.repository.list(this.db, ctx, {
      page: filter.page,
      pageSize: filter.pageSize,
      ...(status ? { status } : {}),
      ...(filter.kind ? { kind: filter.kind } : {}),
      ...(filter.submitter !== undefined
        ? { submitter: filter.submitter }
        : {}),
      ...(canReviewAllSubmitted ? { allowSubmittedReview: true } : {}),
    });
    return {
      items: result.items.map((row) => this.view(row)),
      page: filter.page,
      pageSize: filter.pageSize,
      total: result.total,
    };
  }

  async get(actor: Actor, id: number): Promise<Record<string, unknown>> {
    const demand = await this.requireVisible(actor, id, this.db, {
      allowPoolView: true,
      allowSubmittedReview: true,
    });
    return this.view(demand);
  }

  async update(
    actor: Actor,
    id: number,
    dto: UpdateContentDemandDto,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const demand = await this.requireVisible(actor, id, q);
      this.assertEditable(demand, actor);
      const updated = await this.repository.update(
        q,
        id,
        {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.audience !== undefined ? { audience: dto.audience } : {}),
          ...(dto.expectedAt !== undefined
            ? { expectedAt: dto.expectedAt }
            : {}),
          ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
          ...(dto.refs !== undefined ? { refs: JSON.stringify(dto.refs) } : {}),
          ...(dto.format !== undefined ? { format: dto.format } : {}),
        },
        now,
      );
      if (!updated) {
        throw new AppError('NOT_FOUND', '内容需求不存在');
      }
      await this.repository.insertEvent(q, {
        demandId: id,
        fromStatus: demand.status,
        toStatus: demand.status,
        actorId: actor.id,
        comment: '修改内容需求',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.update',
          targetType: 'content_demand',
          targetId: String(id),
          before: this.view(demand),
          after: this.view(updated),
        },
        q,
      );
      return this.view(updated);
    });
  }

  async withdraw(
    actor: Actor,
    id: number,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const demand = await this.requireVisible(actor, id, q);
      this.assertEditable(demand, actor);
      const updated = await this.repository.updateStatus(q, id, {
        status: 'WITHDRAWN',
        reviewerId: null,
        reviewResult: null,
        reviewReason: null,
        now,
      });
      if (!updated) {
        throw new AppError('NOT_FOUND', '内容需求不存在');
      }
      await this.repository.insertEvent(q, {
        demandId: id,
        fromStatus: demand.status,
        toStatus: 'WITHDRAWN',
        actorId: actor.id,
        comment: '提交人撤回',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.withdraw',
          targetType: 'content_demand',
          targetId: String(id),
          before: { status: demand.status },
          after: { status: 'WITHDRAWN' },
        },
        q,
      );
      return this.view(updated);
    });
  }

  async review(
    actor: Actor,
    id: number,
    input: { result: 'approve' | 'reject'; reason: string },
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();
    let title = '';

    const reviewed = await this.db.tx(async (q) => {
      const demand = await this.requireVisible(actor, id, q, {
        allowSubmittedReview: true,
      });
      if (demand.submitter_id === actor.id) {
        throw new AppError('PERM_SELF_REVIEW');
      }
      if (demand.status !== 'SUBMITTED') {
        throw new AppError('VALIDATION_FAILED', '仅已提交需求可评估');
      }
      const approve = input.result === 'approve';
      const updated = await this.repository.updateStatus(q, id, {
        status: approve ? 'POOLED' : 'REJECTED',
        reviewerId: actor.id,
        reviewResult: input.result,
        reviewReason: input.reason,
        now,
      });
      if (!updated) {
        throw new AppError('NOT_FOUND', '内容需求不存在');
      }
      title = updated.title;
      await this.repository.insertEvent(q, {
        demandId: id,
        fromStatus: demand.status,
        toStatus: approve ? 'POOLED' : 'REJECTED',
        actorId: actor.id,
        comment: `${approve ? '通过' : '拒绝'}：${input.reason}`,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.review',
          targetType: 'content_demand',
          targetId: String(id),
          before: { status: demand.status },
          after: {
            status: approve ? 'POOLED' : 'REJECTED',
            result: input.result,
          },
          reason: input.reason,
          result: input.result,
        },
        q,
      );
      return updated;
    });

    try {
      await this.notificationService.send('content.reviewed', reviewed.submitter_id, {
        title,
        result: input.result === 'approve' ? '通过' : '拒绝',
        reason: input.reason,
        link: '/content',
      });
    } catch {
      // 通知失败不影响评估结果。
    }

    return this.view(reviewed);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    await this.db.tx(async (q) => {
      const demand = await this.repository.findById(q, id);
      if (!demand) {
        throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
      }

      const { ctx } = await this.resolveContentAccess(actor.id, q);
      if (!isDemandInContentScope(demand, ctx)) {
        throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
      }

      if (demand.task_id !== null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '需求已进入处理流程，不能删除',
        );
      }
      if (!DELETABLE_STATUSES.has(demand.status)) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '需求已进入处理流程，不能删除',
        );
      }
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'content.request.delete',
          targetType: 'content_demand',
          targetId: String(id),
          before: this.view(demand),
        },
        q,
      );
      await this.repository.remove(q, id);
    });
  }

  private async requireVisible(
    actor: Actor,
    id: number,
    q: Queryable = this.db,
    opts: { allowSubmittedReview?: boolean; allowPoolView?: boolean } = {},
  ): Promise<ContentDemandRow> {
    const { ctx, canReviewAllSubmitted } = await this.resolveContentAccess(
      actor.id,
      q,
    );
    const allowSubmittedReview =
      opts.allowSubmittedReview === true && canReviewAllSubmitted;
    const allowPoolView = opts.allowPoolView === true;
    const demand = await this.repository.findByIdVisible(q, id, ctx, {
      allowSubmittedReview,
      allowPoolView,
    });
    if (!demand) {
      throw new AppError('NOT_FOUND', '内容需求不存在或无权访问');
    }
    return demand;
  }

  private assertEditable(demand: ContentDemandRow, actor: Actor): void {
    if (demand.submitter_id !== actor.id) {
      throw new AppError('PERM_FORBIDDEN', '仅提交人可操作');
    }
    if (demand.reviewer_id !== null) {
      throw new AppError('VALIDATION_FAILED', '已评估需求不可修改');
    }
    if (demand.status !== 'DRAFT' && demand.status !== 'SUBMITTED') {
      throw new AppError('VALIDATION_FAILED', '当前状态不可修改');
    }
  }

  private view(demand: ContentDemandRow): Record<string, unknown> {
    return {
      id: demand.id,
      demandNo: demand.demand_no,
      title: demand.title,
      audience: demand.audience,
      expectedAt: demand.expected_at,
      kind: demand.kind,
      refs: parseRefs(demand.refs),
      format: demand.format,
      submitterId: demand.submitter_id,
      status: DB_TO_API[demand.status] ?? demand.status,
      reviewerId: demand.reviewer_id,
      reviewResult: demand.review_result,
      reviewReason: demand.review_reason,
      version: demand.version,
      createdAt: demand.created_at,
      updatedAt: demand.updated_at,
    };
  }

  private async resolveContentAccess(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ContentAccess> {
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
    return {
      ctx: result,
      canReviewAllSubmitted:
        scope !== 'self' &&
        context.permissions.includes('content.request.review'),
    };
  }
}
