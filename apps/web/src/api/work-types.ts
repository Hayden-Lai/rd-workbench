import { get } from './client';

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

export interface WorkType {
  id: number;
  code: string;
  name: string;
  category: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
  dodTemplate: DodTemplateItem[];
}

interface WorkTypeApiRow {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
  dod_template?: Array<{
    deliverable?: string;
    criteria?: string;
    evidence_req?: string;
    evidenceReq?: string;
  }>;
}

interface WorkTypeListResponse {
  items: WorkTypeApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

function toWorkType(row: WorkTypeApiRow): WorkType {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    fixedPoints: row.fixed_points,
    defaultDays: row.default_days,
    acceptMode: row.accept_mode,
    dodTemplate: (row.dod_template ?? []).map((item) => ({
      deliverable: item.deliverable ?? '',
      criteria: item.criteria ?? '',
      evidenceReq: item.evidence_req ?? item.evidenceReq ?? '',
    })),
  };
}

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}
