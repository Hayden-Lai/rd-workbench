import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreateWorkTypeDtoSchema,
  SetActiveDtoSchema,
  UpdateWorkTypeDtoSchema,
  WorkTypeIdParamSchema,
  WorkTypeListQuerySchema,
  type CreateWorkTypeDto,
  type SetActiveDto,
  type UpdateWorkTypeDto,
  type WorkTypeListQuery,
} from './work-types.dto';
import { WorkTypesService } from './work-types.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('work-types')
@RequirePerm('config.admin')
export class WorkTypesController {
  constructor(private readonly workTypesService: WorkTypesService) {}

  @Get('options')
  @RequirePerm('task.create')
  async options() {
    return this.workTypesService.options();
  }

  @Get()
  async list(
    @Query(new ZodValidationPipe(WorkTypeListQuerySchema))
    query: WorkTypeListQuery,
  ) {
    return this.workTypesService.list(query);
  }

  @Post()
  @HttpCode(201)
  async create(
    @Body(new ZodValidationPipe(CreateWorkTypeDtoSchema)) dto: CreateWorkTypeDto,
    @Req() request: AuthedRequest,
  ) {
    return this.workTypesService.create(dto, request.user);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
  ) {
    return this.workTypesService.getById(id);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(UpdateWorkTypeDtoSchema)) dto: UpdateWorkTypeDto,
    @Req() request: AuthedRequest,
  ) {
    return this.workTypesService.update(id, dto, request.user);
  }

  @Patch(':id/active')
  async setActive(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SetActiveDtoSchema)) dto: SetActiveDto,
    @Req() request: AuthedRequest,
  ) {
    return this.workTypesService.setActive(id, dto, request.user);
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    await this.workTypesService.delete(id, request.user);
  }
}
