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

// 工程师可为自己任务提交证据；读取接口允许负责人或数据范围内的验收人。
// 权限装饰器统一放在方法级：POST/PUT 仍要求 task.evidence；
// GET 使用 @RequirePerm() 仅要求登录，具体权限和数据范围在 service 中显式判断。
@Controller('tasks')
export class EvidenceController {
  constructor(private readonly evidenceService: EvidenceService) {}

  @Post(':taskId/evidence')
  @RequirePerm('task.evidence')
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
  @RequirePerm('task.evidence')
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
  @RequirePerm()
  async list(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Req() request: AuthedRequest,
  ) {
    const items = await this.evidenceService.list(taskId, request.user.id);
    return { items };
  }

  @Get(':taskId/evidence/:version')
  @RequirePerm()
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
