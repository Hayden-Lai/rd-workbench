/**
 * 积分聚合（TK-21），规则依据 docs/requirements.md：
 * - R-A-02：A 完成率 = A 实得 ÷ max(A 计划分, A 目标)；A 占比 = A 实得 ÷ 个人总分；
 *   A 计划分 < A 目标 80% 提示「计划不足」。
 * - R-B-04：B 最低 5；低支持月（经理确认）B 按 5 计。
 * - R-POINT-01：两档反馈。关注 = A 完成率<60% 或 A 占比<50% 或 B<5 或 C 个人<4
 *   或 D=0 或同类问题当月≥2 次；否则正常。「异常」档本期不生成。
 * - R-XM-04：月度总分最低 0。
 */
export type FeedbackLevel = 'normal' | 'attention';

export type AttentionReason =
  | 'A_RATE_LOW'
  | 'A_SHARE_LOW'
  | 'B_BELOW_MIN'
  | 'C_PERSONAL_BELOW_MIN'
  | 'D_ZERO'
  | 'REPEAT_ISSUE';

export interface PointsInput {
  A: number;
  B: number;
  C: number;
  D: number;
  APlan: number;
  ATarget: number;
  /** C 个人分；缺省时取 C */
  CPersonal?: number;
  /** 经理已确认的低支持月 */
  lowSupportMonth?: boolean;
  /** 同类问题当月出现次数 */
  repeatIssueCount?: number;
}

export interface PointsResult {
  total: number;
  /** 实际计入的 B（低支持月按 5） */
  effectiveB: number;
  /** 百分比，1 位小数 */
  aRate: number;
  aShare: number;
  feedback: FeedbackLevel;
  reasons: AttentionReason[];
  planTooLow: boolean;
  /** 预计 A 完成率 = A 计划分 ÷ A 目标，封顶 100% */
  estimatedARate: number;
}

export const POINT_THRESHOLDS = {
  aRateMin: 60,
  aShareMin: 50,
  bMin: 5,
  cPersonalMin: 4,
  planRatioMin: 0.8,
  repeatIssueMax: 2,
} as const;

const round1 = (x: number): number => Math.round(x * 10) / 10;
const pct = (num: number, den: number): number => (den > 0 ? round1((num / den) * 100) : 0);

export function aggregatePoints(input: PointsInput): PointsResult {
  const t = POINT_THRESHOLDS;
  const effectiveB = input.lowSupportMonth && input.B < t.bMin ? t.bMin : input.B;
  const total = Math.max(0, input.A + effectiveB + input.C + input.D);
  const aRate = pct(input.A, Math.max(input.APlan, input.ATarget));
  const aShare = pct(input.A, total);
  const cPersonal = input.CPersonal ?? input.C;

  const reasons: AttentionReason[] = [];
  if (aRate < t.aRateMin) reasons.push('A_RATE_LOW');
  if (aShare < t.aShareMin) reasons.push('A_SHARE_LOW');
  if (effectiveB < t.bMin) reasons.push('B_BELOW_MIN');
  if (cPersonal < t.cPersonalMin) reasons.push('C_PERSONAL_BELOW_MIN');
  if (input.D === 0) reasons.push('D_ZERO');
  if ((input.repeatIssueCount ?? 0) >= t.repeatIssueMax) reasons.push('REPEAT_ISSUE');

  return {
    total,
    effectiveB,
    aRate,
    aShare,
    feedback: reasons.length > 0 ? 'attention' : 'normal',
    reasons,
    planTooLow: input.APlan < input.ATarget * t.planRatioMin,
    estimatedARate: Math.min(100, pct(input.APlan, input.ATarget)),
  };
}
