import { get, post } from './client';

export type SuggestionSource = 'rule' | 'ai';
export type SuggestionAction = 'goto' | 'later' | 'snooze_week' | 'ignore';
export type SuggestionPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface Suggestion {
  id: string;
  source: SuggestionSource;
  ruleCode: string;
  title: string;
  detail: string;
  confidence: number;
  priority: SuggestionPriority;
  expectedPoints: number;
  createdAt: string;
  link?: string;
}

interface SuggestionApiRow {
  id: string;
  source: 'rule' | 'ai';
  ruleCode: string;
  title: string;
  description?: string;
  detail?: string;
  confidence?: number;
  priority: number;
  expectedPoints: number;
  createdAt: string;
  link?: string;
}

function toPriority(priority: number): SuggestionPriority {
  if (priority >= 95) return 'P0';
  if (priority >= 85) return 'P1';
  if (priority >= 70) return 'P2';
  return 'P3';
}

export async function listSuggestions(): Promise<Suggestion[]> {
  const response = await get<{ items: SuggestionApiRow[] }>('/suggestions');
  return (response.items ?? []).map((row) => ({
    id: row.id,
    source: row.source,
    ruleCode: row.ruleCode,
    title: row.title,
    detail: row.detail ?? row.description ?? '',
    confidence: row.confidence ?? row.priority / 100,
    priority: toPriority(row.priority),
    expectedPoints: row.expectedPoints,
    createdAt: row.createdAt,
    ...(row.link ? { link: row.link } : {}),
  }));
}

export async function actOnSuggestion(
  id: string,
  action: SuggestionAction,
): Promise<void> {
  if (action === 'goto') {
    return;
  }
  const backendAction =
    action === 'snooze_week' ? 'week' : action;
  await post<void>(`/suggestions/${encodeURIComponent(id)}/dismiss`, {
    body: { action: backendAction },
  });
}
