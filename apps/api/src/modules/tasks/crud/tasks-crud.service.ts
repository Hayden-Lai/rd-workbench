import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';

export interface Actor {
  id: number;
}

export interface TaskDetail extends TaskRecord {
  month_allocs: TaskMonthAllocRecord[];
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

const EPSILON = 1e-9;

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === '23505';
}

type DodItem = {
  name: string;
  criteria: string;
  evidence: string;
};

type ProjectLinkCheckMode = 'full' | 'status-only';

interface ProjectLinkCheckInput {
  projectId: number;
  ownerId: number;
  category: string;
  mode: ProjectLinkCheckMode;
}

@Injectable()
export class TasksCrudService {
  constructor(
    private readonly repository: TasksCrudRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    this.assertCanSetOwner(scopeCtx, dto.owner_id);

    await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

    const workType = await this.repository.findWorkType(
      this.db,
      dto.work_type_code,
    );
    if (!workType) {
      throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
    }

    const periodId = await this.repository.findPeriodIdByMonth(
      this.db,
      dto.start_date.slice(0, 7),
    );
    if (!periodId) {
      throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
    }

    const dodSnapshot = await this.resolveDodSnapshot(
      this.db,
      dto.category,
      dto.work_type_code,
      dto.dod,
    );

    const workTypeSnapshot: WorkTypeTaskRecord = {
      code: workType.code,
      category: workType.category,
      name: workType.name,
      fixed_points: workType.fixed_points,
      default_days: workType.default_days,
      accept_mode: workType.accept_mode,
    };

    let monthAllocs: TaskMonthAllocInput[] = [];
    if (dto.is_cross_month) {
      if (!dto.month_allocs || dto.month_allocs.length === 0) {
        throw new AppError(
          'VALIDATION_FAILED',
          '跨月任务必须提供 month_allocs',
        );
      }

      const prepay = prepayPlan(
        workType.fixed_points,
        dto.plan_days,
        dto.month_allocs.map((item) => item.plan_days),
      );
      if (prepay.totalPrepaid > round1(workType.fixed_points * 0.8) + EPSILON) {
        throw new AppError('VALIDATION_FAILED', '跨月预分超过任务总分 80% 上限');
      }

      monthAllocs = dto.month_allocs.map((item, index) => ({
        month: item.month,
        plan_days: item.plan_days,
        prepaid_points: prepay.months[index] ?? 0,
      }));
    }

    if (dto.project_id !== undefined && dto.project_id !== null) {
      await this.assertProjectLinkValid(this.db, actor, {
        projectId: dto.project_id,
        ownerId: dto.owner_id,
        category: dto.category,
        mode: 'full',
      });
    }

    const input: TaskCreateInput = {
      task_no: '',
      title: dto.title,
      owner_id: dto.owner_id,
      project_id: dto.project_id ?? null,
      category: dto.category,
      work_type_code: dto.work_type_code,
      work_type_snapshot: workTypeSnapshot,
      fixed_points: workType.fixed_points,
      priority: dto.priority,
      status: 'draft',
      start_date: dto.start_date,
      due_date: dto.due_date,
      plan_days: dto.plan_days,
      progress: 0,
      dod_snapshot: dodSnapshot,
      is_cross_month: dto.is_cross_month,
      is_sampled: false,
      source_type: null,
      source_id: null,
      created_by: actor.id,
      period_id: periodId,
    };

    return this.insertWithRetry(input, monthAllocs, actor);
  }

