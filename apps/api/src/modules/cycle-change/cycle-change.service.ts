import { Inject, Injectable } from '@nestjs/common';
import {
  prepayPlan,
  validateCycleChangeRequest,
  validateDirectAdjust,
} from '@rdw/shared';
import type { ErrorCode } from '@rdw/shared';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import {
  CycleChangeRepository,
  type CycleRequestRow,
  type CycleTaskRow,
} from './cycle-change.repository';

export interface Actor {
  id: number;
}

type EngineRole = 'engineer' | 'lead' | 'manager' | 'boss';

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

function rolePriority(codes: string[]): EngineRole {
  if (codes.includes('boss')) return 'boss';
  if (codes.includes('manager')) return 'manager';
  if (codes.includes('group_leader')) return 'lead';
  return 'engineer';
}

function approverRoleCode(role: EngineRole): string {
  if (role === 'lead') return 'group_leader';
  return role;
}

@Injectable()
export class CycleChangeService {
  constructor(
    private readonly db: DbService,
    private readonly repository: CycleChangeRepository,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async createRequest(
    actor: Actor,
    dto: {
      taskId: number;
      reason: string;
      newStartDate: string;
      newDueDate: string;
      newPlanDays: number;
      newMonthAlloc?: Array<{ month: string; planDays: number }>;
    },
  ): Promise<CycleRequestRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const task = await this.requireTaskForUpdate(q, dto.taskId);
      if (task.owner_id !== actor.id) {
        throw new AppError('PERM_FORBIDDEN', '只能为自己的任务申请周期变更');
      }
      if (task.status === 'accepted' || task.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '任务已验收或取消，不能申请');
      }

      const previousRequestCount = await this.repository.countRequests(q, dto.taskId);
      if (previousRequestCount >= 3) {
        throw new AppError('RULE_CYCLE_LIMIT_REACHED');
      }
      if ((await this.repository.countPending(q, dto.taskId)) > 0) {
        throw new AppError('RULE_CYCLE_LOCKED', '同一任务已有一条待审批申请');
      }

      const roleCodes = await this.repository.findRoleCodes(q, actor.id);
      const applicantRole = rolePriority(roleCodes);
      const leadApprover = await this.repository.findApprover(
        q,
        'group_leader',
        actor.id,
      );

      const decision = validateCycleChangeRequest({
        taskId: String(dto.taskId),
        applicantRole,
        applicantUserId: String(actor.id),
        ownerUserId: String(task.owner_id),
        reason: dto.reason,
        newDueDate: dto.newDueDate,
        currentDueDate: task.due_date,
        previousRequestCount,
        taskStatus: task.status as never,
        isEffective: false,
        hasLead: leadApprover !== null,
      });
      if (!decision.allowed) {
        throw new AppError(decision.errorCode as ErrorCode);
      }

      const neededRole = approverRoleCode(decision.approverRole ?? 'manager');
      const approverId = neededRole === 'group_leader'
        ? leadApprover
        : await this.repository.findApprover(q, neededRole, actor.id);
      if (!approverId || approverId === actor.id) {
        throw new AppError('RULE_CYCLE_APPROVER_INVALID');
      }

      const before = {
        startDate: task.start_date,
        dueDate: task.due_date,
        planDays: Number(task.plan_days),
      };
      const after = {
        startDate: dto.newStartDate,
        dueDate: dto.newDueDate,
        planDays: dto.newPlanDays,
        ...(dto.newMonthAlloc ? { monthAlloc: dto.newMonthAlloc } : {}),
      };

      const request = await this.repository.insertRequest(q, {
        taskId: dto.taskId,
        applicantId: actor.id,
        approverId,
        before,
        after,
        reason: dto.reason,
        countNo: previousRequestCount + 1,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'cycle.request.create',
          targetType: 'cycle_change_request',
          targetId: String(request.id),
          after: { taskId: dto.taskId, before, after, reason: dto.reason },
        },
        q,
      );

