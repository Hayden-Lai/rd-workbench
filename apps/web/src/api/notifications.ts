import { get, post } from './client';

export interface NotificationItem {
  id: string;
  event: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface UnreadCountResponse {
  count: number;
}

interface NotificationApiRow {
  id: number;
  event: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

function toItem(row: NotificationApiRow): NotificationItem {
  return {
    id: String(row.id),
    event: row.event,
    title: row.title,
    body: row.body,
    link: row.link,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export async function listNotifications(params: {
  page?: number;
  pageSize?: number;
} = {}): Promise<NotificationListResponse> {
  const response = await get<{
    items: NotificationApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/notifications', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return {
    items: (response.items ?? []).map(toItem),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export function markNotificationRead(id: string): Promise<void> {
  return post<void>(`/notifications/${encodeURIComponent(id)}/read`);
}

export function markAllNotificationsRead(): Promise<void> {
  return post<void>('/notifications/read-all');
}

export function getUnreadCount(): Promise<UnreadCountResponse> {
  return get<UnreadCountResponse>('/notifications/unread-count');
}
