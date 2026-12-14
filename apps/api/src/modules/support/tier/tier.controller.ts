import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import {
  LowSupportMonthQuerySchema,
  SupportConfirmSchema,
  SupportEvidenceSchema,
  SupportReopenSchema,
  SupportTierIdParamSchema,
  TierApproveSchema,
  TierEvaluateSchema,
} from './tier.dto';
import { TierService } from './tier.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type EvidenceBody = {
  root_cause: string;
  action: string;
  verification: string;
};
type ApproveBody = { approve: boolean; reason?: string };
type ReopenBody = { reason: string };
type EvaluateBody = { tier?: 'S1' | 'S2' | 'S2L' };

@Controller('support')
export class TierController {
  constructor(private readonly tierService: TierService) {}

  @Post(':id/tier/evaluate')
  @RequirePerm('support.evaluate')
  @HttpCode(200)
  evaluate(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(TierEvaluateSchema)) body: EvaluateBody = {},
    @Req() request: AuthedRequest,
  ) {
    return this.tierService.evaluate(request.user, id, body.tier);
  }

  @Post(':id/tier/approve')
  @RequirePerm('support.review')
  @HttpCode(200)
  approve(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(TierApproveSchema)) body: ApproveBody,
    @Req() request: AuthedRequest,
  ) {
    return this.tierService.approve(
      request.user,
      id,
      body.approve,
      body.reason,
    );
  }

  @Post(':id/evidence')
  @RequirePerm('support.claim')
  @HttpCode(200)
  evidence(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SupportEvidenceSchema)) body: EvidenceBody,
    @Req() request: AuthedRequest,
  ) {
    return this.tierService.submitEvidence(request.user, id, {
      rootCause: body.root_cause,
      action: body.action,
      verification: body.verification,
    });
  }

  @Post(':id/confirm')
  @RequirePerm('support.view')
  @HttpCode(200)
  confirm(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SupportConfirmSchema))
    body: { confirmed: boolean },
    @Req() request: AuthedRequest,
  ) {
    void body;
    return this.tierService.confirm(request.user, id);
  }

  @Post(':id/reopen')
  @RequirePerm('support.view')
  @HttpCode(200)
  reopen(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SupportReopenSchema)) body: ReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.tierService.reopen(request.user, id, body.reason);
  }

  @Post(':id/convert-to-project')
  @RequirePerm('support.evaluate')
  @HttpCode(200)
  convert(
    @Param('id', new ZodValidationPipe(SupportTierIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.tierService.convertToProject(request.user, id);
  }

  @Get('low-support-month')
  @RequirePerm('points.view')
  lowSupportMonth(
    @Query(new ZodValidationPipe(LowSupportMonthQuerySchema))
    query: { userId: number; month: string },
  ) {
    return this.tierService.lowSupportMonth(query.userId, query.month);
  }
}
