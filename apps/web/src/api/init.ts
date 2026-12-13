import { get, post } from './client';

export interface InitStatus {
  initialized: boolean;
  baselineVersion?: string;
  baselineKind?: string;
  initializedAt?: string;
  initializedBy?: string;
}

interface InitStatusApiResponse {
  initialized: boolean;
  baseline?: { version: string; appliedAt: string };
}

function toStatus(response: InitStatusApiResponse): InitStatus {
  return {
    initialized: response.initialized,
    ...(response.baseline
      ? {
          baselineVersion: response.baseline.version,
          initializedAt: response.baseline.appliedAt,
          baselineKind: 'default',
        }
      : {}),
  };
}

export async function getInitStatus(): Promise<InitStatus> {
  const response = await get<InitStatusApiResponse>('/init/status');
  return toStatus(response);
}

export async function runInit(): Promise<InitStatus> {
  await post<void>('/init/seed');
  return getInitStatus();
}

export async function resetBaseline(): Promise<InitStatus> {
  await post<void>('/init/seed');
  return getInitStatus();
}
