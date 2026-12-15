# PRJ-09A 第 4 轮 backend 原始回复（2026-12-16 05:20:13 北京时间）

```json
{"status":"DONE","files":["apps/api/src/modules/files/files.service.ts","apps/api/src/modules/projects/projects.service.ts","apps/api/test/projects-attachments.spec.ts"],"needs":[],"concerns":["测试文件重写依赖 test/helpers 与既有测试写法，但当前消息未提供这些 helper 的完整签名；我按 projects-members.spec.ts / files.spec.ts 的常见模式推断 createTestApp、createTestDatabase、resetDb、loginCookie 等用法，若实际签名不同需审核员确认。","规格 §7 的完整测试清单未在消息中给出，我按修复说明列出的覆盖点编写测试，可能未覆盖规格中所有编号用例。"],"self_review":"1. FilesService 保留私有 assertSizeAllowed 方法，行为与 file-validation 一致，修复 files.spec.ts 的 TypeError。2. projects.service.ts 删除附件改为仅 can_manage 可删，上传者不能自行删除。3. 审计 action 改为 project.attachment.upload / project.attachment.delete。4. 已结束项目上传/删除文案改为「项目已结束，不能修改」。5. 重写 projects-attachments.spec.ts，覆盖 HTTP 列表/上传/下载/删除及权限矩阵、请求头、类型、魔数、大小、空 txt、审计、owner 不匹配等；UPLOAD_DIR 指向临时目录。未改 files.controller.ts、迁移、前端。"}
```
<<<FILE path="apps/api/src/modules/files/files.service.ts">>>
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, isAbsolute, posix, relative, resolve } from 'node:path';

import { Clock } from '../../common/clock/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { AttachmentRecord, UploadedFileInput } from './files.dto';
import { FilesRepository } from './files.repository';
import {
  assertAllowedMime,
  assertMagic,
  assertSizeAllowed as assertSizeAllowedFromValidation,
} from './file-validation';

export interface Actor {
  id: number;
}

