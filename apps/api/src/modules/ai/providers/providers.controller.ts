import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import {
  CreateAiProviderDtoSchema,
  RotateKeyDtoSchema,
  UpdateAiProviderDtoSchema,
  type CreateAiProviderDto,
  type RotateKeyDto,
  type UpdateAiProviderDto,
} from './providers.dto';
import { ProvidersService } from './providers.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('非法服务商 ID');
  }
  return id;
}

@Controller('ai/providers')
@RequirePerm('settings.ai')
export class ProvidersController {
  constructor(private readonly service: ProvidersService) {}

  @Get()
  list() {
    return this.service.listProviders();
  }

  @Post()
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateAiProviderDtoSchema))
    body: CreateAiProviderDto,
    @Req() request: AuthedRequest,
  ) {
    return this.service.createProvider(body, request.user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateAiProviderDtoSchema))
    body: UpdateAiProviderDto,
    @Req() request: AuthedRequest,
  ) {
    return this.service.updateProvider(parseId(id), body, request.user);
  }

  @Post(':id/key')
  rotateKey(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(RotateKeyDtoSchema)) body: RotateKeyDto,
    @Req() request: AuthedRequest,
  ) {
    return this.service.rotateKey(parseId(id), body, request.user);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('id') id: string,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.service.deleteProvider(parseId(id), request.user);
  }

  @Post(':id/test')
  @HttpCode(200)
  test(
    @Param('id') id: string,
    @Req() request: AuthedRequest,
  ) {
    return this.service.testConnection(parseId(id), request.user);
  }
}
