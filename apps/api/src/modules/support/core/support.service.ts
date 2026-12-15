import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import { TasksCrudRepository } from '../../tasks/crud/tasks-crud.repository';
import type {
  CreateSupportTicketDto,
  SupportTransitionDto,
} from './support.dto';
import {
  SupportRepository,
  type SupportEventRow,
  type SupportTicketRow,
} from './support.repository';

export interface Actor {
  id: number;
}

const DB_TO_API: Record<string, string> = {
  PENDING_EVAL: 'pending_evaluation',
  CLAIMED: 'claimed',
  IN_PROGRESS: 'processing',
  PENDING_DEV_ACCEPT: 'pending_rd_acceptance',
  PENDING_REVIEW: 'pending_review',
  CLOSED: 'closed',
  VOID: 'cancelled',
};

const API_TO_DB: Record<string, string> = {
  pending_evaluation: 'PENDING_EVAL',
  claimed: 'CLAIMED',
  processing: 'IN_PROGRESS',
  pending_rd_acceptance: 'PENDING_DEV_ACCEPT',
  pending_review: 'PENDING_REVIEW',
  closed: 'CLOSED',
  cancelled: 'VOID',
};

const SALES_FIELDS = [
  'id',
  'ticketNo',
  'customer',
  'model',
  'fwVersion',
  'issue',
  'repro',
  'expectedAt',
  'contact',
  'priority',
  'tier',
  'status',
  'submitterId',
  'confirmedAt',
  'createdAt',
  'updatedAt',
] as const;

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

function shanghaiDate(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '');
}

@Injectable()
export class SupportService {
  constructor(
    private readonly db: DbService,
    private readonly repository: SupportRepository,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async createTicket(
    actor: Actor,
    dto: CreateSupportTicketDto,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();
    const dbStatus = 'PENDING_EVAL';
    const tier = dto.tier === 'project' ? 'PROJECT' : dto.tier;
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    const isSales = roles.includes('sales_ops');

    return this.db.tx(async (q) => {
      let ticket: SupportTicketRow | null = null;
      for (let attempt = 0; attempt < 5 && !ticket; attempt += 1) {
        const ticketNo = `ST-${shanghaiDate(now)}-${randomBytes(2)
          .toString('hex')
          .toUpperCase()}`;
        ticket = await this.repository.createTicket(q, {
          ticketNo,
          customer: dto.customer,
          model: dto.model,
          fwVersion: dto.fw_version,
          issue: dto.issue,
          repro: dto.repro,
          expectedAt: dto.expected_at.slice(0, 10),
          contact: dto.contact,
          submitterId: actor.id,
          priority: dto.priority,
          tier,
          now,
        });
      }
      if (!ticket) {
        throw new AppError('CONFLICT_DUPLICATE', '支持单号生成冲突，请重试');
      }

      await this.repository.insertEvent(q, {
        ticketId: ticket.id,
        fromStatus: null,
        toStatus: dbStatus,
        actorId: actor.id,
        comment: '创建支持单',
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.create',
          targetType: 'support_ticket',
          targetId: String(ticket.id),
          after: { ticketNo: ticket.ticket_no, status: dbStatus },
        },
        q,
      );
      return this.viewFor(actor, ticket, isSales);
    });
  }

  async getTicket(
    actor: Actor,
    id: number,
  ): Promise<Record<string, unknown>> {
    const ticket = await this.repository.findById(this.db, id);
    if (!ticket) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    const isSales = roles.includes('sales_ops');
    if (isSales && ticket.submitter_id !== actor.id) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }
    if (!isSales) {
      const ctx = await this.resolveScope(actor.id);
      const canSeePool = await this.canViewPool(actor.id);
      this.assertVisible(ticket, ctx, canSeePool);
    }
    return this.viewFor(actor, ticket, isSales);
  }

  async listTickets(
    actor: Actor,
    filter: {
      page: number;
      pageSize: number;
      status?: string;
      keyword?: string;
      priority?: string;
      tier?: string;
      scope?: 'mine' | 'all';
    },
  ): Promise<{
    items: Array<Record<string, unknown>>;
    page: number;
    pageSize: number;
    total: number;
  }> {
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    const isSales = roles.includes('sales_ops');
    const ctx: ScopeContext = isSales
      ? { userId: actor.id, scope: 'self' }
      : await this.resolveScope(actor.id);

    let includeAssigneeAndPool = false;
    if (!isSales) {
      includeAssigneeAndPool = await this.canViewPool(actor.id);
    }

    const status = filter.status ? API_TO_DB[filter.status] : undefined;
    const result = await this.repository.list(this.db, ctx, {
      page: filter.page,
      pageSize: filter.pageSize,
      ...(status ? { status } : {}),
      ...(isSales || filter.scope === 'mine'
        ? { submitterId: actor.id }
        : {}),
      ...(filter.keyword ? { keyword: filter.keyword } : {}),
      ...(filter.priority ? { priority: filter.priority } : {}),
      ...(filter.tier ? { tier: filter.tier } : {}),
      includeAssigneeAndPool,
    });
    return {
      items: result.items.map((ticket) => this.viewFor(actor, ticket, isSales)),
      page: filter.page,
      pageSize: filter.pageSize,
      total: result.total,
    };
  }

