import { Injectable } from '@nestjs/common';
import type { Queryable } from '../../../db/types';

export interface AiProviderRow {
  id: number;
  name: string;
  protocol: string;
  base_url: string;
  api_key_ciphertext: string | null;
  key_last4: string | null;
  timeout_ms: number;
  retries: number;
  enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = `
  id, name, protocol, base_url, api_key_ciphertext, key_last4,
  timeout_ms, retries, enabled, created_at, updated_at
`;

const LIST_SQL = `SELECT ${COLUMNS} FROM ai_provider ORDER BY id`;
const FIND_SQL = `SELECT ${COLUMNS} FROM ai_provider WHERE id = $1`;
const FIND_NAME_SQL = `SELECT ${COLUMNS} FROM ai_provider WHERE name = $1`;
const INSERT_SQL = `
  INSERT INTO ai_provider
    (name, protocol, base_url, api_key_ciphertext, key_last4,
     timeout_ms, retries, enabled, created_at, updated_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)
  RETURNING ${COLUMNS}
`;
const UPDATE_SQL = `
  UPDATE ai_provider
     SET name = $2, protocol = $3, base_url = $4, timeout_ms = $5,
         retries = $6, enabled = $7, updated_at = $8
   WHERE id = $1
   RETURNING ${COLUMNS}
`;
const UPDATE_KEY_SQL = `
  UPDATE ai_provider
     SET api_key_ciphertext = $2, key_last4 = $3, updated_at = $4
   WHERE id = $1
   RETURNING ${COLUMNS}
`;
const DELETE_SQL = `DELETE FROM ai_provider WHERE id = $1`;
const MODEL_COUNT_SQL = `SELECT count(*)::int AS count FROM ai_model WHERE provider_id = $1`;

@Injectable()
export class ProvidersRepository {
  async list(q: Queryable): Promise<AiProviderRow[]> {
    const result = await q.query<AiProviderRow>(LIST_SQL);
    return result.rows;
  }

  async findById(q: Queryable, id: number): Promise<AiProviderRow | null> {
    const result = await q.query<AiProviderRow>(FIND_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findByName(q: Queryable, name: string): Promise<AiProviderRow | null> {
    const result = await q.query<AiProviderRow>(FIND_NAME_SQL, [name]);
    return result.rows[0] ?? null;
  }

  async create(
    q: Queryable,
    data: {
      name: string;
      protocol: string;
      baseUrl: string;
      ciphertext: string;
      last4: string;
      timeoutMs: number;
      retries: number;
      enabled: boolean;
      now: Date;
    },
  ): Promise<AiProviderRow> {
    const result = await q.query<AiProviderRow>(INSERT_SQL, [
      data.name,
      data.protocol,
      data.baseUrl,
      data.ciphertext,
      data.last4,
      data.timeoutMs,
      data.retries,
      data.enabled,
      data.now,
    ]);
    return result.rows[0]!;
  }

  async update(
    q: Queryable,
    id: number,
    data: {
      name: string;
      protocol: string;
      baseUrl: string;
      timeoutMs: number;
      retries: number;
      enabled: boolean;
      now: Date;
    },
  ): Promise<AiProviderRow> {
    const result = await q.query<AiProviderRow>(UPDATE_SQL, [
      id,
      data.name,
      data.protocol,
      data.baseUrl,
      data.timeoutMs,
      data.retries,
      data.enabled,
      data.now,
    ]);
    return result.rows[0]!;
  }

  async updateKey(
    q: Queryable,
    id: number,
    ciphertext: string,
    last4: string,
    now: Date,
  ): Promise<AiProviderRow> {
    const result = await q.query<AiProviderRow>(UPDATE_KEY_SQL, [
      id,
      ciphertext,
      last4,
      now,
    ]);
    return result.rows[0]!;
  }

  async delete(q: Queryable, id: number): Promise<void> {
    await q.query(DELETE_SQL, [id]);
  }

  async countModels(q: Queryable, providerId: number): Promise<number> {
    const result = await q.query<{ count: number }>(MODEL_COUNT_SQL, [
      providerId,
    ]);
    return result.rows[0]?.count ?? 0;
  }
}
