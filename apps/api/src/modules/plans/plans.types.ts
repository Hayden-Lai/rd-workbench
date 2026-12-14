export interface PlanTaskRow {
  id: number;
  title: string;
  category: string;
  priority: string;
  status: string;
  plan_days: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
}

export interface PlanRecord {
  id: number;
  user_id: number;
  period_id: number;
  month: string;
  status: 'draft' | 'confirmed' | 'locked';
  confirmed_at: Date | null;
  locked_at: Date | null;
  locked_by: number | null;
  auto_locked: boolean;
  planned_days?: number;
}

export type PlanDetailRecord = Omit<PlanRecord, 'id'> & {
  id: number | null;
};

export interface PlanLoad {
  workdays: number;
  standardCapacity: number;
  plannedDays: number;
  loadRatePercent: number;
}

export interface PlanIssueView {
  code: string;
  severity: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PlanValidationView {
  hardBlocks: PlanIssueView[];
  warnings: PlanIssueView[];
  infos: PlanIssueView[];
}

export interface PlanDetail extends PlanDetailRecord {
  tasks: PlanTaskRow[];
  load: PlanLoad;
  validation: PlanValidationView;
}

export interface ObjectionRecord {
  id: number;
  plan_id: number;
  scope: string;
  reason: string;
  resolution: string | null;
  resolved_by: number | null;
  created_at: Date;
}

export interface TeamPlanRow extends PlanRecord {
  user_name: string;
}
