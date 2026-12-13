import { Controller, Get, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PointsQuerySchema } from './points.dto';
import { PointsService } from './points.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type PointsQuery = { month: string; userId?: number };

@Controller('points')
@RequirePerm('points.view')
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  @Get('summary')
  summary(
    @Query(new ZodValidationPipe(PointsQuerySchema)) query: PointsQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.pointsService.summary(
      request.user,
      query.month,
      query.userId,
    );
  }

  @Get('realtime')
  realtime(
    @Query(new ZodValidationPipe(PointsQuerySchema)) query: PointsQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.pointsService.realtime(
      request.user,
      query.month,
      query.userId,
    );
  }
}