      return request;
    });
  }

  async approve(
    actor: Actor,
    requestId: number,
    comment?: string,
  ): Promise<CycleRequestRow> {
    return this.decide(actor, requestId, 'approved', comment);
  }

  async reject(
    actor: Actor,
    requestId: number,
    comment: string,
  ): Promise<CycleRequestRow> {
    if (comment.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', '驳回必须填写原因');
    }
    return this.decide(actor, requestId, 'rejected', comment);
  }

  private async decide(
    actor: Actor,
    requestId: number,
    status: 'approved' | 'rejected',
    comment?: string,
  ): Promise<CycleRequestRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const request = await this.repository.lockRequest(q, requestId);
      if (!request) {
        throw new AppError('NOT_FOUND', '申请不存在');
      }
      if (request.status !== 'pending') {
        throw new AppError('RULE_TASK_STATE_INVALID', '申请已处理');
      }

      const roleCodes = await this.repository.findRoleCodes(q, actor.id);
      const isBoss = roleCodes.includes('boss');
      if (request.approver_id !== actor.id && !isBoss) {
        throw new AppError('PERM_FORBIDDEN', '只有指定审批人可以处理');
      }
      if (request.applicant_id === actor.id) {
        throw new AppError('PERM_SELF_REVIEW');
      }

      if (status === 'rejected') {
        await this.repository.updateRequestStatus(
          q,
          requestId,
          'rejected',
          actor.id,
          now,
        );
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'cycle.request.reject',
            targetType: 'cycle_change_request',
            targetId: String(requestId),
            after: { decision: 'reject', comment: comment ?? '' },
          },
          q,
        );
        return { ...request, status: 'rejected' };
      }

      const task = await this.requireTaskForUpdate(q, request.task_id);
      const after = request.after;
      let allocs:
        | Array<{ month: string; planDays: number; prepaidPoints: number }>
        | null = null;

      if (after.monthAlloc && after.monthAlloc.length > 0) {
        const dm = after.monthAlloc.map((item) => item.planDays);
        const sum = dm.reduce((total, value) => total + value, 0);
        if (Math.abs(sum - after.planDays) > 1e-9) {
          throw new AppError('VALIDATION_FAILED', '各月人天之和必须等于新计划人天');
        }
        const prepay = prepayPlan(Number(task.fixed_points), after.planDays, dm);
        allocs = after.monthAlloc.map((item, index) => ({
          month: item.month,
          planDays: item.planDays,
          prepaidPoints: prepay.months[index] ?? 0,
        }));
      }

      await this.repository.updateTaskDates(
        q,
        request.task_id,
        after.startDate,
        after.dueDate,
        after.planDays,
        now,
      );
      if (allocs) {
        await this.repository.replaceMonthAlloc(q, request.task_id, allocs);
      }

      await this.repository.updateRequestStatus(
        q,
        requestId,
        'approved',
        actor.id,
        now,
      );
      await this.repository.insertChangeLog(q, {
        taskId: request.task_id,
        actorId: actor.id,
        before: request.before,
        after: { ...after, ...(allocs ? { monthAlloc: allocs } : {}) },
        reason: request.reason,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'cycle.request.approve',
          targetType: 'cycle_change_request',
          targetId: String(requestId),
          before: request.before,
          after: { ...after, comment: comment ?? '' },
        },
        q,
      );

      return { ...request, status: 'approved' };
    });
  }

  async directAdjust(
    actor: Actor,
    dto: {
      taskId: number;
      reason: string;
      newStartDate: string;
      newDueDate: string;
      newPlanDays: number;
      newMonthAlloc?: Array<{ month: string; planDays: number }>;
    },
  ): Promise<CycleTaskRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const roleCodes = await this.repository.findRoleCodes(q, actor.id);
      const role = rolePriority(roleCodes);
      const task = await this.requireTaskForUpdate(q, dto.taskId);

      const decision = validateDirectAdjust({
        taskId: String(dto.taskId),
        actorRole: role,
        actorUserId: String(actor.id),
        ownerUserId: String(task.owner_id),
        reason: dto.reason,
        newDueDate: dto.newDueDate,
        currentDueDate: task.due_date,
      });
      if (!decision.allowed) {
        throw new AppError(decision.errorCode as ErrorCode);
      }

      let allocs:
        | Array<{ month: string; planDays: number; prepaidPoints: number }>
        | null = null;
      if (dto.newMonthAlloc && dto.newMonthAlloc.length > 0) {
        const dm = dto.newMonthAlloc.map((item) => item.planDays);
        const sum = dm.reduce((total, value) => total + value, 0);
        if (Math.abs(sum - dto.newPlanDays) > 1e-9) {
          throw new AppError('VALIDATION_FAILED', '各月人天之和必须等于新计划人天');
        }
        const prepay = prepayPlan(Number(task.fixed_points), dto.newPlanDays, dm);
        allocs = dto.newMonthAlloc.map((item, index) => ({
          month: item.month,
          planDays: item.planDays,
          prepaidPoints: prepay.months[index] ?? 0,
        }));
      }

      const before = {
        startDate: task.start_date,
        dueDate: task.due_date,
        planDays: Number(task.plan_days),
      };
      await this.repository.updateTaskDates(
        q,
        dto.taskId,
        dto.newStartDate,
        dto.newDueDate,
        dto.newPlanDays,
        now,
      );
      if (allocs) {
        await this.repository.replaceMonthAlloc(q, dto.taskId, allocs);
      }
      await this.repository.insertChangeLog(q, {
        taskId: dto.taskId,
        actorId: actor.id,
        before,
        after: {
          startDate: dto.newStartDate,
          dueDate: dto.newDueDate,
          planDays: dto.newPlanDays,
          ...(allocs ? { monthAlloc: allocs } : {}),
        },
        reason: dto.reason,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'cycle.direct.adjust',
          targetType: 'task',
          targetId: String(dto.taskId),
          before,
          after: { startDate: dto.newStartDate, dueDate: dto.newDueDate, planDays: dto.newPlanDays },
          reason: dto.reason,
        },
        q,
      );

      return (await this.repository.findTask(q, dto.taskId)) ?? task;
    });
  }

  async listRequests(
    actor: Actor,
    filter: { page: number; pageSize: number; status?: string; taskId?: number },
  ): Promise<{ items: CycleRequestRow[]; page: number; pageSize: number; total: number }> {
    const ctx = await this.resolveScope(actor.id);
    const result = await this.repository.listRequests(this.db, ctx, filter);
    return { ...result, page: filter.page, pageSize: filter.pageSize };
  }

  async getRequest(actor: Actor, id: number): Promise<CycleRequestRow> {
    const ctx = await this.resolveScope(actor.id);
    const request = await this.repository.findRequestScoped(this.db, id, ctx);
    if (!request) {
      throw new AppError('NOT_FOUND', '申请不存在或无权访问');
    }
    return request;
  }

  async pendingOverdue(now: Date): Promise<CycleRequestRow[]> {
    const today = now.toISOString().slice(0, 10);
    const cutoffDate = this.subtractWorkdays(today, 2);
    const before = new Date(`${cutoffDate}T23:59:59+08:00`);
    return this.repository.pendingOverdue(this.db, before);
  }

  /** 向前推算 N 个工作日（只跳周末；节假日由日历服务在 job 层处理）。 */
  private subtractWorkdays(date: string, days: number): string {
    const cursor = new Date(`${date}T00:00:00Z`);
    let remaining = days;
    while (remaining > 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
      const weekday = cursor.getUTCDay();
      if (weekday !== 0 && weekday !== 6) {
        remaining -= 1;
      }
    }
    return cursor.toISOString().slice(0, 10);
  }

  private async requireTaskForUpdate(
    q: Queryable,
    taskId: number,
  ): Promise<CycleTaskRow> {
    const task = await this.repository.findTaskForUpdate(q, taskId);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在');
    }
    return task;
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