  async transition(
    actor: Actor,
    id: number,
    dto: SupportTransitionDto,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const ticket = await this.repository.findById(q, id);
      if (!ticket) {
        throw new AppError('NOT_FOUND', '支持单不存在');
      }
      const fromApi = DB_TO_API[ticket.status] ?? ticket.status;
      const toDb = API_TO_DB[dto.to];
      if (!toDb) {
        throw new AppError('RULE_TASK_STATE_INVALID', '目标状态不合法');
      }
      this.assertTransitionAllowed(fromApi, dto.to);

      const roles = await this.repository.findRoleCodes(q, actor.id);
      const perms = await this.permissionService.getEffectivePermissions(actor.id);
      const isSubmitter = ticket.submitter_id === actor.id;
      this.assertPermission(
        fromApi,
        dto.to,
        perms.permissions,
        isSubmitter,
        roles,
      );

      if (
        (fromApi === 'claimed' && dto.to === 'processing') ||
        (fromApi === 'processing' && dto.to === 'pending_rd_acceptance')
      ) {
        if (ticket.assignee_id !== actor.id) {
          throw new AppError('PERM_FORBIDDEN', '仅当前处理人可操作');
        }
      }

      if (fromApi === 'closed' && dto.to === 'processing') {
        const closedAt =
          (await this.repository.findLastEventTo(q, id, 'CLOSED')) ??
          ticket.updated_at;
        if (now.getTime() - closedAt.getTime() > 7 * 24 * 60 * 60 * 1000) {
          throw new AppError('RULE_TASK_STATE_INVALID', '关闭超过 7 天，不能重开');
        }
      }

      const nextAssignee =
        dto.to === 'claimed'
          ? actor.id
          : fromApi === 'claimed' && dto.to === 'processing'
            ? ticket.assignee_id ?? actor.id
            : null;
      const updated = await this.repository.updateStatus(
        q,
        id,
        toDb,
        nextAssignee,
        now,
      );
      if (!updated) {
        throw new AppError('NOT_FOUND', '支持单不存在');
      }
      await this.repository.insertEvent(q, {
        ticketId: id,
        fromStatus: ticket.status,
        toStatus: toDb,
        actorId: actor.id,
        comment: dto.note ?? null,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'support.status_change',
          targetType: 'support_ticket',
          targetId: String(id),
          before: { status: ticket.status },
          after: { status: toDb },
          reason: dto.note ?? null,
        },
        q,
      );
      return this.viewFor(actor, updated);
    });
  }

  async listEvents(
    actor: Actor,
    id: number,
  ): Promise<Array<Record<string, unknown>>> {
    const ticket = await this.repository.findById(this.db, id);
    if (!ticket) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }
    const roles = await this.repository.findRoleCodes(this.db, actor.id);
    const isSales = roles.includes('sales_ops');
    if (isSales && ticket.submitter_id !== actor.id) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }
    const events = await this.repository.listEvents(this.db, id);
    return events.map((event: SupportEventRow) => ({
      id: event.id,
      ticketId: event.ticket_id,
      eventType: event.from_status === null ? 'created' : 'status_changed',
      fromStatus: event.from_status
        ? (DB_TO_API[event.from_status] ?? event.from_status)
        : null,
      toStatus: DB_TO_API[event.to_status] ?? event.to_status,
      operatorId: event.actor_id,
      note: event.comment,
      createdAt: event.created_at,
    }));
  }

  private assertTransitionAllowed(from: string, to: string): void {
    const allowed: Record<string, string[]> = {
      pending_evaluation: ['claimed', 'cancelled'],
      claimed: ['processing'],
      processing: ['pending_rd_acceptance'],
      pending_rd_acceptance: ['pending_review', 'processing'],
      pending_review: ['closed', 'processing'],
      closed: ['processing'],
    };
    if (!(allowed[from] ?? []).includes(to)) {
      throw new AppError('RULE_TASK_STATE_INVALID', '不支持的状态流转');
    }
  }

  private assertPermission(
    from: string,
    to: string,
    permissions: string[],
    isSubmitter: boolean,
    roles: string[],
  ): void {
    const has = (code: string): boolean => permissions.includes(code);
    const required = (codes: string[]): boolean => codes.some(has);
    if (to === 'cancelled') {
      if (has('support.delete') || isSubmitter) return;
      throw new AppError('PERM_FORBIDDEN');
    }
    if (from === 'closed' && to === 'processing') {
      if (has('support.delete') || isSubmitter) return;
      throw new AppError('PERM_FORBIDDEN');
    }
    if (from === 'claimed' && to === 'processing') {
      if (has('support.claim') || has('support.assign')) return;
      throw new AppError('PERM_FORBIDDEN');
    }
    const mapping: Record<string, string[]> = {
      'pending_evaluation:claimed': ['support.claim'],
      'processing:pending_rd_acceptance': ['support.claim'],
      'pending_rd_acceptance:pending_review': ['support.review'],
      'pending_rd_acceptance:processing': ['support.review'],
      'pending_review:closed': ['support.review'],
      'pending_review:processing': ['support.review'],
    };
    const codes = mapping[`${from}:${to}`];
    if (!codes || required(codes)) {
      if (!codes) {
        throw new AppError('RULE_TASK_STATE_INVALID', '不支持的状态流转');
      }
      return;
    }
    if (roles.includes('boss')) {
      return;
    }
    throw new AppError('PERM_FORBIDDEN');
  }

  private viewFor(
    actor: Actor,
    ticket: SupportTicketRow,
    salesOnly = false,
  ): Record<string, unknown> {
    const full = {
      id: ticket.id,
      ticketNo: ticket.ticket_no,
      customer: ticket.customer,
      model: ticket.model,
      fwVersion: ticket.fw_version,
      issue: ticket.issue,
      repro: ticket.repro,
      expectedAt: ticket.expected_at,
      contact: ticket.contact,
      priority: ticket.priority,
      tier: ticket.tier,
      status: DB_TO_API[ticket.status] ?? ticket.status,
      submitterId: ticket.submitter_id,
      ...('submitter_name' in ticket
        ? { submitterName: (ticket as { submitter_name: string | null }).submitter_name ?? '' }
        : {}),
      tierStatus: ticket.tier_status,
      confirmedAt: ticket.confirmed_at,
      assigneeId: ticket.assignee_id,
      rootCause: ticket.root_cause,
      action: ticket.action,
      verification: ticket.verification,
      isInternal: ticket.is_internal,
      isDuplicate: ticket.is_duplicate,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
    };
    if (!salesOnly) {
      return full;
    }
    const limited: Record<string, unknown> = {};
    for (const key of SALES_FIELDS) {
      limited[key] = full[key];
    }
    void actor;
    return limited;
  }

  private async canViewPool(userId: number): Promise<boolean> {
    const perms = await this.permissionService.getEffectivePermissions(userId);
    return perms.permissions.some((code) =>
      ['support.claim', 'support.evaluate', 'support.review'].includes(code),
    );
  }

  private assertVisible(
    ticket: SupportTicketRow,
    ctx: ScopeContext,
    canSeePool: boolean,
  ): void {
    if (ctx.scope === 'all') {
      return;
    }

    const groupIds = ctx.groupIds ?? [];
    const teamIds = ctx.teamIds ?? [];

    if (ctx.scope === 'self' && ticket.submitter_id === ctx.userId) {
      return;
    }
    if (ctx.scope === 'group' && groupIds.includes(ticket.submitter_id)) {
      return;
    }
    if (ctx.scope === 'team' && teamIds.includes(ticket.submitter_id)) {
      return;
    }

    if (!canSeePool) {
      throw new AppError('NOT_FOUND', '支持单不存在');
    }

    if (ticket.assignee_id !== null) {
      if (ctx.scope === 'self' && ticket.assignee_id === ctx.userId) {
        return;
      }
      if (ctx.scope === 'group' && groupIds.includes(ticket.assignee_id)) {
        return;
      }
      if (ctx.scope === 'team' && teamIds.includes(ticket.assignee_id)) {
        return;
      }
    }

    if (
      ticket.assignee_id === null &&
      ticket.status !== 'CLOSED' &&
      ticket.status !== 'VOID'
    ) {
      return;
    }

    throw new AppError('NOT_FOUND', '支持单不存在');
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
      return {
        userId,
        scope: best,
        groupIds: await this.crudRepository.listDirectGroupUserIds(q, userId),
      };
    }
    if (best === 'team') {
      return {
        userId,
        scope: best,
        teamIds: await this.crudRepository.listTeamUserIds(q, userId),
      };
    }
    return { userId, scope: best };
  }
}
