import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { NotificationService } from './notification.service';

const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const IdParamSchema = z.coerce.number().int().positive();

type RequestWithUser = FastifyRequest & {
  user?: { id: number };
};

@RequirePerm('notification.view')
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  async list(
    @Req() req: RequestWithUser,
    @Query() query: Record<string, unknown>,
  ) {
    const userId = this.requireUserId(req);
    const parsed = ListQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '请求参数校验失败', parsed.error.issues);
    }

    return this.notificationService.list(userId, parsed.data.page, parsed.data.pageSize);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markRead(@Req() req: RequestWithUser, @Param('id') id: string): Promise<void> {
    const userId = this.requireUserId(req);
    const parsed = IdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '请求参数校验失败', parsed.error.issues);
    }

    await this.notificationService.markRead(userId, parsed.data);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAllRead(@Req() req: RequestWithUser): Promise<void> {
    const userId = this.requireUserId(req);
    await this.notificationService.markAllRead(userId);
  }

  @Get('unread-count')
  async unreadCount(@Req() req: RequestWithUser): Promise<{ count: number }> {
    const userId = this.requireUserId(req);
    return { count: await this.notificationService.unreadCount(userId) };
  }

  private requireUserId(req: RequestWithUser): number {
    const userId = req.user?.id;
    if (userId === undefined) {
      throw new AppError('AUTH_UNAUTHENTICATED');
    }
    return userId;
  }
}