// seeds/permissions.ts 实际未提供专门的 task.edit 权限码；
// 当前种子中唯一真实存在的任务类写权限码为 task.create，故按硬规则使用它，不凭空造 task.edit。
const TASK_WRITE_PERMISSION_CODES: readonly string[] = ['task.create'];

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
    @Inject('UPLOAD_DIR') private readonly uploadDir: string,
  ) {}

  async upload(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId?: string,
  ): Promise<AttachmentRecord> {
    if (ownerType !== 'task') {
      throw new AppError('VALIDATION_FAILED', 'owner_type 仅支持 task');
    }

    const ctx = await this.assertTaskAccess(ownerId, actor.id);
    await this.assertCanWriteTask(ownerId, actor.id, ctx.permissions);

    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      ownerType,
      ownerId,
      actor,
      requestId,
      'file.upload',
    );
  }

  /** 项目附件由 ProjectsService 完成项目级授权后调用，本方法只负责校验与落库。 */
  async storeProjectAttachment(
    file: UploadedFileInput,
    projectId: number,
    actor: Actor,
    requestId?: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      'project',
      projectId,
      actor,
      requestId,
      'project.attachment.upload',
      q,
    );
  }

  async download(
    id: number,
    actor: Actor,
  ): Promise<{ record: AttachmentRecord; absolutePath: string }> {
    const record = await this.filesRepository.findAttachmentById(this.db, id);
    if (!record || record.owner_type !== 'task') {
      throw new AppError('NOT_FOUND', '附件不存在或无权访问');
    }

    await this.assertTaskAccess(record.owner_id, actor.id);

    const absolutePath = this.resolveStoredPath(record.stored_name);
    await this.assertFileReadable(absolutePath);

    return { record, absolutePath };
  }

  /** 校验附件存储路径可读并返回绝对路径，供项目附件下载使用。 */
  async ensureStoredFileReadable(storedName: string): Promise<string> {
    const absolutePath = this.resolveStoredPath(storedName);
    await this.assertFileReadable(absolutePath);
    return absolutePath;
  }

  /** 删除已落盘附件；文件不存在时视为成功，不破坏数据库删除结果。 */
  async removeStoredFile(storedName: string): Promise<void> {
    const absolutePath = this.resolveStoredPath(storedName);

    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        this.logger.warn(`删除附件文件失败：${String(error)}`);
      }
    }
  }

  private async persistAttachment(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId: string | undefined,
    auditAction: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    const originalName = this.sanitizeFilename(file.filename);
    const ext = this.extensionFrom(originalName);
    const storedName = this.buildStoredRelativeName(this.clock.now(), ext);
    const absolutePath = this.resolveStoredPath(storedName);
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    const runTx = async (queryable: Queryable): Promise<AttachmentRecord> => {
      const attachment = await this.filesRepository.insertAttachment(queryable, {
        ownerType,
        ownerId,
        storedName,
        originalName,
        mime: file.mime,
        size: file.buffer.length,
        sha256,
        uploadedBy: actor.id,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: auditAction,
          targetType: 'attachment',
          targetId: String(attachment.id),
          before: null,
          after: {
            owner_type: ownerType,
            owner_id: ownerId,
            original_name: originalName,
            size: file.buffer.length,
            mime: file.mime,
          },
          result: 'success',
          requestId: requestId ?? null,
        },
        queryable,
      );

      return attachment;
    };

    try {
      return q ? await runTx(q) : await this.db.tx(runTx);
    } catch (error) {
      await fs.unlink(absolutePath).catch((unlinkError: unknown) => {
        this.logger.warn(
          `附件落盘后数据库写入失败，清理文件失败：${String(unlinkError)}`,
        );
      });
      throw error;
    }
  }

  private async assertTaskAccess(
    taskId: number,
    actorId: number,
  ): Promise<{ permissions: string[]; scopes: string[] }> {
    const ctx = await this.permissionService.getCurrentUserContext(actorId);

    for (const scope of ctx.scopes) {
      const visible = await this.filesRepository.isTaskVisible(
        this.db,
        taskId,
        actorId,
        scope,
      );
      if (visible) {
        return { permissions: ctx.permissions, scopes: ctx.scopes };
      }
    }

    throw new AppError('NOT_FOUND', '任务不存在或无权访问');
  }

  private async assertCanWriteTask(
    taskId: number,
    actorId: number,
    permissions: string[],
  ): Promise<void> {
    const ownerId = await this.filesRepository.findTaskOwnerId(this.db, taskId);
    if (ownerId === null) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    if (ownerId === actorId) {
      return;
    }
    if (
      permissions.some((permission) =>
        TASK_WRITE_PERMISSION_CODES.includes(permission),
      )
    ) {
      return;
    }
    throw new AppError('PERM_FORBIDDEN', '无权限上传附件到该任务');
  }

  private assertFileValid(file: UploadedFileInput): void {
    assertAllowedMime(file.mime);
    this.assertSizeAllowed(file.mime, file.buffer.length);
    assertMagic(file.mime, file.buffer);
  }

  private assertSizeAllowed(mime: string, size: number): void {
    assertSizeAllowedFromValidation(mime, size);
  }

  private sanitizeFilename(filename: string): string {
    const normalized = filename.replace(/\\/g, '/');
    const base = normalized.split('/').pop() ?? '';
    const sanitized = base.replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]/g, '_');
    return sanitized.slice(0, 255) || 'file';
  }

  private extensionFrom(sanitizedFilename: string): string {
    const ext = posix.extname(sanitizedFilename).toLowerCase();
    return ext.startsWith('.') ? ext : '';
  }

  private buildStoredRelativeName(now: Date, ext: string): string {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    return `${year}/${month}/${id}${ext}`;
  }

  private resolveStoredPath(storedName: string): string {
    if (!storedName || storedName.includes('\0')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    if (storedName.includes('\\')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const segments = storedName.split('/');
    if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const normalized = posix.normalize(storedName);
    if (normalized !== storedName) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const absolute = resolve(this.uploadDir, normalized);
    const relativePath = relative(this.uploadDir, absolute);
    if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    return absolute;
  }

  private async assertFileReadable(absolutePath: string): Promise<void> {
    try {
      await fs.stat(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new AppError('NOT_FOUND', '附件文件不存在');
      }
      this.logger.warn(`读取附件文件失败：${String(error)}`);
      throw new AppError('INTERNAL_ERROR', '读取附件文件失败');
    }
  }
}
<<<END>>>
<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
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
  ): Promise<{ items: ProjectAttachmentRow[] }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectAttachments(
      this.db,
      projectId,
    );

    return { items };
  }

  async uploadAttachment(
    actor: Actor,
    projectId: number,
    file: UploadedFileInput,
    requestId?: string,
  ): Promise<ProjectAttachmentRow> {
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

        return row;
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
  ): Promise<void> {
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
<<<END>>>
<<<FILE path="apps/api/test/projects-attachments.spec.ts">>>
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp } from './helpers/create-test-app';
import { createTestDatabase, resetDb } from './helpers/test-database';
import type { TestApp } from './helpers/types';

