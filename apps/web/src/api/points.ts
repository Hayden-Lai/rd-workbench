import { get } from './client';

export interface RealtimeScore {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  estimatedTotal: number;
}

export interface MyPoints {
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
  aRate: number;
  aShare: number;
  feedback: string;
  realtime: RealtimeScore;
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
  realtime: Omit<RealtimeScore, 'estimatedTotal'>;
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
    realtime: {
      ...realtime,
      estimatedTotal:
        realtime.settled +
        realtime.confirmed +
        realtime.pending +
        realtime.estimatedMax,
    },
  };
}
