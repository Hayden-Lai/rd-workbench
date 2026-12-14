import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  PeriodCreateBodySchema,
  type PeriodCreateBody,
  PeriodMonthParamSchema,
} from './period.dto';
import { PeriodService } from './period.service';
import type { PeriodCurrentResponse, PeriodTimeline } from './period.types';
import type { EnsurePeriodResult, PeriodRow } from './period.repository';

type AuthedRequest = FastifyRequest & {
  user?: {
    id: number;
  };
};

@Controller('periods')
@RequirePerm('workbench.view')
export class PeriodController {
  constructor(private readonly periodService: PeriodService) {}

  @Get('current')
  getCurrent(): Promise<PeriodCurrentResponse> {
    return this.periodService.getCurrent();
  }

  @Get(':month')
  async getByMonth(
    @Param('month', new ZodValidationPipe(PeriodMonthParamSchema)) month: string,
  ): Promise<PeriodRow> {
    const period = await this.periodService.findByMonth(month);
    if (!period) {
      throw new AppError('NOT_FOUND', '期间不存在');
    }
    return period;
  }

  @Get(':month/timeline')
  getTimeline(
    @Param('month', new ZodValidationPipe(PeriodMonthParamSchema)) month: string,
  ): Promise<PeriodTimeline> {
    return this.periodService.getTimeline(month);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('config.admin')
  async create(
    @Body(new ZodValidationPipe(PeriodCreateBodySchema)) body: PeriodCreateBody,
    @Req() request: AuthedRequest,
  ): Promise<EnsurePeriodResult> {
    return this.periodService.ensurePeriod(
      body.month,
      request.user?.id ?? null,
    );
  }
}
