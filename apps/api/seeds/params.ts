/**
 * 规则参数种子数据（requirements §5.2）。
 * 仅导出常量数组，不涉及数据库访问。
 */

export interface ParamSeed {
  key: string;
  value: unknown;
  effectiveMonth: string;
  description: string;
}

export const PARAM_SEEDS: ParamSeed[] = [
  {
    key: 'a_target',
    value: { engineer: 45, lead: 40, manager: 40, boss: 30 },
    effectiveMonth: '2026-12',
    description: 'A 类工作目标分（按角色）',
  },
  {
    key: 'b_target',
    value: { normal: 15, low_support: 5 },
    effectiveMonth: '2026-12',
    description: 'B 类工作目标分（普通/低支持）',
  },
  {
    key: 'c_target',
    value: { normal: 5, low_support: 4 },
    effectiveMonth: '2026-12',
    description: 'C 类工作目标分（普通/低支持）',
  },
  {
    key: 'd_target',
    value: 3,
    effectiveMonth: '2026-12',
    description: 'D 类工作目标分',
  },
  {
    key: 'sample_rate',
    value: 0.2,
    effectiveMonth: '2026-12',
    description: '抽检比例（20%）',
  },
  {
    key: 'cross_month_cap',
    value: 0.8,
    effectiveMonth: '2026-12',
    description: '跨月预分上限（80%）',
  },
  {
    key: 'buffer_rate',
    value: 0.1,
    effectiveMonth: '2026-12',
    description: '缓冲比例（10%）',
  },
  {
    key: 'cycle_change_max_count',
    value: 3,
    effectiveMonth: '2026-12',
    description: '周期变更最多次数',
  },
  {
    key: 'cycle_change_min_reason_chars',
    value: 20,
    effectiveMonth: '2026-12',
    description: '周期变更原因最少字数',
  },
  {
    key: 'cycle_change_max_extend_days',
    value: 5,
    effectiveMonth: '2026-12',
    description: '周期变更最多顺延工作日数',
  },
  {
    key: 'evidence_deadline_days',
    value: 3,
    effectiveMonth: '2026-12',
    description: '证据截止：锁定日后第 3 个工作日',
  },
  {
    key: 'acceptance_window_days',
    value: 5,
    effectiveMonth: '2026-12',
    description: '验收窗口：证据截止后 5 个工作日',
  },
  {
    key: 'settlement_publish_day',
    value: 5,
    effectiveMonth: '2026-12',
    description: '结算发布：次月第 5 个工作日',
  },
  {
    key: 'appeal_window_days',
    value: 3,
    effectiveMonth: '2026-12',
    description: '申诉窗口：发布后 3 个工作日',
  },
  {
    key: 'overdue_reminder_days',
    value: { evidence: [3, 1], cycle_change: 2, settlement: 5 },
    effectiveMonth: '2026-12',
    description: '超时提醒天数',
  },
];
