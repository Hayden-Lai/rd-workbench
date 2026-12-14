import { get, post } from './client';

export interface LoginPayload {
  username: string;
  password: string;
  remember?: boolean;
}

export interface LoginUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

export interface LoginResponse {
  user: LoginUser;
  roles?: string[];
}

export interface MeResponse {
  user: LoginUser;
  roles?: string[];
  permissions?: string[];
  scopes?: Record<string, string>;
}

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return post<LoginResponse>('/auth/login', { body: payload });
}

export function logout(): Promise<void> {
  return post<void>('/auth/logout');
}

export function getMe(): Promise<MeResponse> {
  return get<MeResponse>('/auth/me');
}
