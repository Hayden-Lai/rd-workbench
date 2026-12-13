import { get } from './client';

export interface RealtimeScore {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  estimatedTotal: number;
}

export interface CrossMonthItem {
  taskNo: string;
  title: string;
  month: string;
  prepaidPoints: number;
  tailPoints: number;
  settled: boolean;
}

export interface MyPoints {
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
  aRate: number | null;
  aShare: number | null;
  feedback: string;
  planCaps: { a: number; b: number; c: number; d: number };
  realtime: RealtimeScore;
  kpiRaw?: number;
  kpiCapped?: number;
  kpiScore?: number;
  grade?: string;
  crossMonthItems?: CrossMonthItem[];
}

export interface MySettlementRow {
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

interface PointsSummaryResponse {
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aCompletionRate: number;
  aShare: number;
  feedback: string;
  planCaps: { a: number; b: number; c: number; d: number };
  realtime: Omit<RealtimeScore, 'estimatedTotal'>;
  kpi?: { raw: number; capped: number; score: number } | null;
  crossMonthItems?: CrossMonthItem[];
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getMyPoints(month?: string): Promise<MyPoints> {
  const response = await get<PointsSummaryResponse>('/points/summary', {
    query: { month: month ?? currentMonth() },
  });
  const realtime = response.realtime;
  return {
    a: response.aPoints,
    b: response.bPoints,
    c: response.cPoints,
    d: response.dPoints,
    total: response.totalPoints,
    aRate: response.aCompletionRate,
    aShare: response.aShare,
    feedback: response.feedback,
    planCaps: response.planCaps,
    realtime: {
      ...realtime,
      estimatedTotal:
        realtime.settled +
        realtime.confirmed +
        realtime.pending +
        realtime.estimatedMax,
    },
    ...(response.kpi
      ? {
          kpiRaw: response.kpi.raw,
          kpiCapped: response.kpi.capped,
          kpiScore: response.kpi.score,
        }
      : {}),
    crossMonthItems: response.crossMonthItems ?? [],
  };
}

interface SettlementRowApi {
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

export async function getMySettlement(
  month: string,
): Promise<MySettlementRow | null> {
  try {
    const row = await get<SettlementRowApi | null>('/settlement/me', {
      query: { month },
    });
    if (!row) return null;
    return {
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
  } catch {
    return null;
  }
}
