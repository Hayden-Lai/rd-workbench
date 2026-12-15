import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import type { UploadedFileInput } from '../files/files.dto';
import { FilesService } from '../files/files.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import { addWorkdays, countWorkdays, isWorkday } from './project-workdays';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
  SetPredecessorBody,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectAttachmentRow,
} from './projects.repository';

export interface Actor {
  id: number;
}

export interface ProjectAttachmentView {
  id: number;
  original_name: string;
  mime: string;
  size: number;
  uploaded_by: number;
  uploaded_by_name: string;
  created_at: Date;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
    private readonly filesService: FilesService,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async listProjectAttachments(
    actor: Actor,
    projectId: number,
  ): Promise<{ items: ProjectAttachmentView[]; can_upload: boolean }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const project = await this.repository.findProjectForWrite(
      this.db,
      projectId,
    );
    const canUpload =
      access.can_manage &&
      project !== null &&
      project.status !== 'completed' &&
      project.status !== 'cancelled';

    const rows = await this.repository.listProjectAttachments(
      this.db,
      projectId,
    );

    return {
      items: rows.map((row) => this.toAttachmentView(row)),
      can_upload: canUpload,
    };
  }

  async uploadAttachment(
    actor: Actor,
    projectId: number,
    file: UploadedFileInput,
    requestId?: string,
  ): Promise<ProjectAttachmentView> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    let storedName: string | null = null;

    try {
      return await this.db.tx(async (q) => {
        const current = await this.repository.findProjectForWrite(q, projectId);
        if (!current) {
          throw new AppError('NOT_FOUND', '项目不存在');
        }

        if (current.status === 'completed' || current.status === 'cancelled') {
          throw new AppError(
            'RULE_TASK_STATE_INVALID',
            '项目已结束，不能修改',
          );
        }

        const attachment = await this.filesService.storeProjectAttachment(
          file,
          projectId,
          actor,
          requestId,
          q,
        );
        storedName = attachment.stored_name;

        const row = await this.repository.findProjectAttachmentById(
          q,
          projectId,
          attachment.id,
        );
        if (!row) {
          throw new AppError('INTERNAL_ERROR', '附件上传失败');
        }

        return this.toAttachmentView(row);
      });
    } catch (error) {
      if (storedName) {
        await this.filesService.removeStoredFile(storedName);
      }
      throw error;
    }
  }

  async downloadAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<{ record: ProjectAttachmentRow; absolutePath: string }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const record = await this.repository.findProjectAttachmentById(
      this.db,
      projectId,
      attachmentId,
    );
    if (!record) {
      throw new AppError('NOT_FOUND', '附件不存在');
    }

    const absolutePath = await this.filesService.ensureStoredFileReadable(
      record.stored_name,
    );

    return { record, absolutePath };
  }

  async removeAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<{ id: number; deleted: true }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    let storedName: string | null = null;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目已结束，不能修改',
        );
      }

      const record = await this.repository.findProjectAttachmentForUpdate(
        q,
        projectId,
        attachmentId,
      );
      if (!record) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      const deleted = await this.repository.deleteProjectAttachment(
        q,
        projectId,
        attachmentId,
      );
      if (!deleted) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      storedName = record.stored_name;

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.attachment.delete',
          targetType: 'attachment',
          targetId: String(attachmentId),
          before: {
            owner_type: 'project',
            owner_id: projectId,
            original_name: record.original_name,
            size: record.size,
            mime: record.mime,
          },
          reason: '删除项目附件',
          result: 'success',
        },
        q,
      );
    });

    if (storedName) {
      await this.filesService.removeStoredFile(storedName);
    }

    return { id: attachmentId, deleted: true };
  }

  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
    );
    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const tasks = await this.repository.listGanttTasks(this.db, projectId);

    return {
      project: {
        id: base.id,
        code: base.code,
        name: base.name,
        status: base.status,
      },
      can_manage: access.can_manage,
      tasks,
    };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async pause(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中的项目可以暂停',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'paused',
        now,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'paused',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.pause',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'paused' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async resume(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const shiftedTaskIds: number[] = [];
    const needsManualAdjust: number[] = [];
    let shiftWorkdays = 0;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'paused') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已暂停的项目可以恢复',
        );
      }

      if (current.paused_at === null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '暂停项目缺少暂停时间',
        );
      }

      const now = this.clock.now();
      const pausedDate = this.beijingDate(current.paused_at);
      const nowDate = this.beijingDate(now);
      const calendarMap = await this.loadCalendarMap(q);
      const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);

      shiftWorkdays = countWorkdays(
        pausedDate,
        nowDate,
        isWorkdayWithCalendar,
      );

      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'active',
        null,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'paused',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      if (shiftWorkdays > 0) {
        const candidates = await this.repository.listResumeCandidateTasks(
          q,
          projectId,
        );

        for (const task of candidates) {
          if (task.is_cross_month) {
            needsManualAdjust.push(task.id);
            continue;
          }

          const newStart = addWorkdays(
            task.start_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const newDue = addWorkdays(
            task.due_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const originalMonth = task.due_date.slice(0, 7);

          if (
            newStart.slice(0, 7) === originalMonth &&
            newDue.slice(0, 7) === originalMonth
          ) {
            await this.repository.updateTaskDates(
              q,
              task.id,
              newStart,
              newDue,
              now,
            );
            await this.repository.insertTaskChangeLog(q, {
              taskId: task.id,
              actorId: actor.id,
              before: { startDate: task.start_date, dueDate: task.due_date },
              after: { startDate: newStart, dueDate: newDue },
              reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
              now,
            });
            shiftedTaskIds.push(task.id);
          } else {
            needsManualAdjust.push(task.id);
          }
        }
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.resume',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'paused' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      shifted_task_ids: shiftedTaskIds,
      needs_manual_adjust: needsManualAdjust,
      shift_workdays: shiftWorkdays,
    };
  }

  async cancel(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const cancelledTaskIds: number[] = [];

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active' && current.status !== 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束');
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(
        q,
        projectId,
        'cancelled',
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: current.status,
        toStatus: 'cancelled',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      const cancellableTasks = await this.repository.listCancellableTasks(
        q,
        projectId,
      );
      for (const task of cancellableTasks) {
        await this.repository.updateTaskStatusCancelled(q, task.id, now);
        await this.repository.insertTaskChangeLog(q, {
          taskId: task.id,
          actorId: actor.id,
          before: { status: task.status },
          after: { status: 'cancelled' },
          reason: `项目取消：${normalizedReason}`,
          now,
        });
        cancelledTaskIds.push(task.id);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.cancel',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: current.status },
          after: { status: 'cancelled' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      cancelled_task_ids: cancelledTaskIds,
    };
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private toAttachmentView(row: ProjectAttachmentRow): ProjectAttachmentView {
    return {
      id: Number(row.id),
      original_name: row.original_name,
      mime: row.mime,
      size: Number(row.size),
      uploaded_by: Number(row.uploaded_by),
      uploaded_by_name: row.uploader_name,
      created_at: row.created_at,
    };
  }

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeStatusReason(reason: string): string {
    return reason.trim();
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private beijingDate(value: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value);
  }

  private async loadCalendarMap(
    q: Queryable,
  ): Promise<Map<string, string>> {
    const rows = await this.repository.listCalendarDays(q);
    return new Map(rows.map((row) => [row.day, row.kind]));
  }

  private buildIsWorkday(calendarMap: Map<string, string>) {
    return (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind !== undefined) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}
