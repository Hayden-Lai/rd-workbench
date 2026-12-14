import { Inject, Injectable } from '@nestjs/common';
import { addWorkdays } from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import {
  AppealsRepository,
  type AppealListItem,
  type AppealRow,
} from './appeals.repository';

export interface Actor {
  id: number;
}

export interface AppealView
  extends Omit<
    AppealRow,
    'status' | 'result' | 'reason' | 'decided_at'
  > {
  reason: string;
  status: string;
  result: string | null;
  decided_at: Date | null;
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

function parseResult(raw: string | null): {
  action?: string;
  result?: string;
  overridden?: boolean;
} {
  if (!raw) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { result: raw };
    }
    const record = parsed as Record<string, unknown>;
    return {
      ...(typeof record.action === 'string' ? { action: record.action } : {}),
      ...(typeof record.result === 'string' ? { result: record.result } : {}),
      ...(record.overridden === true ? { overridden: true } : {}),
    };
  } catch {
    return { result: raw };
  }
}

function toApiStatus(row: AppealRow): string {
  const parsed = parseResult(row.result);
  if (parsed.overridden) {
    return 'overridden';
  }
  switch (row.status) {
    case 'open':
      return 'pending';
    case 'resolved':
      return 'sustained';
    case 'closed':
      return 'rejected';
    default:
      return row.status;
  }
}

function toView(row: AppealRow): AppealView {
  const parsed = parseResult(row.result);
  return {
    id: row.id,
    type: row.type,
    applicant_id: row.applicant_id,
    target: row.target,
    reason:
      row.reason ?? (typeof row.target.reason === 'string' ? row.target.reason : ''),
    handler_id: row.handler_id,
    escalated: row.escalated,
    created_at: row.created_at,
    updated_at: row.updated_at,
    status: toApiStatus(row),
    decided_at: row.decided_at,
    result: parsed.result ?? null,
  };
}

