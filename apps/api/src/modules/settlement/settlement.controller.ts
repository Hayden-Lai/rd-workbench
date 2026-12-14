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
  SettlementCheckQuerySchema,
  SettlementMeQuerySchema,
  SettlementPeriodBodySchema,
  SettlementPeriodParamSchema,
} from './settlement.dto';
import { SettlementService } from './settlement.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type PeriodBody = { periodId: number };
type MeQuery = { month: string };

@Controller('settlement')
export class SettlementController {
  constructor(private readonly settlementService: SettlementService) {}

  @Post('draft')
  @RequirePerm('settlement.publish')
  @HttpCode(201)
  draft(
    @Body(new ZodValidationPipe(SettlementPeriodBodySchema)) body: PeriodBody,
    @Req() request: AuthedRequest,
  ) {
    return this.settlementService.generateDraft(request.user, body.periodId);
  }

  @Get('check')
  @RequirePerm('settlement.publish')
  check(
    @Query(new ZodValidationPipe(SettlementCheckQuerySchema))
    query: PeriodBody,
  ) {
    return this.settlementService.checkBlockers(query.periodId);
  }

  @Post('publish')
  @RequirePerm('settlement.publish')
  @HttpCode(200)
  publish(
    @Body(new ZodValidationPipe(SettlementPeriodBodySchema)) body: PeriodBody,
    @Req() request: AuthedRequest,
  ) {
    return this.settlementService.publish(request.user, body.periodId);
  }

  @Post('unlock')
  @RequirePerm('settlement.unlock')
  @HttpCode(200)
  unlock(
    @Body(new ZodValidationPipe(SettlementPeriodBodySchema)) body: PeriodBody,
    @Req() request: AuthedRequest,
  ) {
    return this.settlementService.unlock(request.user, body.periodId);
  }

  @Post('new-version')
  @RequirePerm('settlement.publish')
  @HttpCode(201)
  newVersion(
    @Body(new ZodValidationPipe(SettlementPeriodBodySchema)) body: PeriodBody,
    @Req() request: AuthedRequest,
  ) {
    return this.settlementService.createNewVersion(request.user, body.periodId);
  }

  @Get('me')
  @RequirePerm('points.view')
  me(
    @Query(new ZodValidationPipe(SettlementMeQuerySchema)) query: MeQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.settlementService.getMyPublishedRow(
      request.user.id,
      query.month,
    );
  }

  @Get(':periodId')
  @RequirePerm('settlement.view')
  get(
    @Param('periodId', new ZodValidationPipe(SettlementPeriodParamSchema))
    periodId: number,
  ) {
    return this.settlementService.getSettlement(periodId);
  }
}
