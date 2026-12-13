import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  EvidenceBodySchema,
  type EvidenceBody,
  EvidenceTaskIdParamSchema,
  EvidenceVersionParamSchema,
} from './evidence.dto';
import { EvidenceService } from './evidence.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

// 权限种子中没有独立的 task.evidence，任务写权限统一用 task.create。
@Controller('tasks')
@RequirePerm('task.create')
export class EvidenceController {
  constructor(private readonly evidenceService: EvidenceService) {}

  @Post(':taskId/evidence')
  @HttpCode(201)
  submit(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Body(new ZodValidationPipe(EvidenceBodySchema)) body: EvidenceBody,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.submit(taskId, request.user.id, body);
  }

  @Put(':taskId/evidence/:version')
  update(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Param('version', new ZodValidationPipe(EvidenceVersionParamSchema))
    version: number,
    @Body(new ZodValidationPipe(EvidenceBodySchema)) body: EvidenceBody,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.update(taskId, version, request.user.id, body);
  }

  @Get(':taskId/evidence')
  async list(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Req() request: AuthedRequest,
  ) {
    const items = await this.evidenceService.list(taskId, request.user.id);
    return { items };
  }

  @Get(':taskId/evidence/:version')
  getVersion(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Param('version', new ZodValidationPipe(EvidenceVersionParamSchema))
    version: number,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.getVersion(taskId, version, request.user.id);
  }
}
