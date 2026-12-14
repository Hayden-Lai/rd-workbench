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
import { z } from 'zod';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { ContentFlowService } from './content-flow.service';

const IdParamSchema = z.coerce.number().int().positive();
const AssignSchema = z.object({
  assigneeId: z.coerce.number().int().positive(),
});
const SubmitSchema = z.object({
  evidence: z.string().max(2000).optional(),
});

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('content')
export class ContentFlowController {
  constructor(private readonly service: ContentFlowService) {}

  @Get('overdue/review')
  @RequirePerm('content.request.review')
  overdueReview(@Req() request: AuthedRequest) {
    return this.service.overdueForReview(request.user);
  }

  @Get('overdue/upgrade')
  @RequirePerm('content.request.review')
  overdueUpgrade(@Req() request: AuthedRequest) {
    return this.service.overdueForUpgrade(request.user);
  }

  @Post(':id/claim')
  @RequirePerm('content.request.claim')
  @HttpCode(200)
  claim(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.claim(request.user, id);
  }

  @Post(':id/assign')
  @RequirePerm('content.request.assign')
  @HttpCode(200)
  assign(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AssignSchema)) body: { assigneeId: number },
    @Req() request: AuthedRequest,
  ) {
    return this.service.assign(request.user, id, body.assigneeId);
  }

  @Post(':id/start')
  @RequirePerm('content.request.claim')
  @HttpCode(200)
  start(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.start(request.user, id);
  }

  @Post(':id/submit')
  @RequirePerm('content.request.claim')
  @HttpCode(200)
  submit(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SubmitSchema)) body: { evidence?: string },
    @Req() request: AuthedRequest,
  ) {
    return this.service.submitForReview(request.user, id, body.evidence);
  }

  @Post(':id/publish')
  @RequirePerm('content.request.claim')
  @HttpCode(200)
  publish(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.publish(request.user, id);
  }

  @Post(':id/confirm')
  @RequirePerm('content.request.view')
  @HttpCode(200)
  confirm(
    @Param('id', new ZodValidationPipe(IdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.service.confirm(request.user, id);
  }
}
