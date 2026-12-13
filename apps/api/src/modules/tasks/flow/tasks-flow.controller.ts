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

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import {
  BlockDtoSchema,
  type BlockDto,
  type ProgressDto,
  type TaskListQuery,
  type TransitionDto,
  ProgressDtoSchema,
  TaskIdParamSchema,
  TaskListQuerySchema,
  TransitionDtoSchema,
} from './tasks-flow.dto';
import { TasksFlowService } from './tasks-flow.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('tasks')
export class TasksFlowController {
  constructor(private readonly tasksFlowService: TasksFlowService) {}

  @Get()
  @RequirePerm('mywork.view')
  list(
    @Query(new ZodValidationPipe(TaskListQuerySchema)) query: TaskListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksFlowService.list(request.user, {
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      month: query.month,
      ownerMe: query.owner === 'me',
      sort: query.sort,
    });
  }

  @Get('stale')
  @RequirePerm('mywork.view')
  stale(@Req() request: AuthedRequest) {
    return this.tasksFlowService.stale(request.user);
  }

  @Post(':id/transition')
@RequirePerm('task.progress')
  @HttpCode(200)
  transition(
    @Param('id', new ZodValidationPipe(TaskIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(TransitionDtoSchema)) dto: TransitionDto,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksFlowService.transition(request.user, id, dto.to, dto.reason);
  }

  @Post(':id/block')
  @RequirePerm('task.progress')
  @HttpCode(200)
  block(
    @Param('id', new ZodValidationPipe(TaskIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(BlockDtoSchema)) dto: BlockDto,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksFlowService.block(
      request.user,
      id,
      dto.reason,
      dto.follow_up_date,
    );
  }

  @Post(':id/progress')
  @RequirePerm('task.progress')
  @HttpCode(200)
  progress(
    @Param('id', new ZodValidationPipe(TaskIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProgressDtoSchema)) dto: ProgressDto,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksFlowService.updateProgress(request.user, id, dto.progress);
  }
}
