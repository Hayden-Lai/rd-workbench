import { get, patch, put } from './client';

export interface NotificationPrefs {
  quietHoursEnabled: boolean;
  quietStart: string | null;
  quietEnd: string | null;
  channels: { inApp: boolean; wecom: boolean };
}

export interface ProfileInfo {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  primaryRoleId: number | null;
  kpiRoleId: number | null;
  orgUnitId: number | null;
  wecomUserid: string | null;
  status: string;
  mustChangePassword: boolean;
  notificationPrefs: NotificationPrefs;
}

export function getProfile(): Promise<ProfileInfo> {
  return get<ProfileInfo>('/profile');
}

export function updateProfile(
  data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>,
): Promise<ProfileInfo> {
  return patch<ProfileInfo>('/profile', { body: data });
}

export function changePassword(data: {
  oldPassword: string;
  newPassword: string;
}): Promise<void> {
  return put<void>('/profile/password', { body: data });
}

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const profile = await getProfile();
  return profile.notificationPrefs;
}

export function updateNotificationPrefs(
  data: NotificationPrefs,
): Promise<NotificationPrefs> {
  return put<NotificationPrefs>('/profile/notification-prefs', { body: data });
}
