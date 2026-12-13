import { get } from './client';

export interface DashboardMetric {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  trend?: 'up' | 'down' | 'flat';
}

export interface TaskSummary {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  ownerName: string;
}

export interface DashboardData {
  metrics: DashboardMetric[];
  tasks: TaskSummary[];
}

const METRIC_LABELS: Record<string, string> = {
  monthTasks: '本月任务',
  completed: '本月完成',
  points: '本月积分',
  pendingAcceptance: '待验收',
  teamTasks: '团队任务',
  completionRate: '完成率',
  teamPoints: '团队积分',
  companyTasks: '全公司任务',
  companyPoints: '全公司积分',
  supportTickets: '我的支持单',
  pendingConfirm: '待确认',
  contentDemands: '我的内容需求',
  pendingProcess: '待处理',
};

const UNITS: Record<string, string> = {
  points: '分',
  teamPoints: '分',
  companyPoints: '分',
  completionRate: '%',
};

interface MetricsResponse {
  role: string;
  cards: Record<string, number | string>;
}

interface TasksResponse {
  items: Array<{
    id: number;
    task_no: string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    owner_name: string;
  }>;
  page: number;
  pageSize: number;
  total: number;
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getDashboard(month?: string): Promise<DashboardData> {
  const targetMonth = month ?? currentMonth();
  const [metrics, tasks] = await Promise.all([
    get<MetricsResponse>('/dashboard/metrics', { query: { month: targetMonth } }),
    get<TasksResponse>('/dashboard/tasks', {
      query: { month: targetMonth, page: 1, pageSize: 8 },
    }),
  ]);

  return {
    metrics: Object.entries(metrics.cards).map(([key, value]) => ({
      key,
      label: METRIC_LABELS[key] ?? key,
      value,
      ...(UNITS[key] ? { unit: UNITS[key] } : {}),
    })),
    tasks: tasks.items.map((item) => ({
      id: item.id,
      taskNo: item.task_no,
      title: item.title,
      status: item.status,
      priority: item.priority,
      dueDate: item.due_date,
      ownerName: item.owner_name,
    })),
  };
}

export interface TeamLoad {
  userId: number;
  userName: string;
  orgUnit: string;
  capacity: number;
  plannedDays: number;
  loadRate: number;
  wipCount: number;
  overdueCount: number;
}

interface TeamLoadApiRow {
  user_id: number;
  user_name: string;
  org_unit: string;
  capacity: number;
  planned_days: number;
  load_rate: number;
  wip_count: number;
  overdue_count: number;
}

export async function getTeamLoad(month?: string): Promise<TeamLoad[]> {
  const rows = await get<TeamLoadApiRow[]>('/dashboard/team-load', {
    query: { month: month ?? currentMonth() },
  });
  return rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    orgUnit: row.org_unit,
    capacity: row.capacity,
    plannedDays: row.planned_days,
    loadRate: row.load_rate,
    wipCount: row.wip_count,
    overdueCount: row.overdue_count,
  }));
}
