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
