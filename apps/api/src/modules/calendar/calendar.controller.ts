import '@fastify/multipart';

import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import { CalendarService } from './calendar.service';
import {
  DayParamSchema,
  GenerateYearSchema,
  MonthParamSchema,
  UpdateDaySchema,
  type GenerateYearDto,
  type UpdateDayDto,
} from './calendar.dto';

type AuthenticatedRequest = FastifyRequest & {
  user: SafeUser;
};

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('months/:month')
  @RequirePerm()
  getMonth(
    @Param('month', new ZodValidationPipe(MonthParamSchema))
    month: string,
  ) {
    return this.calendarService.getMonth(month);
  }

  @Post('generate')
  @HttpCode(201)
  @RequirePerm('config.admin')
  generate(
    @Body(new ZodValidationPipe(GenerateYearSchema))
    body: GenerateYearDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.calendarService.generateYear(body.year, {
      id: request.user.id,
    });
  }

  @Put('days/:day')
  @RequirePerm('config.admin')
  update(
    @Param('day', new ZodValidationPipe(DayParamSchema))
    day: string,
    @Body(new ZodValidationPipe(UpdateDaySchema))
    body: UpdateDayDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.calendarService.updateDay(day, body, {
      id: request.user.id,
    });
  }

  @Post('import')
  @HttpCode(201)
  @RequirePerm('config.admin')
  async import(@Req() request: AuthenticatedRequest) {
    const file = await request.file();
    if (!file) {
      throw new AppError('VALIDATION_FAILED', '缺少 file 文件');
    }

    const buffer = await file.toBuffer();
    return this.calendarService.importCsv(buffer, { id: request.user.id });
  }

  @Get('lock-status/:month')
  @RequirePerm()
  getLockStatus(
    @Param('month', new ZodValidationPipe(MonthParamSchema))
    month: string,
  ) {
    return this.calendarService.getLockStatus(month);
  }
}
