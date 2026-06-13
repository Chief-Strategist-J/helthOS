import crypto from 'crypto';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { NotFoundError, ConflictError } from '../../shared/errors/index';
import { LicenseRepository } from './repository';
import type { LicenseKey, GenerateLicenseRequest, GenerateLicenseResult } from './types';

const tracer = trace.getTracer('node.tenants');

function hashKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

function generateRawKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

export class LicenseService {
  constructor(private readonly repository: LicenseRepository) {}

  async generateKey(data: GenerateLicenseRequest): Promise<GenerateLicenseResult> {
    return tracer.startActiveSpan('LicenseService.generateKey', async (span) => {
      try {
        span.setAttribute('tenant.id', data.tenantId);
        span.setAttribute('license.maxUsers', data.maxUsers);
        span.setAttribute('license.maxBranches', data.maxBranches);

        const rawKey = generateRawKey();
        const keyHash = hashKey(rawKey);

        const record = await this.repository.create(data, keyHash);
        span.setAttribute('license.id', record.id);
        span.setStatus({ code: SpanStatusCode.OK });

        // Raw key returned here only — never stored, never logged, never in spans
        return { licenseKey: rawKey, record };
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async revokeKey(id: string, reason: string): Promise<void> {
    return tracer.startActiveSpan('LicenseService.revokeKey', async (span) => {
      try {
        span.setAttribute('license.id', id);
        const key = await this.repository.findById(id);
        if (!key) throw new NotFoundError('LicenseKey', id);
        if (key.status === 'revoked') {
          throw new ConflictError('License key is already revoked');
        }
        await this.repository.revoke(id, reason);
        span.setStatus({ code: SpanStatusCode.OK });
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async regenerateKey(id: string): Promise<GenerateLicenseResult> {
    return tracer.startActiveSpan('LicenseService.regenerateKey', async (span) => {
      try {
        span.setAttribute('license.id', id);
        const existing = await this.repository.findById(id);
        if (!existing) throw new NotFoundError('LicenseKey', id);

        // Revoke old key, then update with new hash in the same record
        const rawKey = generateRawKey();
        const newKeyHash = hashKey(rawKey);

        const record = await this.repository.updateKeyHash(id, newKeyHash);
        if (!record) throw new NotFoundError('LicenseKey', id);

        span.setAttribute('license.regenerated', true);
        span.setStatus({ code: SpanStatusCode.OK });
        return { licenseKey: rawKey, record };
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async validateKey(rawKeyOrHash: string, tenantId: string): Promise<boolean> {
    return tracer.startActiveSpan('LicenseService.validateKey', async (span) => {
      try {
        span.setAttribute('tenant.id', tenantId);
        // Accept either raw key (hashed on the fly) or already-hashed value
        const keyHash =
          rawKeyOrHash.length === 64 && /^[a-f0-9]+$/.test(rawKeyOrHash)
            ? rawKeyOrHash
            : hashKey(rawKeyOrHash);

        const key = await this.repository.findByKeyHash(keyHash);
        if (!key) {
          span.setAttribute('license.valid', false);
          span.setStatus({ code: SpanStatusCode.OK });
          return false;
        }

        const isValid =
          key.tenantId === tenantId &&
          key.status === 'active' &&
          (key.expiresAt == null || key.expiresAt > new Date());

        span.setAttribute('license.valid', isValid);
        span.setStatus({ code: SpanStatusCode.OK });
        return isValid;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async listKeys(tenantId?: string): Promise<LicenseKey[]> {
    return tracer.startActiveSpan('LicenseService.listKeys', async (span) => {
      try {
        if (tenantId) span.setAttribute('tenant.id', tenantId);
        const keys = await this.repository.findAll(tenantId);
        span.setAttribute('license.count', keys.length);
        span.setStatus({ code: SpanStatusCode.OK });
        return keys;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }
}
