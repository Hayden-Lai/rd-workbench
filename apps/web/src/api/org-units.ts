import { get, patch, post } from './client';

export type OrgUnitType = 'team' | 'group';

export interface OrgUnit {
  id: number;
  type: OrgUnitType;
  name: string;
  parentId: number | null;
  leaderUserId: number | null;
  leaderName: string | null;
}

export interface OrgUnitListResponse {
  items: OrgUnit[];
}

export interface CreateOrgUnitInput {
  type: OrgUnitType;
  name: string;
  parent_id?: number;
  leader_user_id?: number;
}

export interface UpdateOrgUnitInput {
  name?: string;
  leader_user_id?: number | null;
}

export async function listOrgUnits(): Promise<OrgUnitListResponse> {
  return get<OrgUnitListResponse>('/org-units');
}

export function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit> {
  return post<OrgUnit>('/org-units', { body: data });
}

export function updateOrgUnit(
  id: number,
  data: UpdateOrgUnitInput,
): Promise<OrgUnit> {
  return patch<OrgUnit>(`/org-units/${id}`, { body: data });
}

export function assignUserToOrgUnit(id: number, userId: number): Promise<void> {
  return post<void>(`/org-units/${id}/assign-user`, {
    body: { user_id: userId },
  });
}
