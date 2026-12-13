import { get, patch, post } from './client';

export interface User {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  status: 'active' | 'disabled';
  primaryRoleId: number | null;
  primaryRoleCode: string | null;
  kpiRoleId: number | null;
  kpiRoleCode: string | null;
  orgUnitId: number | null;
  orgUnitName: string | null;
  wecomUserid: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface UserListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
}

export interface UserListResponse {
  items: User[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateUserInput {
  username: string;
  display_name: string;
  email?: string;
  phone?: string;
  password: string;
  primary_role_id: number;
  kpi_role_id?: number;
  org_unit_id?: number;
  wecom_userid?: string;
}

export interface UpdateUserInput {
  display_name?: string;
  email?: string | null;
  phone?: string | null;
  primary_role_id?: number;
  kpi_role_id?: number | null;
  org_unit_id?: number | null;
  wecom_userid?: string | null;
  status?: 'active' | 'disabled';
}

export async function listUsers(
  params: UserListParams = {},
): Promise<UserListResponse> {
  return get<UserListResponse>('/users', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.keyword ? { keyword: params.keyword } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
  });
}

export function getUser(id: number): Promise<User> {
  return get<User>(`/users/${id}`);
}

export function createUser(data: CreateUserInput): Promise<User> {
  return post<User>('/users', { body: data });
}

export function updateUser(id: number, data: UpdateUserInput): Promise<User> {
  return patch<User>(`/users/${id}`, { body: data });
}

export function setUserStatus(
  id: number,
  status: 'active' | 'disabled',
): Promise<User> {
  if (status === 'disabled') {
    return post<User>(`/users/${id}/disable`, {
      body: { reason: '管理员停用' },
    });
  }
  return patch<User>(`/users/${id}`, { body: { status: 'active' } });
}

export async function resetUserPassword(
  id: number,
): Promise<{ temporaryPassword: string }> {
  const response = await post<{ temporary_password: string }>(
    `/users/${id}/reset-password`,
  );
  return { temporaryPassword: response.temporary_password };
}
