import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { InAppChannel } from './channels/in-app.channel';
import { WeComChannel } from './channels/wecom.channel';
import { NotificationRepository, type QuietHours } from './notification.repository';
import { DEFAULT_NOTIFICATION_TEMPLATES } from './notification.templates';
import type {
  NotificationEvent,
  NotificationSendStatus,
  NotificationTemplate,
} from './notification.types';

const QUIET_EXEMPT_EVENTS = new Set<NotificationEvent>([
  'p0p1.alert',
  'settlement.published',
  'appeal.result',
]);

const DEDUP_EVENTS = new Set<NotificationEvent>([
  'suggestion.reminder',
  'ai.suggestion.daily',
]);

const SHANGHAI_OFFSET_MINUTES = 8 * 60;

export interface NotificationListResult {
  items: Awaited<ReturnType<NotificationRepository['listByUser']>>['items'];
  page: number;
  pageSize: number;
  total: number;
}

@Injectable()
export class NotificationService {
  private readonly fallbackTemplates = new Map<NotificationEvent, NotificationTemplate>(
    DEFAULT_NOTIFICATION_TEMPLATES.map((template) => [template.event, template]),
  );

  constructor(
    private readonly repository: NotificationRepository,
    private readonly inAppChannel: InAppChannel,
    private readonly wecomChannel: WeComChannel,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async send(
    event: NotificationEvent,
    userId: number,
    vars: Record<string, unknown>,
  ): Promise<{ status: NotificationSendStatus }> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const template = await this.resolveTemplate(q, event);
      if (!template.enabled) {
        return { status: 'skipped' };
      }

      if (!QUIET_EXEMPT_EVENTS.has(event)) {
        const quietHours = await this.repository.findQuietHours(q, userId);
        if (quietHours && this.isInQuietHours(now, quietHours)) {
          return { status: 'skipped' };
        }
      }

      if (DEDUP_EVENTS.has(event)) {
        const recentlySent = await this.repository.findRecentByEvent(
          q,
          userId,
          event,
          now,
        );
        if (recentlySent) {
          return { status: 'skipped' };
        }
      }

      const title = this.render(template.title_tpl, vars);
      const body = this.render(template.body_tpl, vars);
      const link = typeof vars.link === 'string' ? vars.link : null;

      // 无论模板渠道如何，站内通知都必须写入。
      await this.inAppChannel.deliver(
        q,
        event,
        userId,
        { title, body, link },
        now,
      );

      if (this.hasWecom(template.channel)) {
        const wecomResult = await this.wecomChannel.send(event, userId, { title, body, link });
        if (wecomResult.status === 'disabled') {
          // 企微通道未启用，仅站内通知生效。
        }
      }

      return { status: 'sent' };
    });
  }

  async list(
    userId: number,
    page: number,
    pageSize: number,
  ): Promise<NotificationListResult> {
    return this.repository.listByUser(this.db, userId, page, pageSize);
  }

  async markRead(userId: number, id: number): Promise<void> {
    await this.db.tx(async (q) => {
      const affected = await this.repository.markRead(
        q,
        userId,
        id,
        this.clock.now(),
      );
      if (affected === 0) {
        throw new AppError('NOT_FOUND');
      }
    });
  }

  async markAllRead(userId: number): Promise<void> {
    await this.db.tx(async (q) => {
      await this.repository.markAllRead(q, userId, this.clock.now());
    });
  }

  async unreadCount(userId: number): Promise<number> {
    return this.repository.countUnread(this.db, userId);
  }

  private async resolveTemplate(
    q: Queryable,
    event: NotificationEvent,
  ): Promise<NotificationTemplate> {
    const row = await this.repository.findTemplate(q, event);
    if (row) {
      return {
        event,
        title_tpl: row.titleTpl,
        body_tpl: row.bodyTpl,
        channel: row.channel === 'wecom' ? 'wecom' : 'in_app',
        enabled: row.enabled,
      };
    }

    const fallback = this.fallbackTemplates.get(event);
    if (!fallback) {
      throw new AppError('VALIDATION_FAILED', '未配置通知模板', { event });
    }

    return fallback;
  }

  private render(
    template: string,
    vars: Record<string, unknown>,
  ): string {
    return template.replace(/{{(\w+)}}/g, (match, key: string) => {
      const value = vars[key];
      return value === undefined || value === null ? match : String(value);
    });
  }

  private hasWecom(channel: string): boolean {
    return channel === 'wecom' || channel.split(',').includes('wecom');
  }

  private isInQuietHours(now: Date, quietHours: QuietHours): boolean {
    const startMinutes = this.parseMinutes(quietHours.start);
    const endMinutes = this.parseMinutes(quietHours.end);
    if (startMinutes === null || endMinutes === null) {
      return false;
    }

    const currentMinutes = this.currentShanghaiMinutes(now);

    if (startMinutes <= endMinutes) {
      return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    }

    return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
  }

  private parseMinutes(value: string): number | null {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (!match) {
      return null;
    }

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    return hour * 60 + minute;
  }

  private currentShanghaiMinutes(now: Date): number {
    const shiftedMinutes =
      Math.floor(now.getTime() / 60000) + SHANGHAI_OFFSET_MINUTES;
    return ((shiftedMinutes % 1440) + 1440) % 1440;
  }
}