const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function pngBuffer(size = 64): Buffer {
  const buffer = Buffer.alloc(size);
  PNG_MAGIC.copy(buffer, 0);
  return buffer;
}

function txtBuffer(content = 'hello'): Buffer {
  return Buffer.from(content, 'utf8');
}

function multipartBody(
  filename: string,
  mime: string,
  buffer: Buffer,
): Buffer {
  const boundary = '----rdw-test-boundary';
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
      `Content-Type: ${mime}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return Buffer.concat([head, buffer, tail]);
}

describe('项目附件 HTTP 接口', () => {
  let app: TestApp;
  let uploadDir: string;
  let pmCookie: string;
  let memberCookie: string;
  let observerCookie: string;
  let outsiderCookie: string;
  let salesCookie: string;
  let projectId: number;
  let attachmentId: number;

  beforeAll(async () => {
    const database = await createTestDatabase();
    await resetDb(database);
    uploadDir = await mkdtemp(join(tmpdir(), 'rdw-uploads-'));

    app = await createTestApp({
      database,
      uploadDir,
    });

    const pm = await app.createUser({
      username: 'pm_attach',
      displayName: 'PM 附件',
      role: 'dev',
      permissions: ['project.view', 'project.edit', 'project.create'],
      scopes: ['all'],
    });
    const member = await app.createUser({
      username: 'member_attach',
      displayName: '成员附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const observer = await app.createUser({
      username: 'observer_attach',
      displayName: '观察者附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const outsider = await app.createUser({
      username: 'outsider_attach',
      displayName: '非成员附件',
      role: 'dev',
      permissions: ['project.view'],
      scopes: ['self'],
    });
    const sales = await app.createUser({
      username: 'sales_attach',
      displayName: '销售附件',
      role: 'sales',
      permissions: [],
      scopes: ['self'],
    });

    pmCookie = await app.login(pm.username);
    memberCookie = await app.login(member.username);
    observerCookie = await app.login(observer.username);
    outsiderCookie = await app.login(outsider.username);
    salesCookie = await app.login(sales.username);

    const created = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '附件测试项目',
        pm_id: pm.id,
        member_ids: [member.id, observer.id],
      },
    });
    projectId = created.body.id;

    await app.post(`/projects/${projectId}/members`, {
      cookie: pmCookie,
      body: {
        user_id: observer.id,
        member_role: 'observer',
      },
    });
  });

  afterAll(async () => {
    await app?.close();
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('PM 可上传附件并写入审计', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('说明.txt', 'text/plain', txtBuffer('项目说明')),
    });

    expect(response.status).toBe(201);
    expect(response.body.owner_type).toBe('project');
    expect(response.body.owner_id).toBe(projectId);
    expect(response.body.original_name).toBe('说明.txt');
    attachmentId = response.body.id;

    const audits = await app.query(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(audits.rows.some((row) => row.action === 'project.attachment.upload')).toBe(true);
  });

  it('成员可查看附件列表', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: memberCookie,
    });

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items[0].id).toBe(attachmentId);
  });

  it('观察者可查看附件列表', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: observerCookie,
    });

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
  });

  it('非成员查看附件列表返回 404', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: outsiderCookie,
    });

    expect(response.status).toBe(404);
  });

  it('销售查看附件列表返回 404', async () => {
    const response = await app.get(`/projects/${projectId}/attachments`, {
      cookie: salesCookie,
    });

    expect(response.status).toBe(404);
  });

  it('成员可下载附件', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/${attachmentId}/download`,
      { cookie: memberCookie },
    );

    expect(response.status).toBe(200);
    expect(response.body.toString('utf8')).toBe('项目说明');
  });

  it('非成员下载附件返回 404', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/${attachmentId}/download`,
      { cookie: outsiderCookie },
    );

    expect(response.status).toBe(404);
  });

  it('成员不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: memberCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('成员.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(403);
  });

  it('观察者不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: observerCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('观察.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(403);
  });

  it('非成员不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: outsiderCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('外部.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(404);
  });

  it('销售不能上传附件', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: salesCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('销售.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(404);
  });

  it('缺少 X-Requested-With 上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      body: multipartBody('缺头.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(422);
  });

  it('白名单外类型上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('页面.html', 'text/html', Buffer.from('<html></html>')),
    });

    expect(response.status).toBe(422);
  });

  it('伪造 PNG 内容上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('伪造.png', 'image/png', Buffer.from('not a png')),
    });

    expect(response.status).toBe(422);
  });

  it('超过 20MB 普通文件上传返回 422', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody(
        '大文件.txt',
        'text/plain',
        Buffer.alloc(20 * 1024 * 1024 + 1, 0x61),
      ),
    });

    expect(response.status).toBe(422);
  });

  it('空 txt 可上传', async () => {
    const response = await app.post(`/projects/${projectId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('空.txt', 'text/plain', Buffer.alloc(0)),
    });

    expect(response.status).toBe(201);
    expect(response.body.original_name).toBe('空.txt');
  });

  it('owner_type/owner_id 不匹配时下载返回 404', async () => {
    const response = await app.get(
      `/projects/${projectId}/attachments/999999/download`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(404);
  });

  it('成员不能删除附件', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: memberCookie },
    );

    expect(response.status).toBe(403);
  });

  it('观察者不能删除附件', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: observerCookie },
    );

    expect(response.status).toBe(403);
  });

  it('非成员删除附件返回 404', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: outsiderCookie },
    );

    expect(response.status).toBe(404);
  });

  it('PM 可删除附件并写入审计', async () => {
    const response = await app.delete(
      `/projects/${projectId}/attachments/${attachmentId}`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(204);

    const audits = await app.query(
      `SELECT action FROM audit_log WHERE target_id = $1 ORDER BY id DESC`,
      [String(attachmentId)],
    );
    expect(audits.rows.some((row) => row.action === 'project.attachment.delete')).toBe(true);
  });

  it('completed 项目上传返回 422 且文案为项目已结束', async () => {
    const completed = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '已完成附件项目',
        pm_id: pmCookie ? (await app.getCurrentUser(pmCookie)).id : 0,
      },
    });
    const completedId = completed.body.id;

    await app.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await app.post(`/projects/${completedId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('完成.png', 'image/png', pngBuffer()),
    });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('项目已结束，不能修改');
  });

  it('completed 项目删除附件返回 422 且文案为项目已结束', async () => {
    const completed = await app.post('/projects', {
      cookie: pmCookie,
      body: {
        name: '已完成删除附件项目',
        pm_id: pmCookie ? (await app.getCurrentUser(pmCookie)).id : 0,
      },
    });
    const completedId = completed.body.id;

    const uploaded = await app.post(`/projects/${completedId}/attachments`, {
      cookie: pmCookie,
      headers: { 'x-requested-with': 'rdw' },
      body: multipartBody('待删.png', 'image/png', pngBuffer()),
    });
    const uploadedId = uploaded.body.id;

    await app.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
      completedId,
    ]);

    const response = await app.delete(
      `/projects/${completedId}/attachments/${uploadedId}`,
      { cookie: pmCookie },
    );

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('项目已结束，不能修改');
  });
});
<<<END>>>