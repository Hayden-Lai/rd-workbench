import { get, post } from './client';

export type PlanStatus = 'draft' | 'confirmed' | 'locked';

export interface PlanLoad {
  capacity: number;
  plannedDays: number;
  loadRate: number;
}

export interface PlanTask {
  id: number;
  title: string;
  category: string;
  status: string;
  planDays: number;
}

export interface Plan {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: PlanLoad;
  tasks: PlanTask[];
}

interface PlanApiTask {
  id: number;
  title: string;
  category: string;
  status: string;
  plan_days: number;
}

interface PlanApiResponse {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: {
    standardCapacity: number;
    plannedDays: number;
    loadRatePercent: number;
  };
  tasks: PlanApiTask[];
}

function toPlan(response: PlanApiResponse): Plan {
  return {
    id: response.id,
    month: response.month,
    status: response.status,
    load: {
      capacity: response.load.standardCapacity,
      plannedDays: response.load.plannedDays,
      loadRate: response.load.loadRatePercent,
    },
    tasks: response.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      category: task.category,
      status: task.status,
      planDays: task.plan_days,
    })),
  };
}

export function getMyPlan(month: string): Promise<Plan> {
  return get<PlanApiResponse>('/plans/my', { query: { month } }).then(toPlan);
}

export function confirmPlan(month: string): Promise<unknown> {
  return post<unknown>('/plans/my/confirm', { body: { month } });
}

export function objectPlan(month: string, reason: string): Promise<unknown> {
  return post<unknown>('/plans/my/objection', {
    body: { month, scope: 'plan', reason },
  });
}

export interface TeamPlan {
  id: number;
  userId: number;
  userName: string;
  month: string;
  status: PlanStatus;
  plannedDays: number;
  loadRatePercent: number;
}

interface TeamPlanApiRow {
  id: number;
  user_id: number;
  user_name: string;
  month: string;
  status: PlanStatus;
  planned_days: number;
  load_rate_percent: number;
}

export async function getTeamPlans(month: string): Promise<TeamPlan[]> {
  const response = await get<{ items: TeamPlanApiRow[] }>('/plans/team', {
    query: { month },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    month: row.month,
    status: row.status,
    plannedDays: Number(row.planned_days ?? 0),
    loadRatePercent: Number(row.load_rate_percent ?? 0),
  }));
}

export interface TeamPlanTask {
  id: number;
  taskNo: string;
  title: string;
  ownerName: string;
  status: string;
  planDays: number;
  dueDate: string;
}

interface TeamTaskApiRow {
  id: number;
  task_no: string;
  title: string;
  owner_name: string;
  status: string;
  plan_days: number;
  due_date: string;
}

export async function getPlanTasks(month: string): Promise<TeamPlanTask[]> {
  const response = await get<{ items: TeamTaskApiRow[] }>('/tasks', {
    query: { month, page: 1, pageSize: 100, sort: 'due_date' },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    ownerName: row.owner_name,
    status: row.status,
    planDays: Number(row.plan_days),
    dueDate: row.due_date,
  }));
}

export function lockPlan(planId: number): Promise<unknown> {
  return post<unknown>(`/plans/team/${planId}/lock`);
}

export interface PlanIssue {
  code: string;
  severity: string;
  message: string;
}

export async function validatePlan(planId: number): Promise<{
  hardBlocks: PlanIssue[];
  warnings: PlanIssue[];
  infos: PlanIssue[];
}> {
  return get(`/plans/team/${planId}/validate`);
}
