import { Controller, Get, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  DashboardMetricsQuerySchema,
  DashboardMonthQuerySchema,
  DashboardTasksQuerySchema,
} from './dashboard.dto';
import { DashboardService } from './dashboard.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type MetricsQuery = { month?: string };
type MonthQuery = { month: string };
type TasksQuery = {
  month: string;
  page: number;
  pageSize: number;
  sort?: string;
};

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  @RequirePerm('workbench.view')
  metrics(
    @Query(new ZodValidationPipe(DashboardMetricsQuerySchema))
    query: MetricsQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.dashboardService.metrics(request.user, query.month);
  }

  @Get('tasks')
  @RequirePerm('workbench.view')
  tasks(
    @Query(new ZodValidationPipe(DashboardTasksQuerySchema)) query: TasksQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.dashboardService.tasks(request.user, query);
  }

  @Get('team-load')
  @RequirePerm('team_plan.view')
  teamLoad(
    @Query(new ZodValidationPipe(DashboardMonthQuerySchema)) query: MonthQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.dashboardService.teamLoad(request.user, query.month);
  }
}
