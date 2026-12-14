import { get, post } from '../../api/client';

export interface AcceptanceAttachment {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  downloadUrl: string;
}

export interface AcceptanceQueueItem {
  taskId: string;
  taskNo: string;
  title: string;
  ownerId: string;
  ownerName: string;
  category: string;
  workTypeCode: string;
  submittedAt: string | null;
  evidenceText: string;
  evidenceVersion: number;
  attachments: AcceptanceAttachment[];
  isSelfReview: boolean;
  sampled: boolean;
  dueAt: string;
}

interface QueueApiRow {
  task_id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  category: string;
  work_type_code: string;
  submitted_at: string | null;
  evidence_summary: string | null;
  is_sampled: boolean;
  due_date: string;
}

export async function getQueue(params: {
  page?: number;
  pageSize?: number;
  status?: string;
}): Promise<{
  items: AcceptanceQueueItem[];
  page: number;
  pageSize: number;
  total: number;
}> {
  const response = await get<{
    items: QueueApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/acceptance/queue', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      status: params.status ?? 'pending',
    },
  });
  return {
    items: (response.items ?? []).map((row) => ({
      taskId: String(row.task_id),
      taskNo: row.task_no,
      title: row.title,
      ownerId: String(row.owner_id),
      ownerName: row.owner_name,
      category: row.category,
      workTypeCode: row.work_type_code,
      submittedAt: row.submitted_at,
      evidenceText: row.evidence_summary ?? '',
      evidenceVersion: 0,
      attachments: [],
      isSelfReview: false,
      sampled: row.is_sampled,
      dueAt: row.due_date,
    })),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function batchPass(taskIds: string[]): Promise<{
  accepted: number;
  excludedSelf: number;
  excludedSelfTaskIds: string[];
}> {
  const response = await post<{ processed: number; excluded: number }>(
    '/acceptance/batch-accept',
    { body: { taskIds } },
  );
  return {
    accepted: response.processed,
    excludedSelf: response.excluded,
    excludedSelfTaskIds: [],
  };
}

export function passTask(taskId: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/accept`, {
    body: {},
  });
}

export function rejectTask(taskId: string, reason: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/reject`, {
    body: { reason },
  });
}

interface EvidenceApiRow {
  id: number;
  version: number;
  text: string;
  attachment_ids: string[];
}

export async function getEvidence(taskId: string): Promise<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
}> {
  const response = await get<{ items: EvidenceApiRow[] }>(
    `/tasks/${encodeURIComponent(taskId)}/evidence`,
  );
  const latest = response.items?.[0];
  return {
    text: latest?.text ?? '',
    version: latest?.version ?? 0,
    attachments: (latest?.attachment_ids ?? []).map((id) => ({
      id,
      originalName: `附件 ${id}`,
      mime: '',
      size: 0,
      downloadUrl: `/api/files/${encodeURIComponent(id)}/download`,
    })),
  };
}

export function downloadAttachment(attachmentId: string): void {
  window.open(`/api/files/${encodeURIComponent(attachmentId)}/download`, '_blank');
}
