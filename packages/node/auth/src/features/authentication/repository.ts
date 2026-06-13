import type { Pool } from 'pg'
import type {
  User,
  SessionData,
  CreateSessionData,
  PasswordReset,
} from './types'

// ── Row mappers ───────────────────────────────────────────────────────────────
// pg returns column names in snake_case; we map to camelCase here.

function rowToUser(row: Record<string, unknown>): User {
  return {
    id: row['id'] as string,
    email: row['email'] as string,
    passwordHash: row['password_hash'] as string,
    role: row['role'] as string,
    tenantId: row['tenant_id'] as string,
    isActive: row['is_active'] as boolean,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  }
}

function rowToSession(row: Record<string, unknown>): SessionData {
  return {
    id: row['id'] as string,
    userId: row['user_id'] as string,
    tenantId: row['tenant_id'] as string,
    refreshTokenHash: row['refresh_token_hash'] as string,
    deviceInfo: row['device_info'] as Record<string, unknown> | null,
    ipAddress: row['ip_address'] as string | null,
    userAgent: row['user_agent'] as string | null,
    expiresAt: row['expires_at'] as Date,
    revokedAt: row['revoked_at'] as Date | null,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  }
}

function rowToPasswordReset(row: Record<string, unknown>): PasswordReset {
  return {
    id: row['id'] as string,
    userId: row['user_id'] as string,
    tenantId: row['tenant_id'] as string,
    tokenHash: row['token_hash'] as string,
    expiresAt: row['expires_at'] as Date,
    usedAt: row['used_at'] as Date | null,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  }
}

// ── Repository ────────────────────────────────────────────────────────────────

export class AuthRepository {
  constructor(private readonly db: Pool) {}

  // ── User queries ────────────────────────────────────────────────────────────
  // NOTE: `users` table lives in the shared user-service schema; no FK is
  // declared (cross-package FK constraints are forbidden). We read users via
  // the external ID pattern using a read-replica view or the same DB cluster.

  async findUserByEmail(email: string, tenantId?: string): Promise<User | null> {
    const text = tenantId
      ? `SELECT id, email, password_hash, role, tenant_id, is_active, created_at, updated_at
           FROM users
          WHERE email = $1
            AND tenant_id = $2
          LIMIT 1`
      : `SELECT id, email, password_hash, role, tenant_id, is_active, created_at, updated_at
           FROM users
          WHERE email = $1
          LIMIT 1`

    const values = tenantId ? [email, tenantId] : [email]
    const result = await this.db.query(text, values)

    if (result.rows.length === 0) return null
    return rowToUser(result.rows[0])
  }

  async findUserById(id: string): Promise<User | null> {
    const result = await this.db.query(
      `SELECT id, email, password_hash, role, tenant_id, is_active, created_at, updated_at
         FROM users
        WHERE id = $1
        LIMIT 1`,
      [id],
    )

    if (result.rows.length === 0) return null
    return rowToUser(result.rows[0])
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await this.db.query(
      `UPDATE users
          SET password_hash = $1,
              updated_at    = now()
        WHERE id = $2`,
      [passwordHash, userId],
    )
  }

  // ── Session queries ─────────────────────────────────────────────────────────

  async createSession(data: CreateSessionData): Promise<SessionData> {
    const result = await this.db.query(
      `INSERT INTO sessions (
         user_id, tenant_id, refresh_token_hash,
         device_info, ip_address, user_agent, expires_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.userId,
        data.tenantId,
        data.refreshTokenHash,
        data.deviceInfo ? JSON.stringify(data.deviceInfo) : null,
        data.ipAddress ?? null,
        data.userAgent ?? null,
        data.expiresAt,
      ],
    )

    return rowToSession(result.rows[0])
  }

  async findSessionByRefreshTokenHash(hash: string): Promise<SessionData | null> {
    const result = await this.db.query(
      `SELECT *
         FROM sessions
        WHERE refresh_token_hash = $1
          AND revoked_at IS NULL
          AND expires_at > now()
        LIMIT 1`,
      [hash],
    )

    if (result.rows.length === 0) return null
    return rowToSession(result.rows[0])
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.db.query(
      `UPDATE sessions
          SET revoked_at = now(),
              updated_at = now()
        WHERE id = $1
          AND revoked_at IS NULL`,
      [sessionId],
    )
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.db.query(
      `UPDATE sessions
          SET revoked_at = now(),
              updated_at = now()
        WHERE user_id   = $1
          AND revoked_at IS NULL`,
      [userId],
    )
  }

  // ── Password reset queries ──────────────────────────────────────────────────

  async createPasswordReset(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    // Invalidate any existing unused resets for this user before creating a new one
    await this.db.query(
      `UPDATE password_resets
          SET used_at    = now(),
              updated_at = now()
        WHERE user_id  = $1
          AND used_at IS NULL`,
      [userId],
    )

    // Look up tenant_id from users table (same DB cluster, no cross-service call needed)
    const tenantResult = await this.db.query(
      `SELECT tenant_id FROM users WHERE id = $1 LIMIT 1`,
      [userId],
    )
    const tenantId: string = tenantResult.rows[0]?.tenant_id ?? ''

    await this.db.query(
      `INSERT INTO password_resets (user_id, tenant_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [userId, tenantId, tokenHash, expiresAt],
    )
  }

  async findPasswordReset(tokenHash: string): Promise<PasswordReset | null> {
    const result = await this.db.query(
      `SELECT *
         FROM password_resets
        WHERE token_hash = $1
          AND used_at IS NULL
          AND expires_at > now()
        LIMIT 1`,
      [tokenHash],
    )

    if (result.rows.length === 0) return null
    return rowToPasswordReset(result.rows[0])
  }

  async markPasswordResetUsed(tokenHash: string): Promise<void> {
    await this.db.query(
      `UPDATE password_resets
          SET used_at    = now(),
              updated_at = now()
        WHERE token_hash = $1`,
      [tokenHash],
    )
  }
}
