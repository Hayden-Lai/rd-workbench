import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AcceptBodySchema,
  AcceptanceQueueQuerySchema,
  AcceptanceTaskIdParamSchema,
  AutoPassBodySchema,
  BatchAcceptBodySchema,
  RejectBodySchema,
} from './acceptance.dto';
import { AcceptanceService } from './acceptance.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type QueueQuery = { month?: string; status?: string; workTypeCode?: string };
type AcceptBody = { reason?: string };
type RejectBody = { reason?: string };
type BatchBody = { taskIds: Array<string | number> };
type AutoPassBody = { now?: string };

@Controller('acceptance')
@RequirePerm('acceptance.review')
export class AcceptanceController {
  constructor(private readonly acceptanceService: AcceptanceService) {}

  @Get('queue')
  queue(
    @Query(new ZodValidationPipe(AcceptanceQueueQuerySchema)) query: QueueQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.acceptanceService.getQueue(request.user, query);
  }

  @Post('batch-accept')
  @HttpCode(200)
  batchAccept(
    @Body(new ZodValidationPipe(BatchAcceptBodySchema)) body: BatchBody,
    @Req() request: AuthedRequest,
  ) {
    return this.acceptanceService.batchAccept(
      request.user,
      body.taskIds.map((id) => Number(id)),
    );
  }

  @Post('auto-pass')
  @HttpCode(200)
  autoPass(
    @Body(new ZodValidationPipe(AutoPassBodySchema)) body: AutoPassBody,
  ) {
    return this.acceptanceService.autoPassDue(
      body.now ? new Date(body.now) : undefined,
    );
  }

  @Post(':taskId/accept')
  @HttpCode(200)
  accept(
    @Param('taskId', new ZodValidationPipe(AcceptanceTaskIdParamSchema))
    taskId: number,
    @Body(new ZodValidationPipe(AcceptBodySchema)) body: AcceptBody,
    @Req() request: AuthedRequest,
  ) {
    return this.acceptanceService.accept(request.user, taskId, body.reason);
  }

  @Post(':taskId/reject')
  @HttpCode(200)
  reject(
    @Param('taskId', new ZodValidationPipe(AcceptanceTaskIdParamSchema))
    taskId: number,
    @Body(new ZodValidationPipe(RejectBodySchema)) body: RejectBody,
    @Req() request: AuthedRequest,
  ) {
    return this.acceptanceService.reject(request.user, taskId, body.reason ?? '');
  }
}
