import {
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { Public, RequirePerm } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import { InitEndpointGuard } from './init-endpoint.guard';
import { InitService } from './init.service';

const WRITE_HEADER_MESSAGE = '缺少 X-Requested-With 请求头';

@Controller('init')
export class InitController {
  constructor(private readonly initService: InitService) {}

  @Public()
  @UseGuards(InitEndpointGuard)
  @Get('status')
  async status(): Promise<{
    initialized: boolean;
    hint?: string;
    baseline?: { version: string; appliedAt: string };
  }> {
    return this.initService.getStatus();
  }

  @RequirePerm('config.admin')
  @Post('seed')
  @HttpCode(204)
  async seed(@Req() request: FastifyRequest): Promise<void> {
    this.assertWriteRequest(request);
    await this.initService.seedInit();
  }

  @Public()
  @UseGuards(InitEndpointGuard)
  @Post('seed-demo')
  @HttpCode(204)
  async seedDemo(@Req() request: FastifyRequest): Promise<void> {
    this.assertWriteRequest(request);
    await this.initService.seedDemo();
  }

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    if (requestedWith !== 'rdw') {
      throw new AppError('VALIDATION_FAILED', WRITE_HEADER_MESSAGE);
    }
  }
}
