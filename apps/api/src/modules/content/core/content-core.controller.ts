import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import {
  ContentIdParamSchema,
  ContentListQuerySchema,
  CreateContentDemandSchema,
  ReviewContentDemandSchema,
  UpdateContentDemandSchema,
  type CreateContentDemandDto,
  type UpdateContentDemandDto,
} from './content-core.dto';
import { ContentCoreService } from './content-core.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type ListQuery = {
  page: number;
  pageSize: number;
  status?: string;
  kind?: string;
  submitter?: number;
};

@Controller('content')
export class ContentCoreController {
  constructor(private readonly service: ContentCoreService) {}

  @Post()
  @RequirePerm('content.request.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateContentDemandSchema))
    body: CreateContentDemandDto,
    @Req() request: AuthedRequest,
  ) {
    return this.service.create(request.user, body);
  }

  @Get()
  @RequirePerm('content.request.view')
  list(
    @Query(new ZodValidationPipe(ContentListQuerySchema)) query: ListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.service.list(request.user, query);
  }

  @Get(':id')
  @RequirePerm('content.request.view')
  get(
    @Param('id', new ZodValidationPipe(ContentIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.get(request.user, id);
  }

  @Patch(':id')
  @RequirePerm('content.request.create')
  update(
    @Param('id', new ZodValidationPipe(ContentIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(UpdateContentDemandSchema))
    body: UpdateContentDemandDto,
    @Req() request: AuthedRequest,
  ) {
    return this.service.update(request.user, id, body);
  }

  @Delete(':id')
  @RequirePerm('content.request.delete')
  @HttpCode(204)
  remove(
    @Param('id', new ZodValidationPipe(ContentIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.remove(request.user, id);
  }

  @Post(':id/withdraw')
  @RequirePerm('content.request.create')
  @HttpCode(200)
  withdraw(
    @Param('id', new ZodValidationPipe(ContentIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.withdraw(request.user, id);
  }

  @Post(':id/review')
  @RequirePerm('content.request.review')
  @HttpCode(200)
  review(
    @Param('id', new ZodValidationPipe(ContentIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ReviewContentDemandSchema))
    body: { result: 'approve' | 'reject'; reason: string },
    @Req() request: AuthedRequest,
  ) {
    return this.service.review(request.user, id, body);
  }
}
