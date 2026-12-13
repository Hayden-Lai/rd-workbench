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
  CreateCycleChangeSchema,
  CycleIdParamSchema,
  CycleListQuerySchema,
  DecisionSchema,
  DirectAdjustSchema,
} from './cycle-change.dto';
import { CycleChangeService } from './cycle-change.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type CreateBody = {
  taskId: number;
  reason: string;
  newStartDate: string;
  newDueDate: string;
  newPlanDays: number;
  newMonthAlloc?: Array<{ month: string; planDays: number }>;
};
type DecisionBody = { decision: 'approve' | 'reject'; comment?: string };
type ListQuery = { page: number; pageSize: number; status?: string; taskId?: number };

@Controller('cycle-change')
export class CycleChangeController {
  constructor(private readonly cycleChangeService: CycleChangeService) {}

  @Post('requests')
  @RequirePerm('task.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateCycleChangeSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.createRequest(request.user, body);
  }

  @Get('requests')
  @RequirePerm('mywork.view')
  list(
    @Query(new ZodValidationPipe(CycleListQuerySchema)) query: ListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.listRequests(request.user, query);
  }

  @Get('requests/:id')
  @RequirePerm('mywork.view')
  get(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.getRequest(request.user, id);
  }

  @Post('requests/:id/approve')
  @RequirePerm('cycle.approve')
  @HttpCode(200)
  approve(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(DecisionSchema)) body: DecisionBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.approve(request.user, id, body.comment);
  }

  @Post('requests/:id/reject')
  @RequirePerm('cycle.approve')
  @HttpCode(200)
  reject(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(DecisionSchema)) body: DecisionBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.reject(request.user, id, body.comment ?? '');
  }

  @Post('direct-adjust')
  @RequirePerm('cycle.adjust')
  @HttpCode(200)
  directAdjust(
    @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.directAdjust(request.user, body);
  }
}
