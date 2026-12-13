import { get, post, put } from './client';

export interface Evidence {
  id: string;
  taskId: string;
  version: number;
  text: string;
  links: string[];
  attachmentIds: string[];
  submittedAt: string;
  isLate: boolean;
}

interface EvidenceApiRow {
  id: number;
  task_id: number;
  version: number;
  text: string;
  links: string[];
  attachment_ids: string[];
  submitted_at: string;
  is_late: boolean;
}

function toEvidence(row: EvidenceApiRow): Evidence {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    version: row.version,
    text: row.text,
    links: row.links ?? [],
    attachmentIds: (row.attachment_ids ?? []).map(String),
    submittedAt: row.submitted_at,
    isLate: row.is_late,
  };
}

export function submitEvidence(
  taskId: string,
  payload: { text: string; links?: string[]; attachmentIds?: string[] },
): Promise<Evidence> {
  return post<EvidenceApiRow>(`/tasks/${encodeURIComponent(taskId)}/evidence`, {
    body: payload,
  }).then(toEvidence);
}

export async function getEvidence(taskId: string): Promise<Evidence[]> {
  const response = await get<{ items: EvidenceApiRow[] }>(
    `/tasks/${encodeURIComponent(taskId)}/evidence`,
  );
  return (response.items ?? []).map(toEvidence);
}

export function updateEvidence(
  taskId: string,
  evidenceId: string,
  payload: { text: string; links?: string[]; attachmentIds?: string[] },
): Promise<Evidence> {
  return put<EvidenceApiRow>(
    `/tasks/${encodeURIComponent(taskId)}/evidence/${encodeURIComponent(evidenceId)}`,
    { body: payload },
  ).then(toEvidence);
}
