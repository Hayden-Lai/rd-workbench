import { Inject, Injectable } from '@nestjs/common';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import { AuditService } from '../../audit/audit.service';
import type {
  CreateAiProviderDto,
  RotateKeyDto,
  UpdateAiProviderDto,
} from './providers.dto';
import {
  ProvidersRepository,
  type AiProviderRow,
} from './providers.repository';
import { validateBaseUrl } from './providers.ssrf';

export interface Actor {
  id: number;
}

export const AI_PROVIDER_VALIDATE_BASE_URL = 'AI_PROVIDER_VALIDATE_BASE_URL';

export type ValidateBaseUrl = (baseUrl: string) => Promise<void>;

function encryptKey(
  secret: string,
  plaintext: string,
): { ciphertext: string; last4: string } {
  const key = createHash('sha256').update(secret).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`,
    last4: plaintext.slice(-4),
  };
}

@Injectable()
export class ProvidersService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProvidersRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
    @Inject(AI_PROVIDER_VALIDATE_BASE_URL)
    private readonly validateBaseUrlFn: ValidateBaseUrl,
  ) {}

  async listProviders(): Promise<Array<Record<string, unknown>>> {
    const rows = await this.repository.list(this.db);
    return rows.map((row) => this.view(row));
  }

  async createProvider(
    dto: CreateAiProviderDto,
    actor: Actor,
  ): Promise<Record<string, unknown>> {
    if (dto.enabled && !dto.apiKey.trim()) {
      throw new AppError(
        'VALIDATION_FAILED',
        '未配置 API Key 时不能启用服务商',
      );
    }
    await this.validateBaseUrlFn(dto.baseUrl);
    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const existing = await this.repository.findByName(q, dto.name);
      if (existing) {
        throw new AppError('CONFLICT_DUPLICATE', '服务商名称已存在');
      }
      const secret = process.env.APP_SECRET ?? '';
      const { ciphertext, last4 } = encryptKey(secret, dto.apiKey);
      const row = await this.repository.create(q, {
        name: dto.name,
        protocol: dto.protocol,
        baseUrl: dto.baseUrl,
        ciphertext,
        last4,
        timeoutMs: dto.timeoutMs,
        retries: dto.retries,
        enabled: dto.enabled,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'ai.provider.create',
          targetType: 'ai_provider',
          targetId: String(row.id),
          after: {
            name: row.name,
            protocol: row.protocol,
            baseUrl: row.base_url,
            timeoutMs: row.timeout_ms,
            retries: row.retries,
            enabled: row.enabled,
          },
        },
        q,
      );
      return this.view(row);
    });
  }

  async updateProvider(
    id: number,
    dto: UpdateAiProviderDto,
    actor: Actor,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const before = await this.repository.findById(q, id);
      if (!before) throw new AppError('NOT_FOUND', '服务商不存在');
      if (dto.baseUrl !== undefined) {
        await this.validateBaseUrlFn(dto.baseUrl);
      }
      const nextEnabled = dto.enabled ?? before.enabled;
      if (nextEnabled && !before.api_key_ciphertext) {
        throw new AppError(
          'VALIDATION_FAILED',
          '未配置 API Key 时不能启用服务商',
        );
      }
      const row = await this.repository.update(q, id, {
        name: dto.name ?? before.name,
        protocol: dto.protocol ?? before.protocol,
        baseUrl: dto.baseUrl ?? before.base_url,
        timeoutMs: dto.timeoutMs ?? before.timeout_ms,
        retries: dto.retries ?? before.retries,
        enabled: nextEnabled,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'ai.provider.update',
          targetType: 'ai_provider',
          targetId: String(id),
          before: this.auditView(before),
          after: this.auditView(row),
        },
        q,
      );
      return this.view(row);
    });
  }

  async rotateKey(
    id: number,
    dto: RotateKeyDto,
    actor: Actor,
  ): Promise<Record<string, unknown>> {
    const now = this.clock.now();
    return this.db.tx(async (q) => {
      const before = await this.repository.findById(q, id);
      if (!before) throw new AppError('NOT_FOUND', '服务商不存在');
      const secret = process.env.APP_SECRET ?? '';
      const { ciphertext, last4 } = encryptKey(secret, dto.apiKey);
      const row = await this.repository.updateKey(q, id, ciphertext, last4, now);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'ai.provider.rotate_key',
          targetType: 'ai_provider',
          targetId: String(id),
          after: { keyLast4: last4 },
        },
        q,
      );
      return this.view(row);
    });
  }

  async deleteProvider(id: number, actor: Actor): Promise<void> {
    await this.db.tx(async (q) => {
      const row = await this.repository.findById(q, id);
      if (!row) throw new AppError('NOT_FOUND', '服务商不存在');
      const count = await this.repository.countModels(q, id);
      if (count > 0) {
        throw new AppError('CONFLICT_DUPLICATE', '服务商仍被模型引用');
      }
      await this.repository.delete(q, id);
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'ai.provider.delete',
          targetType: 'ai_provider',
          targetId: String(id),
          before: this.auditView(row),
        },
        q,
      );
    });
  }

  async testConnection(
    id: number,
    actor: Actor,
  ): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    const row = await this.repository.findById(this.db, id);
    if (!row) throw new AppError('NOT_FOUND', '服务商不存在');
    const started = Date.now();
    let ok = false;
    let errorMessage: string | undefined;
    try {
      const response = await fetch(row.base_url, {
        method: 'GET',
        signal: AbortSignal.timeout(Math.min(row.timeout_ms, 5000)),
      });
      ok = response.ok;
      if (!ok) errorMessage = `HTTP ${response.status}`;
    } catch (cause) {
      errorMessage = cause instanceof Error ? cause.message : '连接失败';
    }
    const latencyMs = Date.now() - started;
    await this.auditService.write({
      actorId: actor.id,
      action: 'ai.provider.test',
      targetType: 'ai_provider',
      targetId: String(id),
      after: { latencyMs, error: errorMessage ?? null },
      result: ok ? 'success' : 'failure',
    });
    return {
      ok,
      latencyMs,
      ...(errorMessage ? { error: errorMessage } : {}),
    };
  }

  private view(row: AiProviderRow): Record<string, unknown> {
    return {
      id: row.id,
      name: row.name,
      protocol: row.protocol,
      baseUrl: row.base_url,
      apiKey: row.key_last4 ? `****${row.key_last4}` : '****',
      timeoutMs: row.timeout_ms,
      retries: row.retries,
      enabled: row.enabled,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private auditView(row: AiProviderRow): Record<string, unknown> {
    return {
      name: row.name,
      protocol: row.protocol,
      baseUrl: row.base_url,
      timeoutMs: row.timeout_ms,
      retries: row.retries,
      enabled: row.enabled,
      keyLast4: row.key_last4,
    };
  }
}

export { validateBaseUrl };
