export type PeriodStage =
  | 'plan_confirm'
  | 'plan_lock'
  | 'evidence_due'
  | 'acceptance_due'
  | 'settlement_due'
  | 'appeal_due';

export interface PeriodTimeline {
  month: string;
  stages: Record<PeriodStage, string>;
  currentStage: PeriodStage | null;
  isLocked: boolean;
}

export interface PeriodCurrentResponse {
  month: string;
  currentStage: PeriodStage | null;
  timeline: PeriodTimeline;
  now: string;
}
