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
  CreateSupportTicketSchema,
  SupportIdParamSchema,
  SupportListQuerySchema,
  SupportTransitionSchema,
  type CreateSupportTicketDto,
  type SupportTransitionDto,
} from './support.dto';
import { SupportService } from './support.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type ListQuery = { page: number; pageSize: number; status?: string };

@Controller('support/tickets')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post()
  @RequirePerm('support.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateSupportTicketSchema))
    body: CreateSupportTicketDto,
    @Req() request: AuthedRequest,
  ) {
    return this.supportService.createTicket(request.user, body);
  }

  @Get()
  @RequirePerm('support.view')
  list(
    @Query(new ZodValidationPipe(SupportListQuerySchema)) query: ListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.supportService.listTickets(request.user, query);
  }

  @Get(':id')
  @RequirePerm('support.view')
  get(
    @Param('id', new ZodValidationPipe(SupportIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.supportService.getTicket(request.user, id);
  }

  @Post(':id/transition')
  @RequirePerm('support.view')
  @HttpCode(200)
  transition(
    @Param('id', new ZodValidationPipe(SupportIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(SupportTransitionSchema))
    body: SupportTransitionDto,
    @Req() request: AuthedRequest,
  ) {
    return this.supportService.transition(request.user, id, body);
  }

  @Get(':id/events')
  @RequirePerm('support.view')
  events(
    @Param('id', new ZodValidationPipe(SupportIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.supportService.listEvents(request.user, id);
  }
}
