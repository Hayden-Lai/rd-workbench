export const NOTIFICATION_EVENTS = [
  'task.assigned',
  'evidence.submitted',
  'acceptance.result',
  'sla.due',
  'plan.changed',
  'settlement.published',
  'weekly.digest',
  'suggestion.reminder',
  'ticket.escalated',
  'evidence.deadline',
  'cycle.change.pending',
  'cycle.change.result',
  'cycle.change.timeout',
  'appeal.adjust',
  'appeal.result',
  'score.adjusted',
  'p0p1.alert',
  'anomaly.digest',
  'ai.suggestion.daily',
  'ai.suggestion.failed',
  'cd.reminder',
  'content.reviewed',
] as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export type NotificationTemplateChannel = 'in_app' | 'wecom';

export interface NotificationTemplate {
  event: NotificationEvent;
  title_tpl: string;
  body_tpl: string;
  channel: NotificationTemplateChannel;
  enabled: boolean;
}

export type NotificationSendStatus = 'sent' | 'disabled' | 'skipped';

export interface NotificationChannel {
  send(
    event: NotificationEvent,
    userId: number,
    vars: Record<string, unknown>,
  ): Promise<{ status: NotificationSendStatus }>;
}
