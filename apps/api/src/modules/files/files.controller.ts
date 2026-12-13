import '@fastify/cookie';
import '@fastify/jwt';
import '@fastify/multipart';

import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  Inject,
  Param,
  Post,
  Req,
  Res,
  StreamableFile,
  UseFilters,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

import { ERROR_HTTP_STATUS } from '@rdw/shared';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  FileIdParamSchema,
  UploadFieldsSchema,
  type AttachmentRecord,
} from './files.dto';
import { FilesService } from './files.service';

type AuthenticatedRequest = FastifyRequest & { user: SafeUser };

@Catch(AppError, ZodError)
export class FilesHttpExceptionFilter implements ExceptionFilter {
  catch(error: AppError | ZodError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    if (error instanceof AppError) {
      const status = this.mapErrorToStatus(error);
      response.status(status).send({
        code: error.code,
        message: error.message,
        details: error.details,
        requestId: String(request.id ?? ''),
      });
      return;
    }

    response.status(400).send({
      code: 'VALIDATION_FAILED' as const,
      message: '请求参数有误',
      details: {
        errors: error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      },
      requestId: String(request.id ?? ''),
    });
  }

  private mapErrorToStatus(error: AppError): number {
    const details =
      typeof error.details === 'object' && error.details !== null
        ? (error.details as { reason?: unknown })
        : undefined;

    // 写操作缺少 X-Requested-With 头，由业务层显式标记 reason，固定返回 422；其余错误码按契约映射。
    if (details?.reason === 'MISSING_WRITE_HEADER') {
      return 422;
    }

    return ERROR_HTTP_STATUS[error.code] ?? 500;
  }
}

@Controller('files')
@UseFilters(FilesHttpExceptionFilter)
export class FilesController {
  constructor(
    @Inject(FilesService) private readonly filesService: FilesService,
  ) {}

  @Post('upload')
  @RequirePerm()
  async upload(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AttachmentRecord> {
    this.assertWriteRequest(request);
    const user = (request as AuthenticatedRequest).user;

    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';
    const fields: Record<string, string> = {};

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      } else {
        if (typeof part.value === 'string') {
          fields[part.fieldname] = part.value;
        }
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }

    const parsed = UploadFieldsSchema.safeParse({
      owner_type: fields.owner_type,
      owner_id: fields.owner_id,
    });
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '请求参数有误', {
        errors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      });
    }

    reply.status(201);
    return this.filesService.upload(
      { filename, mime, buffer: fileBuffer },
      parsed.data.owner_type,
      parsed.data.owner_id,
      { id: user.id },
      String(request.id ?? ''),
    );
  }

  @Get(':id/download')
  @RequirePerm()
  async download(
    @Param('id', new ZodValidationPipe(FileIdParamSchema)) id: number,
    @Req() request: FastifyRequest,
  ): Promise<StreamableFile> {
    const user = (request as AuthenticatedRequest).user;
    const result = await this.filesService.download(id, { id: user.id });

    const stream = createReadStream(result.absolutePath);
    return new StreamableFile(stream, {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
  }
}
