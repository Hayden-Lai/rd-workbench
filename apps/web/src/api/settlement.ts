import { get, post } from './client';

export type SettlementStatus = 'draft' | 'published';

export interface SettlementBatch {
  id: number;
  periodId: number;
  status: SettlementStatus;
  version: number;
  publishedBy: number | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface SettlementRow {
  id: number;
  batchId: number;
  userId: number;
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aRate: number;
  aShare: number;
  feedback: string;
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  ruleVersionNo: string;
}

interface BatchApiRow {
  id: number;
  period_id: number;
  status: SettlementStatus;
  version: number;
  published_by: number | null;
  published_at: string | null;
  created_at: string;
}

interface RowApiRow {
  id: number;
  batch_id: number;
  user_id: number;
  a_points: number;
  b_points: number;
  c_points: number;
  d_points: number;
  total_points: number;
  a_rate: number;
  a_share: number;
  feedback: string;
  kpi_raw: number;
  kpi_capped: number;
  kpi_score: number;
  rule_version_no: string;
}

function toBatch(row: BatchApiRow): SettlementBatch {
  return {
    id: row.id,
    periodId: row.period_id,
    status: row.status,
    version: row.version,
    publishedBy: row.published_by,
    publishedAt: row.published_at,
    createdAt: row.created_at,
  };
}

function toRow(row: RowApiRow): SettlementRow {
  return {
    id: row.id,
    batchId: row.batch_id,
    userId: row.user_id,
    aPoints: Number(row.a_points),
    bPoints: Number(row.b_points),
    cPoints: Number(row.c_points),
    dPoints: Number(row.d_points),
    totalPoints: Number(row.total_points),
    aRate: Number(row.a_rate),
    aShare: Number(row.a_share),
    feedback: row.feedback,
    kpiRaw: Number(row.kpi_raw),
    kpiCapped: Number(row.kpi_capped),
    kpiScore: Number(row.kpi_score),
    ruleVersionNo: row.rule_version_no,
  };
}

export async function getSettlement(periodId: string): Promise<{
  batch: SettlementBatch;
  rows: SettlementRow[];
}> {
  const response = await get<{ batch: BatchApiRow; rows: RowApiRow[] }>(
    `/settlement/${encodeURIComponent(periodId)}`,
  );
  return {
    batch: toBatch(response.batch),
    rows: (response.rows ?? []).map(toRow),
  };
}

export function generateDraft(periodId: string): Promise<unknown> {
  return post('/settlement/draft', { body: { periodId } });
}

export async function checkSettlement(periodId: string): Promise<{
  blocked: boolean;
  reason?: string;
  unacceptedCount?: number;
}> {
  return get('/settlement/check', { query: { periodId } });
}

export function publishSettlement(periodId: string): Promise<unknown> {
  return post('/settlement/publish', { body: { periodId } });
}

export function createNewVersion(periodId: string): Promise<unknown> {
  return post('/settlement/new-version', { body: { periodId } });
}
