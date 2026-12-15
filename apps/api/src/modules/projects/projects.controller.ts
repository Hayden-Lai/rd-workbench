import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  PredecessorPathParamsSchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  SetPredecessorBodySchema,
  type AddProjectMemberBody,
  type PredecessorPathParams,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
  type SetPredecessorBody,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
    @Param(new ZodValidationPipe(PredecessorPathParamsSchema))
    params: PredecessorPathParams,
    @Body(new ZodValidationPipe(SetPredecessorBodySchema))
    body: SetPredecessorBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.setTaskPredecessor(
      request.user,
      params.id,
      params.taskId,
      body,
    );
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Post(':id/complete')
  @HttpCode(200)
  async complete(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectCompleteBodySchema))
    body: ProjectCompleteBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.complete(request.user, id, body?.reason);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  async reopen(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectReopenBodySchema))
    body: ProjectReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.reopen(request.user, id, body?.reason);
  }

  @Post(':id/pause')
  @HttpCode(200)
  async pause(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.pause(request.user, id, body.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body.reason);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
}
