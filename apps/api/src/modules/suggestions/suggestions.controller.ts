import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { SuggestionsService } from './suggestions.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('suggestions')
@RequirePerm('suggestions.view')
export class SuggestionsController {
  constructor(private readonly suggestionsService: SuggestionsService) {}

  @Get()
  async list(
    @Query('month') month: string | undefined,
    @Req() request: AuthedRequest,
  ) {
    const effectiveMonth = month ?? new Date().toISOString().slice(0, 7);
    const items = await this.suggestionsService.getSuggestionsForUser(
      request.user.id,
      effectiveMonth,
    );
    return { items, page: 1, pageSize: 20, total: items.length };
  }

  @Post(':id/dismiss')
  async dismiss(
    @Param('id') id: string,
    @Body() body: { action?: 'later' | 'week' | 'ignore' },
    @Req() request: AuthedRequest,
  ) {
    return this.suggestionsService.dismiss(
      request.user.id,
      id,
      body.action ?? 'later',
    );
  }
}