@Injectable()
export class AppealsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: AppealsRepository,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async create(
    actor: Actor,
    dto: {
      type: string;
      target: Record<string, unknown>;
      reason: string;
    },
  ): Promise<AppealView> {
    if ([...dto.reason].length < 10) {
      throw new AppError('VALIDATION_FAILED', '申诉原因至少 10 字');
    }

    const periodId = Number(dto.target.periodId);
    if (!Number.isInteger(periodId) || periodId <= 0) {
      throw new AppError('VALIDATION_FAILED', '申诉目标缺少有效的 periodId');
    }
    const period = await this.repository.findPeriod(this.db, periodId);
    if (!period) {
      throw new AppError('NOT_FOUND', '期间不存在');
    }
    const batch = await this.repository.findPublishedBatch(this.db, periodId);
    if (!batch) {
      throw new AppError('RULE_APPEAL_WINDOW_CLOSED', '该期间结算尚未发布');
    }

    const now = this.clock.now();
    await this.assertWithinWindow(period.month, batch.published_at, now);

    return this.db.tx(async (q) => {
      const appeal = await this.repository.createAppeal(q, {
        type: dto.type,
        applicantId: actor.id,
        target: dto.target,
        reason: dto.reason,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'appeal.create',
          targetType: 'appeal',
          targetId: String(appeal.id),
          after: { type: dto.type, target: dto.target, reason: dto.reason },
        },
        q,
      );
      return toView(appeal);
    });
  }

  async list(
    actor: Actor,
    filter: { status?: string; page: number; pageSize: number },
  ): Promise<{ items: AppealView[]; page: number; pageSize: number; total: number }> {
    const ctx = await this.resolveScope(actor.id);
    const status = filter.status ? this.toDbStatus(filter.status) : undefined;
    const result = await this.repository.list(this.db, ctx, {
      ...filter,
      ...(status ? { status } : {}),
    });
    return {
      items: result.items.map((row) => toView(row as AppealListItem)),
      page: filter.page,
      pageSize: filter.pageSize,
      total: result.total,
    };
  }

  async handle(
    actor: Actor,
    id: number,
    action: 'sustain' | 'reject',
    resultText: string,
  ): Promise<AppealView> {
    const appeal = await this.requireAppeal(id);
    if (appeal.applicant_id === actor.id) {
      throw new AppError('PERM_SELF_REVIEW');
    }
    if (
      appeal.status !== 'open' &&
      appeal.status !== 'escalated'
    ) {
      throw new AppError('RULE_TASK_STATE_INVALID', '申诉已处理');
    }

    const now = this.clock.now();
    const roleCodes = await this.repository.findRoleCodes(this.db, actor.id);
    const perms = await this.permissionService.getEffectivePermissions(actor.id);
    const isManagerOrBoss =
      roleCodes.includes('manager') || roleCodes.includes('boss');
    const isLeader = roleCodes.includes('group_leader');

    if (
      appeal.type === 'score_adjust' &&
      isLeader &&
      !isManagerOrBoss &&
      !perms.permissions.includes('score.adjust')
    ) {
      return this.db.tx(async (q) => {
        await this.repository.updateAppeal(
          q,
          id,
          'escalated',
          null,
          JSON.stringify({ action, result: resultText, escalated: true }),
          true,
          now,
        );
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'appeal.escalate',
            targetType: 'appeal',
            targetId: String(id),
            after: { action, result: resultText, escalated: true },
          },
          q,
        );
        return toView(await this.requireAppeal(id));
      });
    }

    const dbStatus = action === 'sustain' ? 'resolved' : 'closed';
    return this.db.tx(async (q) => {
      await this.repository.updateAppeal(
        q,
        id,
        dbStatus,
        actor.id,
        JSON.stringify({ action, result: resultText }),
        false,
        now,
      );
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'appeal.handle',
          targetType: 'appeal',
          targetId: String(id),
          before: { status: appeal.status },
          after: { status: dbStatus, action, result: resultText },
        },
        q,
      );
      return toView(await this.requireAppeal(id));
    });
  }

  async override(
    actor: Actor,
    id: number,
    resultText: string,
  ): Promise<AppealView> {
    const roleCodes = await this.repository.findRoleCodes(this.db, actor.id);
    if (!roleCodes.includes('boss')) {
      throw new AppError('PERM_FORBIDDEN', '仅 BOSS 可复核申诉');
    }
    const appeal = await this.requireAppeal(id);
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      await this.repository.updateAppeal(
        q,
        id,
        'resolved',
        actor.id,
        JSON.stringify({ action: 'override', result: resultText, overridden: true }),
        false,
        now,
      );
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'appeal.override',
          targetType: 'appeal',
          targetId: String(id),
          before: { status: appeal.status },
          after: { status: 'overridden', result: resultText },
        },
        q,
      );
      return toView(await this.requireAppeal(id));
    });
  }

  private async assertWithinWindow(
    month: string,
    publishedAt: Date | null,
    now: Date,
  ): Promise<void> {
    const raw = await this.repository.findRuleParam(
      this.db,
      'appeal_window_days',
      month,
    );
    const days =
      typeof raw === 'number'
        ? raw
        : typeof raw === 'object' && raw !== null
          ? Number((raw as { days?: unknown }).days ?? 3)
          : 3;
    const base = (publishedAt ?? now).toISOString().slice(0, 10);
    const deadlineDate = addWorkdays(base, Math.max(1, days), [], []);
    const deadline = new Date(`${deadlineDate}T23:59:59+08:00`);
    if (now.getTime() > deadline.getTime()) {
      throw new AppError('RULE_APPEAL_WINDOW_CLOSED');
    }
  }

  private toDbStatus(status: string): string {
    switch (status) {
      case 'pending':
        return 'open';
      case 'sustained':
        return 'resolved';
      case 'rejected':
        return 'closed';
      case 'overridden':
        return 'resolved';
      default:
        return status;
    }
  }

  private async requireAppeal(id: number): Promise<AppealRow> {
    const appeal = await this.repository.findById(this.db, id);
    if (!appeal) {
      throw new AppError('NOT_FOUND', '申诉不存在');
    }
    return appeal;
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
