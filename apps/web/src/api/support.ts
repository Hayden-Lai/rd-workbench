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
  submitterName?: string;
  createdAt: string;
  updatedAt: string;
}

function toTicket(row: SupportTicketApiRow): SupportTicket {
  return {
    id: String(row.id),
    ticketNo: row.ticketNo,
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
