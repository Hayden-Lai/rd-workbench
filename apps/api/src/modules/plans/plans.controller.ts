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
  PlanIdParamSchema,
  PlanMonthBodySchema,
  PlanMonthQuerySchema,
  PlanObjectionSchema,
  ResolveObjectionSchema,
} from './plans.dto';
import { PlansService } from './plans.service';
import type { PlanDetail, PlanValidationView } from './plans.types';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type MonthQuery = { month: string };
type MonthBody = { month: string };
type ObjectionBody = { month: string; scope: string; reason: string };
type ResolveBody = {
  resolution: string;
  accept: boolean;
  reason: string;
};

@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get('my')
  @RequirePerm('mywork.view')
  getMy(
    @Query(new ZodValidationPipe(PlanMonthQuerySchema)) query: MonthQuery,
    @Req() request: AuthedRequest,
  ): Promise<PlanDetail> {
    return this.plansService.getMy(request.user, query.month);
  }

  @Post('my/confirm')
  @RequirePerm('mywork.view')
  @HttpCode(200)
  confirm(
    @Body(new ZodValidationPipe(PlanMonthBodySchema)) body: MonthBody,
    @Req() request: AuthedRequest,
  ): Promise<PlanDetail> {
    return this.plansService.confirm(request.user, body.month);
  }

  @Post('my/objection')
  @RequirePerm('mywork.view')
  @HttpCode(201)
  object(
    @Body(new ZodValidationPipe(PlanObjectionSchema)) body: ObjectionBody,
    @Req() request: AuthedRequest,
  ) {
    return this.plansService.object(
      request.user,
      body.month,
      body.scope,
      body.reason,
    );
  }

  @Get('team')
  @RequirePerm('team_plan.view')
  listTeam(
    @Query(new ZodValidationPipe(PlanMonthQuerySchema)) query: MonthQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.plansService.listTeam(request.user, query.month);
  }

  @Post('team/:planId/resolve-objection')
  @RequirePerm('team_plan.view')
  @HttpCode(200)
  resolveObjection(
    @Param('planId', new ZodValidationPipe(PlanIdParamSchema)) planId: number,
    @Body(new ZodValidationPipe(ResolveObjectionSchema)) body: ResolveBody,
    @Req() request: AuthedRequest,
  ): Promise<PlanDetail> {
    return this.plansService.resolveObjection(
      request.user,
      planId,
      body.resolution,
      body.accept,
      body.reason,
    );
  }

  @Post('team/:planId/lock')
  @RequirePerm('team_plan.view', 'plan.lock')
  @HttpCode(200)
  lock(
    @Param('planId', new ZodValidationPipe(PlanIdParamSchema)) planId: number,
    @Req() request: AuthedRequest,
  ): Promise<PlanDetail> {
    return this.plansService.lock(request.user, planId);
  }

  @Get('team/:planId/validate')
  @RequirePerm('team_plan.view')
  validate(
    @Param('planId', new ZodValidationPipe(PlanIdParamSchema)) planId: number,
    @Req() request: AuthedRequest,
  ): Promise<PlanValidationView> {
    return this.plansService.validatePlan(request.user, planId);
  }
}
