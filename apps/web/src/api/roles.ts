import { del, get, patch, post } from './client';

export type RoleDataScope = 'self' | 'group' | 'team' | 'related' | 'all';

export interface Role {
  id: number;
  code: string;
  name: string;
  description: string | null;
  dataScope: RoleDataScope;
  isDefault: boolean;
  isImmutable: boolean;
  isActive: boolean;
  permissions: string[];
}

export interface RoleListResponse {
  items: Role[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateRoleInput {
  code: string;
  name: string;
  description: string;
  data_scope: RoleDataScope;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  data_scope?: RoleDataScope;
  permissions?: string[];
}

export async function getRoles(): Promise<Role[]> {
  const response = await get<RoleListResponse>('/roles', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items ?? [];
}

export function getRole(id: number): Promise<Role> {
  return get<Role>(`/roles/${id}`);
}

export function createRole(data: CreateRoleInput): Promise<Role> {
  return post<Role>('/roles', { body: data });
}

export function updateRole(id: number, data: UpdateRoleInput): Promise<Role> {
  return patch<Role>(`/roles/${id}`, { body: data });
}

export function resetRole(id: number): Promise<Role> {
  return post<Role>(`/roles/${id}/restore-default`);
}

export function deleteRole(id: number): Promise<void> {
  return del(`/roles/${id}`);
}
