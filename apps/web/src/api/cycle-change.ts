import { get, post } from './client';

export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';

export interface CycleChangeRequest {
  id: string;
  taskId: string;
  reason: string;
  before: { startDate: string; dueDate: string; planDays: number };
  after: { startDate: string; dueDate: string; planDays: number };
  status: CycleChangeStatus;
  countNo: number;
  createdAt: string;
}

interface CycleChangeApiRow {
  id: number;
  task_id: number;
  reason: string;
  before: { startDate?: string; dueDate?: string; planDays?: number };
  after: { startDate?: string; dueDate?: string; planDays?: number };
  status: CycleChangeStatus;
  count_no: number;
  created_at: string;
}

function toRequest(row: CycleChangeApiRow): CycleChangeRequest {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    reason: row.reason,
    before: {
      startDate: row.before?.startDate ?? '',
      dueDate: row.before?.dueDate ?? '',
      planDays: Number(row.before?.planDays ?? 0),
    },
    after: {
      startDate: row.after?.startDate ?? '',
      dueDate: row.after?.dueDate ?? '',
      planDays: Number(row.after?.planDays ?? 0),
    },
    status: row.status,
    countNo: row.count_no,
    createdAt: row.created_at,
  };
}

export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}

export async function getCycleChangeRequests(
  taskId: string,
): Promise<CycleChangeRequest[]> {
  const response = await get<{ items: CycleChangeApiRow[] }>(
    '/cycle-change/requests',
    { query: { taskId, page: 1, pageSize: 50 } },
  );
  return (response.items ?? []).map(toRequest);
}

export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}