  async update(
    id: number,
    dto: UpdateTaskDto,
    actor: Actor,
  ): Promise<TaskDetail> {
    return this.db.tx(async (q) => {
      const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
      const existing = await this.repository.findTaskByIdVisibleForUpdate(
        q,
        id,
        scopeCtx,
      );
      if (!existing) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      if (dto.owner_id !== undefined) {
        throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
      }

      this.assertLockedFields(existing, dto);

      const newStartDate = dto.start_date ?? existing.start_date;
      const newDueDate = dto.due_date ?? existing.due_date;
      if (newStartDate > newDueDate) {
        throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
      }

      let periodId = existing.period_id;
      if (dto.start_date !== undefined) {
        const found = await this.repository.findPeriodIdByMonth(
          q,
          dto.start_date.slice(0, 7),
        );
        if (!found) {
          throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
        }
        periodId = found;
      }

      const newIsCrossMonth = dto.is_cross_month ?? existing.is_cross_month;
      const newPlanDays = dto.plan_days ?? existing.plan_days;

      if (
        !newIsCrossMonth &&
        dto.month_allocs !== undefined &&
        dto.month_allocs.length > 0
      ) {
        throw new AppError(
          'VALIDATION_FAILED',
          '非跨月任务不能提供 month_allocs',
        );
      }

      let nextDod = existing.dod_snapshot;
      if (dto.dod !== undefined) {
        nextDod = await this.resolveDodSnapshot(
          q,
          existing.category,
          existing.work_type_code,
          dto.dod,
        );
      }

      const updates: TaskUpdateInput = {};
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.priority !== undefined) updates.priority = dto.priority;
      if (dto.progress !== undefined) updates.progress = dto.progress;
      if (dto.project_id !== undefined) updates.project_id = dto.project_id;
      if (dto.start_date !== undefined) updates.start_date = dto.start_date;
      if (dto.due_date !== undefined) updates.due_date = dto.due_date;
      if (dto.plan_days !== undefined) updates.plan_days = dto.plan_days;
      if (dto.is_cross_month !== undefined) {
        updates.is_cross_month = dto.is_cross_month;
      }
      updates.period_id = periodId;
      updates.dod_snapshot = nextDod;

      const existingAllocs = await this.repository.listMonthAllocs(q, id);
      let monthAllocs: TaskMonthAllocInput[] = [];
      if (newIsCrossMonth) {
        const allocInput =
          dto.month_allocs ??
          existingAllocs.map((item) => ({
            month: item.month,
            plan_days: item.plan_days,
            prepaid_points: 0,
          }));

        if (allocInput.length === 0) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务必须提供 month_allocs',
          );
        }

        const allocSum = allocInput.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        if (Math.abs(allocSum - newPlanDays) > EPSILON) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务各月人天之和必须等于 plan_days',
          );
        }

        const prepay = prepayPlan(
          existing.fixed_points,
          newPlanDays,
          allocInput.map((item) => item.plan_days),
        );
        if (
          prepay.totalPrepaid >
          round1(existing.fixed_points * 0.8) + EPSILON
        ) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月预分超过任务总分 80% 上限',
          );
        }

        monthAllocs = allocInput.map((item, index) => ({
          month: item.month,
          plan_days: item.plan_days,
          prepaid_points: prepay.months[index] ?? 0,
        }));
      }

      if (dto.project_id !== undefined && dto.project_id !== null) {
        const mode: ProjectLinkCheckMode =
          existing.project_id !== null && dto.project_id === existing.project_id
            ? 'status-only'
            : 'full';
        await this.assertProjectLinkValid(q, actor, {
          projectId: dto.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode,
        });
      } else if (existing.project_id !== null && dto.project_id === undefined) {
        await this.assertProjectLinkValid(q, actor, {
          projectId: existing.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode: 'status-only',
        });
      }

      const updated = await this.repository.updateTask(
        q,
        id,
        updates,
        this.clock.now(),
      );

      await this.repository.deleteMonthAllocs(q, id);
      if (monthAllocs.length > 0) {
        await this.repository.insertMonthAllocs(q, id, monthAllocs);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.update',
          targetType: 'task',
          targetId: String(id),
          before: existing,
          after: updated,
          reason: null,
        },
        q,
      );

      const monthRows = await this.repository.listMonthAllocs(q, id);
      return { ...updated, month_allocs: monthRows };
    });
  }

  async getById(id: number, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    const task = await this.repository.findTaskByIdVisible(
      this.db,
      id,
      scopeCtx,
    );
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const monthAllocs = await this.repository.listMonthAllocs(this.db, id);
    return { ...task, month_allocs: monthAllocs };
  }

  async listOwnerOptions(actor: Actor): Promise<{ items: OwnerOptionRow[] }> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);

    if (scopeCtx.scope === 'all') {
      return { items: await this.repository.findActiveOwnerOptions(this.db) };
    }

    if (scopeCtx.scope === 'group' || scopeCtx.scope === 'team') {
      const userIds = scopeCtx.groupIds ?? scopeCtx.teamIds ?? [];
      return {
        items: await this.repository.findOwnerOptionsByIds(
          this.db,
          userIds.length > 0 ? userIds : [actor.id],
        ),
      };
    }

    return {
      items: await this.repository.findOwnerOptionsSelf(this.db, actor.id),
    };
  }

  private async insertWithRetry(
    input: TaskCreateInput,
    monthAllocs: TaskMonthAllocInput[],
    actor: Actor,
  ): Promise<TaskDetail> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.db.tx(async (q) => {
          const sequence = await this.repository.nextTaskNo(q, input.category);
          const taskNo = `${input.category}-${sequence}`;
          const created = await this.repository.createTask(q, {
            ...input,
            task_no: taskNo,
          });

          if (monthAllocs.length > 0) {
            await this.repository.insertMonthAllocs(q, created.id, monthAllocs);
          }

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'task.create',
              targetType: 'task',
              targetId: String(created.id),
              before: null,
              after: created,
              reason: null,
            },
            q,
          );

          const monthRows = await this.repository.listMonthAllocs(q, created.id);
          return { ...created, month_allocs: monthRows };
        });
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 2) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('任务编号生成失败，请重试');
  }

  private async resolveScopeFromContext(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const scope = this.pickScope(context.scopes);
    const base: ScopeContext = { userId, scope };

    if (scope === 'group') {
      const groupIds = await this.repository.listDirectGroupUserIds(q, userId);
      return { ...base, groupIds };
    }

    if (scope === 'team') {
      const teamIds = await this.repository.listTeamUserIds(q, userId);
      return { ...base, teamIds };
    }

    return base;
  }

  private pickScope(scopes: string[]): Scope {
    let best: Scope = 'self';
    for (const value of scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    return best;
  }

  private assertCanSetOwner(ctx: ScopeContext, ownerId: number): void {
    if (ctx.scope === 'self' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (ctx.scope === 'related' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'group' &&
      (!ctx.groupIds ||
        ctx.groupIds.length === 0 ||
        !ctx.groupIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'team' &&
      (!ctx.teamIds || ctx.teamIds.length === 0 || !ctx.teamIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }
  }

  private async assertRoleCanCreateCategory(
    actorId: number,
    category: string,
    q: Queryable,
  ): Promise<void> {
    if (category === 'C' || category === 'D' || category === 'W4') {
      return;
    }

    const roleCodes = await this.repository.findRoleCodesByUser(q, actorId);
    const canCreateScored = roleCodes.some(
      (roleCode) =>
        roleCode === 'boss' ||
        roleCode === 'manager' ||
        roleCode === 'group_leader',
    );
    if (!canCreateScored) {
      throw new AppError('PERM_FORBIDDEN', '没有权限创建该类别任务');
    }
  }

  private async resolveDodSnapshot(
    q: Queryable,
    category: string,
    workTypeCode: string,
    dod: DodItem[],
  ): Promise<unknown> {
    if (dod.length > 0) {
      return dod;
    }

    if (category !== 'A') {
      return [];
    }

    const template = await this.repository.findDefaultDodTemplate(
      q,
      workTypeCode,
    );
    if (!template) {
      throw new AppError('RULE_DOD_REQUIRED', '缺少完成定义（DoD）');
    }
    return template;
  }

  private async actorPermissions(actorId: number): Promise<string[]> {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    return context.permissions;
  }

  private async assertProjectLinkValid(
    q: Queryable,
    actor: Actor,
    input: ProjectLinkCheckInput,
  ): Promise<void> {
    const project = await this.repository.findProjectLinkRow(
      q,
      input.projectId,
      input.ownerId,
    );

    if (!project || project.deleted_at !== null) {
      throw new AppError('VALIDATION_FAILED', '所属项目不存在');
    }

    if (input.mode === 'status-only') {
      if (project.status === 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已暂停，项目任务只读');
      }

      if (project.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目不是进行中，不能新增或修改项目任务',
        );
      }

      return;
    }

    if (project.status !== 'active') {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '项目不是进行中，不能新增或修改项目任务',
      );
    }

    if (input.category !== 'A') {
      throw new AppError('VALIDATION_FAILED', '只有 A 类任务可以归属项目');
    }

    const ownerIsMember =
      project.pm_id === input.ownerId || project.member_role === 'member';
    if (!ownerIsMember) {
      throw new AppError('VALIDATION_FAILED', '负责人必须是项目成员');
    }

    if (actor.id !== input.ownerId) {
      const permissions = await this.actorPermissions(actor.id);
      const canManage =
        project.pm_id === actor.id ||
        permissions.includes('*') ||
        permissions.includes('project.edit');
      if (!canManage) {
        throw new AppError('PERM_FORBIDDEN', '没有权限给这个项目建任务');
      }
    }

    const count = await this.repository.countProjectNonCancelledTasks(
      q,
      input.projectId,
    );
    if (count >= 50) {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目任务已达 50 个上限');
    }
  }

  private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
    if (existing.status === 'draft') {
      return;
    }

    const lockedFields = [
      'start_date',
      'due_date',
      'plan_days',
      'is_cross_month',
      'month_allocs',
    ] as const;

    const hasLockedField = lockedFields.some(
      (field) => dto[field] !== undefined,
    );
    if (hasLockedField) {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '任务生效后开发周期字段已锁定，请通过周期变更调整',
      );
    }
  }
}
