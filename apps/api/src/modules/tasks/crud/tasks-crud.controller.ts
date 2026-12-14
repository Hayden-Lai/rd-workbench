import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import {
  CreateTaskDtoSchema,
  TaskIdParamSchema,
  UpdateTaskDtoSchema,
  type CreateTaskDto,
  type UpdateTaskDto,
} from './tasks-crud.dto';
import { TasksCrudService } from './tasks-crud.service';

type AuthedRequest = FastifyRequest & {
  user: { id: number };
};

@Controller('tasks')
export class TasksCrudController {
  constructor(private readonly tasksCrudService: TasksCrudService) {}

  @Post()
  @RequirePerm('task.create')
  @HttpCode(201)
  async create(
    @Body(new ZodValidationPipe(CreateTaskDtoSchema)) dto: CreateTaskDto,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksCrudService.create(dto, request.user);
  }

  @Get('owner-options')
  @RequirePerm('task.create')
  async ownerOptions(@Req() request: AuthedRequest) {
    return this.tasksCrudService.listOwnerOptions(request.user);
  }

  @Get(':id')
  @RequirePerm('mywork.view')
  async get(
    @Param('id', new ZodValidationPipe(TaskIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksCrudService.getById(id, request.user);
  }

  @Patch(':id')
  @RequirePerm('task.create')
  async update(
    @Param('id', new ZodValidationPipe(TaskIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(UpdateTaskDtoSchema)) dto: UpdateTaskDto,
    @Req() request: AuthedRequest,
  ) {
    return this.tasksCrudService.update(id, dto, request.user);
  }
}
