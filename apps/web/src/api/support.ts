import { get, post } from './client';

export type SupportTicketStatus =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';

export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketInput {
  customer: string;
  model: string;
  fw_version: string;
  issue: string;
  repro: string;
  expected_at: string;
  contact: string;
  priority: SupportTicketPriority;
  tier: 'S1' | 'S2' | 'S2L' | 'project';
}

export interface SupportTicketListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  priority?: string;
  tier?: string;
  keyword?: string;
  scope?: 'mine' | 'all';
}

export interface SupportTicketListResponse {
  items: SupportTicket[];
  page: number;
  pageSize: number;
  total: number;
}

interface SupportTicketApiRow {
  id: number;
  ticketNo: string;
  title?: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: string;
  tier: string;
  status: string;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName?: string;
  createdAt: string;
  updatedAt: string;
}

function toTicket(row: SupportTicketApiRow): SupportTicket {
  return {
    id: String(row.id),
    ticketNo: row.ticketNo,
    title: row.title ?? row.issue,
    customer: row.customer,
    model: row.model,
    fwVersion: row.fwVersion,
    issue: row.issue,
    repro: row.repro,
    expectedAt: row.expectedAt,
    contact: row.contact,
    priority: row.priority as SupportTicketPriority,
    tier: (row.tier === 'PROJECT' ? 'PROJECT' : row.tier) as SupportTicketTier,
    status: row.status as SupportTicketStatus,
    ...(row.tierStatus !== undefined ? { tierStatus: row.tierStatus } : {}),
    ...(row.submitterId !== undefined ? { submitterId: row.submitterId } : {}),
    ...(row.assigneeId !== undefined ? { assigneeId: row.assigneeId } : {}),
    ...(row.rootCause !== undefined ? { rootCause: row.rootCause } : {}),
    ...(row.action !== undefined ? { action: row.action } : {}),
    ...(row.verification !== undefined
      ? { verification: row.verification }
      : {}),
    ...(row.isInternal !== undefined ? { isInternal: row.isInternal } : {}),
    ...(row.isDuplicate !== undefined
      ? { isDuplicate: row.isDuplicate }
      : {}),
    ...(row.confirmedAt !== undefined ? { confirmedAt: row.confirmedAt } : {}),
    submitterName: row.submitterName ?? '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse> {
  const response = await get<{
    items: SupportTicketApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/support/tickets', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
      ...(params.tier ? { tier: params.tier } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      scope: params.scope ?? 'mine',
    },
  });
  return {
    items: (response.items ?? []).map(toTicket),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getSupportTicket(id: string): Promise<SupportTicket> {
  const row = await get<SupportTicketApiRow>(
    `/support/tickets/${encodeURIComponent(id)}`,
  );
  return toTicket(row);
}

export function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket> {
  return post<SupportTicket>('/support/tickets', { body: input });
}

export interface SupportEvent {
  id: number;
  ticketId: number;
  eventType: string;
  fromStatus: string | null;
  toStatus: string;
  operatorId: number;
  note: string | null;
  createdAt: string;
}

export async function getSupportEvents(id: string): Promise<SupportEvent[]> {
  const rows = await get<
    Array<{
      id: number;
      ticketId: number;
      eventType: string;
      fromStatus: string | null;
      toStatus: string;
      operatorId: number;
      note: string | null;
      createdAt: string;
    }>
  >(`/support/tickets/${encodeURIComponent(id)}/events`);
  return rows;
}

export type SupportTransitionTarget =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export function transitionTicket(
  id: string,
  to: SupportTransitionTarget,
  note?: string,
): Promise<unknown> {
  return post(`/support/tickets/${encodeURIComponent(id)}/transition`, {
    body: {
      to,
      ...(note !== undefined ? { note } : {}),
    },
  });
}

export function claimSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'claimed');
}

export function startSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'processing');
}

export function submitSupportAcceptance(
  id: string,
  evidence: { rootCause: string; action: string; verification: string },
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/evidence`, {
    body: {
      root_cause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    },
  });
}

export function approveTier(
  id: string,
  approve: boolean,
  reason?: string,
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/approve`, {
    body: {
      approve,
      ...(reason !== undefined ? { reason } : {}),
    },
  });
}

export function confirmSupportTicket(id: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/confirm`, {
    body: { confirmed: true },
  });
}

export function reopenSupportTicket(id: string, reason: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/reopen`, {
    body: { reason },
  });
}

export function evaluateTier(
  id: string,
  tier?: 'S1' | 'S2' | 'S2L',
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/evaluate`, {
    body: { tier },
  });
}
