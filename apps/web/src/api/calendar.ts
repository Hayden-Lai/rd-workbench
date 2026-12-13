import { get, postForm, put } from './client';

export type CalendarKind = 'work' | 'rest' | 'adjust_work';

export interface CalendarDay {
  day: string;
  kind: CalendarKind;
  note?: string | null;
}

export interface CalendarMonth {
  month: string;
  days: CalendarDay[];
}

export interface CalendarCsvImportResult {
  imported: number;
  errors: Array<{ line: number; message: string }>;
}

interface CalendarMonthApiResponse {
  items: CalendarDay[];
  page: number;
  pageSize: number;
  total: number;
}

export async function getCalendarMonth(month: string): Promise<CalendarMonth> {
  const response = await get<CalendarMonthApiResponse>(
    `/calendar/months/${encodeURIComponent(month)}`,
  );
  return { month, days: response.items ?? [] };
}

export function updateCalendarDay(
  day: string,
  kind: CalendarKind,
  note?: string,
): Promise<CalendarDay> {
  return put<CalendarDay>(`/calendar/days/${encodeURIComponent(day)}`, {
    body: { kind, ...(note ? { note } : {}) },
  });
}

export async function importCalendarCsv(
  file: File,
): Promise<CalendarCsvImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await postForm<{ imported: number }>(
    '/calendar/import',
    formData,
  );
  return { imported: response.imported, errors: [] };
}
