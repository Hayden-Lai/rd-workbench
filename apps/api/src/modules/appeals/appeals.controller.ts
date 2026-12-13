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
  AppealIdParamSchema,
  AppealListQuerySchema,
  CreateAppealSchema,
  HandleAppealSchema,
  OverrideAppealSchema,
} from './appeals.dto';
import { AppealsService } from './appeals.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type CreateBody = {
  type: string;
  target: Record<string, unknown>;
  reason: string;
};
type HandleBody = { action: 'sustain' | 'reject'; result: string };
type OverrideBody = { result: string };
type ListQuery = { page: number; pageSize: number; status?: string };

@Controller('appeals')
export class AppealsController {
  constructor(private readonly appealsService: AppealsService) {}

  @Post()
  @RequirePerm('appeal.view')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateAppealSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.appealsService.create(request.user, body);
  }

  @Get()
  @RequirePerm('appeal.view')
  list(
    @Query(new ZodValidationPipe(AppealListQuerySchema)) query: ListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.appealsService.list(request.user, query);
  }

  @Post(':id/handle')
  @RequirePerm('appeal.handle')
  @HttpCode(200)
  handle(
    @Param('id', new ZodValidationPipe(AppealIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(HandleAppealSchema)) body: HandleBody,
    @Req() request: AuthedRequest,
  ) {
    return this.appealsService.handle(
      request.user,
      id,
      body.action,
      body.result,
    );
  }

  @Post(':id/override')
  @RequirePerm('appeal.handle')
  @HttpCode(200)
  override(
    @Param('id', new ZodValidationPipe(AppealIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(OverrideAppealSchema)) body: OverrideBody,
    @Req() request: AuthedRequest,
  ) {
    return this.appealsService.override(request.user, id, body.result);
  }
}
