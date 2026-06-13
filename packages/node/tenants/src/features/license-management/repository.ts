import type { Pool } from 'pg';
import type { LicenseKey, GenerateLicenseRequest } from './types';

function mapRowToLicenseKey(row: Record<string, unknown>): LicenseKey {
  return {
    id: row.id as string,
    tenantId: row.tenant_id as string,
    subscriptionId: (row.subscription_id as string) ?? null,
    keyHash: row.key_hash as string,
    maxUsers: row.max_users as number,
    maxBranches: row.max_branches as number,
    expiresAt: (row.expires_at as Date) ?? null,
    status: row.status as LicenseKey['status'],
    notes: (row.notes as string) ?? null,
    revokedAt: (row.revoked_at as Date) ?? null,
    revokeReason: (row.revoke_reason as string) ?? null,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

export class LicenseRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(tenantId?: string): Promise<LicenseKey[]> {
    if (tenantId) {
      const result = await this.pool.query(
        'SELECT * FROM license_keys WHERE tenant_id = $1 ORDER BY created_at DESC',
        [tenantId],
      );
      return result.rows.map(mapRowToLicenseKey);
    }
    const result = await this.pool.query(
      'SELECT * FROM license_keys ORDER BY created_at DESC',
    );
    return result.rows.map(mapRowToLicenseKey);
  }

  async findById(id: string): Promise<LicenseKey | null> {
    const result = await this.pool.query(
      'SELECT * FROM license_keys WHERE id = $1',
      [id],
    );
    return result.rows.length ? mapRowToLicenseKey(result.rows[0]) : null;
  }

  async findByKeyHash(keyHash: string): Promise<LicenseKey | null> {
    const result = await this.pool.query(
      'SELECT * FROM license_keys WHERE key_hash = $1',
      [keyHash],
    );
    return result.rows.length ? mapRowToLicenseKey(result.rows[0]) : null;
  }

  async create(
    data: GenerateLicenseRequest,
    keyHash: string,
  ): Promise<LicenseKey> {
    const result = await this.pool.query(
      `INSERT INTO license_keys
        (tenant_id, subscription_id, key_hash, max_users, max_branches, expires_at, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.tenantId,
        data.subscriptionId ?? null,
        keyHash,
        data.maxUsers,
        data.maxBranches,
        data.expiresAt ?? null,
        data.notes ?? null,
      ],
    );
    return mapRowToLicenseKey(result.rows[0]);
  }

  async revoke(id: string, reason: string): Promise<void> {
    await this.pool.query(
      `UPDATE license_keys
       SET status = 'revoked', revoked_at = now(), revoke_reason = $1, updated_at = now()
       WHERE id = $2`,
      [reason, id],
    );
  }

  async updateKeyHash(id: string, newKeyHash: string): Promise<LicenseKey | null> {
    const result = await this.pool.query(
      `UPDATE license_keys
       SET key_hash = $1, status = 'active', revoked_at = NULL, revoke_reason = NULL, updated_at = now()
       WHERE id = $2
       RETURNING *`,
      [newKeyHash, id],
    );
    return result.rows.length ? mapRowToLicenseKey(result.rows[0]) : null;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.pool.query(
      'UPDATE license_keys SET status = $1, updated_at = now() WHERE id = $2',
      [status, id],
    );
  }

  async countActive(): Promise<number> {
    const result = await this.pool.query(
      "SELECT COUNT(*)::int AS count FROM license_keys WHERE status = 'active'",
    );
    return result.rows[0].count as number;
  }
}
