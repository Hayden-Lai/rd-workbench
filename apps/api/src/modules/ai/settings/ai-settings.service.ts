import { Injectable } from '@nestjs/common';

import { AppError } from '../../../common/errors/app-error';
import { DbService } from '../../../db/db.service';

export interface AiModelView {
  id: string;
  providerId: string;
  modelId: string;
  capability: string;
  contextWindow: number;
  isDefault: boolean;
}

export interface AiRouteView {
  feature: string;
  primaryModelId: string;
  fallbackModelId: string | null;
  enabled: boolean;
}

interface ModelRow {
  id: number;
  provider_id: number;
  model_id: string;
  capability: string;
  context_window: number;
  is_default: boolean;
}

interface RouteRow {
  feature: string;
  primary_model_id: number;
  fallback_model_id: number | null;
  enabled: boolean;
}

@Injectable()
export class AiSettingsService {
  constructor(private readonly db: DbService) {}

  async listModels(): Promise<AiModelView[]> {
    const result = await this.db.query<ModelRow>(
      `SELECT id, provider_id, model_id, capability, context_window, is_default
         FROM ai_model ORDER BY id`,
    );
    return result.rows.map((row) => ({
      id: String(row.id),
      providerId: String(row.provider_id),
      modelId: row.model_id,
      capability: row.capability,
      contextWindow: row.context_window,
      isDefault: row.is_default,
    }));
  }

  async listRoutes(): Promise<AiRouteView[]> {
    const result = await this.db.query<RouteRow>(
      `SELECT feature, primary_model_id, fallback_model_id, enabled
         FROM ai_route ORDER BY id`,
    );
    return result.rows.map((row) => this.routeView(row));
  }

  async updateRoute(feature: string, enabled: boolean): Promise<AiRouteView> {
    const result = await this.db.query<RouteRow>(
      `UPDATE ai_route SET enabled = $2, updated_at = now()
        WHERE feature = $1
        RETURNING feature, primary_model_id, fallback_model_id, enabled`,
      [feature, enabled],
    );
    const row = result.rows[0];
    if (!row) throw new AppError('NOT_FOUND', 'AI 路由不存在');
    return this.routeView(row);
  }

  private routeView(row: RouteRow): AiRouteView {
    return {
      feature: row.feature,
      primaryModelId: String(row.primary_model_id),
      fallbackModelId:
        row.fallback_model_id === null ? null : String(row.fallback_model_id),
      enabled: row.enabled,
    };
  }
}
