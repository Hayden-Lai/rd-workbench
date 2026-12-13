export type DashboardRole = 'engineer' | 'group_leader' | 'manager' | 'boss' | 'sales_ops';

export interface MetricCard {
  [key: string]: number | string;
}

export interface DashboardMetrics {
  role: DashboardRole;
  cards: MetricCard;
}

export interface TaskSummary {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  due_date: string;
  owner_id: number;
  owner_name: string;
  progress: number;
  category: string;
}

export interface TeamLoadRow {
  user_id: number;
  user_name: string;
  org_unit: string;
  capacity: number;
  planned_days: number;
  load_rate: number;
  wip_count: number;
  overdue_count: number;
}
