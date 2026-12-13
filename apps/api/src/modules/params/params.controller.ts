import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import type { SafeUser } from '../auth/auth.types';
import { MonthSchema, UpdateParamsDtoSchema } from './params.dto';
import { ParamsService } from './params.service';

type AuthenticatedRequest = FastifyRequest & {
  user: SafeUser;
};

// params 契约把校验失败定义为 422（全局 VALIDATION_FAILED 默认 400）。
const PARAM_VALIDATION_STATUS = 422;

@Controller('params')
@RequirePerm('config.admin')
export class ParamsController {
  constructor(private readonly paramsService: ParamsService) {}

  @Get()
  async getParams(
    @Query('month') month?: string,
  ): Promise<Record<string, unknown>> {
    if (month === undefined || month.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', '月份参数不能为空', {
        field: 'month',
      }, PARAM_VALIDATION_STATUS);
    }

    const parsed = MonthSchema.safeParse(month);
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '月份参数不合法', {
        field: 'month',
      }, PARAM_VALIDATION_STATUS);
    }

    return this.paramsService.getParams(parsed.data);
  }

  @Put()
  async updateParams(
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ): Promise<{ versionNo: number; effectiveMonth: string }> {
    this.assertWriteRequest(request);

    const parsed = UpdateParamsDtoSchema.safeParse(body);
    if (!parsed.success) {
      const details = Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join('.') || 'params',
          issue.message,
        ]),
      );
      throw new AppError(
        'VALIDATION_FAILED',
        '参数校验失败',
        details,
        PARAM_VALIDATION_STATUS,
      );
    }

    return this.paramsService.updateParams(parsed.data, {
      id: request.user.id,
      username: request.user.username,
    });
  }

  @Get('history')
  async getHistory(
    @Query('key') key?: string,
  ): Promise<{
    items: Array<{
      effective_month: string;
      value: unknown;
      version_no: number | null;
      created_at: Date | string;
    }>;
  }> {
    if (!key || key.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', 'key 不能为空', {
        field: 'key',
      }, PARAM_VALIDATION_STATUS);
    }

    return this.paramsService.getParamHistory(key);
  }

  private assertWriteRequest(request: FastifyRequest): void {
    if (request.headers['x-requested-with'] !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '写操作缺少 X-Requested-With: rdw',
        { header: 'x-requested-with' },
        PARAM_VALIDATION_STATUS,
      );
    }
  }
}
