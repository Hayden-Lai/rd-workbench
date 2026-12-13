import { get, patch, post } from './client';

export interface AiProvider {
  id: string;
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
  enabled: boolean;
}

export interface AiModel {
  id: string;
  providerId: string;
  modelId: string;
  capability: string;
  contextWindow: number;
  isDefault: boolean;
}

export interface AiRoute {
  feature: string;
  primaryModelId: string | null;
  fallbackModelId: string | null;
  enabled: boolean;
}

export interface AiProviderInput {
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey?: string;
  timeoutMs: number;
  retries: number;
  enabled?: boolean;
}

export interface AiTestResult {
  success: boolean;
  latencyMs: number;
  message?: string;
}

interface ProviderRow {
  id: number;
  name: string;
  protocol: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
  enabled: boolean;
}

function toProvider(row: ProviderRow): AiProvider {
  return {
    id: String(row.id),
    name: row.name,
    protocol: row.protocol,
    baseUrl: row.baseUrl,
    apiKey: row.apiKey,
    timeoutMs: row.timeoutMs,
    retries: row.retries,
    enabled: row.enabled,
  };
}

export async function listProviders(): Promise<AiProvider[]> {
  const rows = await get<ProviderRow[]>('/ai/providers');
  return rows.map(toProvider);
}

export async function createProvider(
  input: AiProviderInput,
): Promise<AiProvider> {
  const row = await post<ProviderRow>('/ai/providers', { body: input });
  return toProvider(row);
}

export async function updateProvider(
  id: string,
  input: AiProviderInput,
): Promise<AiProvider> {
  const body = { ...input };
  if (body.apiKey === undefined) delete body.apiKey;
  const row = await patch<ProviderRow>(`/ai/providers/${id}`, { body });
  return toProvider(row);
}

export async function testProvider(id: string): Promise<AiTestResult> {
  const result = await post<{
    ok: boolean;
    latencyMs: number;
    error?: string;
  }>(`/ai/providers/${id}/test`);
  return {
    success: result.ok,
    latencyMs: result.latencyMs,
    ...(result.error ? { message: result.error } : {}),
  };
}

export async function listModels(): Promise<AiModel[]> {
  const rows = await get<
    Array<{
      id: number;
      providerId: number;
      modelId: string;
      capability: string;
      contextWindow: number;
      isDefault: boolean;
    }>
  >('/ai/models');
  return rows.map((row) => ({
    id: String(row.id),
    providerId: String(row.providerId),
    modelId: row.modelId,
    capability: row.capability,
    contextWindow: row.contextWindow,
    isDefault: row.isDefault,
  }));
}

export async function listRoutes(): Promise<AiRoute[]> {
  return get<AiRoute[]>('/ai/routes');
}

export function updateRoute(feature: string, enabled: boolean): Promise<AiRoute> {
  return patch<AiRoute>(`/ai/routes/${feature}`, { body: { enabled } });
}
