import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';

import { Public } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { InitEndpointGuard } from './init-endpoint.guard';
import { InitService, type CreatedBoss } from './init.service';

const WRITE_HEADER_MESSAGE = '缺少 X-Requested-With 请求头';

const CreateBossDtoSchema = z.object({
  username: z.string().min(1).max(64),
  password: z
    .string()
    .min(8)
    .max(256)
    .regex(/[A-Za-z]/, '密码必须包含字母')
    .regex(/\d/, '密码必须包含数字'),
  displayName: z.string().min(1).max(64),
});

type CreateBossDto = z.infer<typeof CreateBossDtoSchema>;

@Controller('init')
export class InitController {
  constructor(private readonly initService: InitService) {}

  @Public()
  @UseGuards(InitEndpointGuard)
  @Get('status')
  async status(): Promise<{
    initialized: boolean;
    baseline?: { version: string; appliedAt: string };
  }> {
    return this.initService.getStatus();
  }

  @Public()
  @UseGuards(InitEndpointGuard)
  @Post('seed')
  @HttpCode(204)
  async seed(@Req() request: FastifyRequest): Promise<void> {
    this.assertWriteRequest(request);
    await this.initService.seedInit();
  }

  @Public()
  @UseGuards(InitEndpointGuard)
  @Post('create-boss')
  @HttpCode(201)
  async createBoss(
    @Req() request: FastifyRequest,
    @Body(new ZodValidationPipe(CreateBossDtoSchema)) body: CreateBossDto,
  ): Promise<CreatedBoss> {
    this.assertWriteRequest(request);
    return this.initService.createBoss(body.username, body.password, body.displayName);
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
