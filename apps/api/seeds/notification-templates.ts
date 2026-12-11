/**
 * 通知模板种子数据。
 * 覆盖 requirements R-NOTIFY-01 全部事件。
 * 纯数据常量，无副作用。
 */
export interface NotificationTemplateSeed {
  event: string;
  titleTpl: string;
  bodyTpl: string;
  channel: 'in_app' | 'wecom';
  enabled: boolean;
}

export const notificationTemplates: NotificationTemplateSeed[] = [
  {
    event: 'plan.confirm_remind',
    titleTpl: '计划待确认提醒',
    bodyTpl: '{{month}} 月度计划尚未确认，请于 {{deadline}} 前完成确认。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'plan.lock_timeout',
    titleTpl: '计划锁定超时',
    bodyTpl: '{{month}} 月度计划已超过锁定时间，系统已自动锁定，请知悉。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'plan.objection',
    titleTpl: '计划异议通知',
    bodyTpl: '{{month}} 月度计划收到异议：{{reason}}，请及时处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'task.assigned',
    titleTpl: '新任务分配',
    bodyTpl: '您有新任务「{{taskTitle}}」，截止日期 {{dueDate}}，请及时查看。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'task.due_soon',
    titleTpl: '任务即将到期',
    bodyTpl: '任务「{{taskTitle}}」将于 {{dueDate}} 到期，请合理安排进度。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'task.overdue',
    titleTpl: '任务已逾期',
    bodyTpl: '任务「{{taskTitle}}」已于 {{dueDate}} 逾期，请尽快处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'task.blocked',
    titleTpl: '任务被阻塞',
    bodyTpl: '任务「{{taskTitle}}」被标记为阻塞，阻塞原因：{{reason}}。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'evidence.deadline_3d',
    titleTpl: '证据提交截止提醒',
    bodyTpl: '任务「{{taskTitle}}」的证据提交截止时间为 {{deadline}}，剩余 3 天。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'evidence.deadline_1d',
    titleTpl: '证据提交紧急提醒',
    bodyTpl: '任务「{{taskTitle}}」的证据提交截止时间为 {{deadline}}，仅剩 1 天，请尽快提交。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'evidence.submitted',
    titleTpl: '证据已提交',
    bodyTpl: '任务「{{taskTitle}}」的证据已提交，等待验收。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'acceptance.pending',
    titleTpl: '待验收提醒',
    bodyTpl: '任务「{{taskTitle}}」已提交验收，请及时处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'acceptance.passed',
    titleTpl: '验收通过',
    bodyTpl: '任务「{{taskTitle}}」验收通过，恭喜！',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'acceptance.rejected',
    titleTpl: '验收驳回',
    bodyTpl: '任务「{{taskTitle}}」验收被驳回，原因：{{reason}}，请修改后重新提交。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'acceptance.auto_pass',
    titleTpl: '验收自动通过',
    bodyTpl: '任务「{{taskTitle}}」超过验收时限，已自动通过验收。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'cycle_change.requested',
    titleTpl: '周期变更申请',
    bodyTpl: '任务「{{taskTitle}}」提交了周期变更申请，请审批。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'cycle_change.approved',
    titleTpl: '周期变更已批准',
    bodyTpl: '任务「{{taskTitle}}」的周期变更申请已批准。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'cycle_change.rejected',
    titleTpl: '周期变更被驳回',
    bodyTpl: '任务「{{taskTitle}}」的周期变更申请被驳回，原因：{{reason}}。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'cycle_change.timeout',
    titleTpl: '周期变更审批超时',
    bodyTpl: '任务「{{taskTitle}}」的周期变更申请超过审批时限，已自动处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'settlement.published',
    titleTpl: '结算已发布',
    bodyTpl: '{{month}} 月度结算已发布，请查看积分明细。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'settlement.overdue',
    titleTpl: '结算逾期提醒',
    bodyTpl: '{{month}} 月度结算尚未完成，已逾期，请尽快处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'appeal.submitted',
    titleTpl: '申诉已提交',
    bodyTpl: '{{month}} 月度结算申诉已提交，请等待处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'appeal.resolved',
    titleTpl: '申诉已处理',
    bodyTpl: '您的 {{month}} 月度结算申诉已处理，结果：{{result}}。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'support.confirm_remind',
    titleTpl: '支持确认提醒',
    bodyTpl: '支持任务「{{taskTitle}}」待确认，请及时处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'content.review_remind',
    titleTpl: '内容审核提醒',
    bodyTpl: '内容「{{contentTitle}}」待审核，请及时处理。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'content.claim',
    titleTpl: '内容认领通知',
    bodyTpl: '内容「{{contentTitle}}」已被 {{userName}} 认领。',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'suggestion.daily',
    titleTpl: '每日建议',
    bodyTpl: '今日建议：{{suggestion}}',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'digest.weekly',
    titleTpl: '每周摘要',
    bodyTpl: '本周摘要：{{digest}}',
    channel: 'in_app',
    enabled: true,
  },
  {
    event: 'cd.reminder',
    titleTpl: '周期变更提醒',
    bodyTpl: '任务「{{taskTitle}}」存在待处理的周期变更，请关注。',
    channel: 'in_app',
    enabled: true,
  },
];
