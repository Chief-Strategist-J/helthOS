import { trace, SpanStatusCode } from '@opentelemetry/api'
import type { AuthRepository } from './repository'
import type {
  LoginResponse,
  TokenPair,
  SessionData,
} from './types'
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
} from '../../shared/utils'
import { AuthError } from '../../shared/errors'

const tracer = trace.getTracer('node.auth')

// ── JWT signing helpers (loaded lazily to avoid circular imports) ──────────────
// We use simple HS256 JWTs via the `jsonwebtoken` package which is bundled
// transitively through @fastify/jwt. We import it directly so the service
// layer does not depend on Fastify.
import jwt from 'jsonwebtoken'

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET env var is required')
  return secret
}

function getAccessTokenTtlSeconds(): number {
  const raw = process.env.JWT_EXPIRES_IN ?? '15m'
  // Parse simple duration strings like "15m", "1h"
  const match = /^(\d+)(s|m|h|d)$/.exec(raw)
  if (!match) return 15 * 60
  const value = parseInt(match[1], 10)
  const unit = match[2]
  const multiplier: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 }
  return value * (multiplier[unit] ?? 60)
}

function getRefreshTokenTtlMs(): number {
  const raw = process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d'
  const match = /^(\d+)(s|m|h|d)$/.exec(raw)
  if (!match) return 7 * 24 * 60 * 60 * 1000
  const value = parseInt(match[1], 10)
  const unit = match[2]
  const multiplier: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  }
  return value * (multiplier[unit] ?? 60_000)
}

// ── AuthService ───────────────────────────────────────────────────────────────

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  /**
   * Authenticate a user by email and password within a tenant context.
   * Returns a JWT access token, an opaque refresh token, and the user record.
   */
  async login(
    email: string,
    password: string,
    tenantCode: string,
  ): Promise<LoginResponse> {
    const span = tracer.startSpan('AuthService.login')

    try {
      // NOTE: tenantCode is a short string identifier. In a real system we
      // would look up the tenant UUID first. For Stage 0 we treat tenantCode
      // as the tenant_id itself to avoid a cross-package call.
      const tenantId = tenantCode

      const user = await this.repo.findUserByEmail(email, tenantId)
      if (!user || !user.isActive) {
        throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401)
      }

      const passwordValid = await verifyPassword(password, user.passwordHash)
      if (!passwordValid) {
        throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401)
      }

      const tokenPair = this.generateTokenPair(user.id, user.tenantId, user.role)
      const refreshTokenHash = hashToken(tokenPair.refreshToken)

      const expiresAt = new Date(Date.now() + getRefreshTokenTtlMs())
      await this.repo.createSession({
        userId: user.id,
        tenantId: user.tenantId,
        refreshTokenHash,
        expiresAt,
      })

      span.setStatus({ code: SpanStatusCode.OK })
      return {
        ...tokenPair,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        },
      }
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  /**
   * Revoke the session identified by `sessionId`.
   */
  async logout(sessionId: string): Promise<void> {
    const span = tracer.startSpan('AuthService.logout')
    try {
      await this.repo.revokeSession(sessionId)
      span.setStatus({ code: SpanStatusCode.OK })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  /**
   * Validate a refresh token, revoke the existing session, and issue a new
   * token pair (refresh token rotation).
   */
  async refresh(refreshToken: string): Promise<TokenPair> {
    const span = tracer.startSpan('AuthService.refresh')
    try {
      const tokenHash = hashToken(refreshToken)
      const session = await this.repo.findSessionByRefreshTokenHash(tokenHash)

      if (!session) {
        throw new AuthError('TOKEN_INVALID', 'Refresh token is invalid or expired', 401)
      }

      // Rotate — revoke old session
      await this.repo.revokeSession(session.id)

      // Fetch user to get current role (may have changed since last login)
      const user = await this.repo.findUserById(session.userId)
      if (!user || !user.isActive) {
        throw new AuthError('TOKEN_INVALID', 'User account is not active', 401)
      }

      const newTokenPair = this.generateTokenPair(user.id, user.tenantId, user.role)
      const newRefreshTokenHash = hashToken(newTokenPair.refreshToken)

      const expiresAt = new Date(Date.now() + getRefreshTokenTtlMs())
      await this.repo.createSession({
        userId: user.id,
        tenantId: user.tenantId,
        refreshTokenHash: newRefreshTokenHash,
        expiresAt,
      })

      span.setStatus({ code: SpanStatusCode.OK })
      return newTokenPair
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  /**
   * Initiate the forgot-password flow. Creates a short-lived reset token and
   * would normally enqueue an email. At Stage 0 the email dispatch is a no-op
   * placeholder (email service is out of scope for this package).
   */
  async forgotPassword(email: string): Promise<void> {
    const span = tracer.startSpan('AuthService.forgotPassword')
    try {
      const user = await this.repo.findUserByEmail(email)
      if (!user || !user.isActive) {
        // Silently succeed — callers must not reveal whether the email exists
        span.setStatus({ code: SpanStatusCode.OK })
        return
      }

      const rawToken = generateSecureToken()
      const tokenHash = hashToken(rawToken)
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

      await this.repo.createPasswordReset(user.id, tokenHash, expiresAt)

      // TODO: enqueue email via messaging service (Stage 1)
      // For now log the token for local development only
      if (process.env.NODE_ENV === 'development') {
        console.log(`[DEV] Password reset token for ${email}: ${rawToken}`)
      }

      span.setStatus({ code: SpanStatusCode.OK })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  /**
   * Complete the password reset flow. Validates the reset token, hashes the
   * new password, updates the user record, and revokes all active sessions.
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const span = tracer.startSpan('AuthService.resetPassword')
    try {
      const tokenHash = hashToken(token)
      const reset = await this.repo.findPasswordReset(tokenHash)

      if (!reset) {
        throw new AuthError('TOKEN_INVALID', 'Password reset token is invalid or expired', 401)
      }

      const newHash = await hashPassword(newPassword)
      await this.repo.updateUserPassword(reset.userId, newHash)
      await this.repo.markPasswordResetUsed(tokenHash)

      // Revoke all sessions so attacker cannot reuse existing tokens
      await this.repo.revokeAllUserSessions(reset.userId)

      span.setStatus({ code: SpanStatusCode.OK })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  /**
   * Validate a JWT access token and return the embedded session data.
   * Used by downstream middleware / other handlers.
   */
  async validateToken(token: string): Promise<SessionData> {
    const span = tracer.startSpan('AuthService.validateToken')
    try {
      let payload: { sub: string; sessionId: string; tenantId: string; role: string }
      try {
        payload = jwt.verify(token, getJwtSecret()) as typeof payload
      } catch {
        throw new AuthError('TOKEN_EXPIRED', 'Access token is invalid or expired', 401)
      }

      const session = await this.repo.findSessionByRefreshTokenHash(payload.sessionId)
        .catch(() => null)

      // If the session has been explicitly revoked, reject
      // (refresh token hash not stored on access token validation path;
      //  for full session lookup we'd store sessionId on the session row)
      if (!session) {
        throw new AuthError('TOKEN_INVALID', 'Session not found or revoked', 401)
      }

      span.setStatus({ code: SpanStatusCode.OK })
      return session
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      throw err
    } finally {
      span.end()
    }
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private generateTokenPair(userId: string, tenantId: string, role: string): TokenPair {
    const secret = getJwtSecret()
    const expiresIn = getAccessTokenTtlSeconds()

    const accessToken = jwt.sign(
      { sub: userId, tenantId, role },
      secret,
      { expiresIn },
    )

    // Refresh token is a cryptographically random opaque string; only its
    // SHA-256 hash is persisted in the database.
    const refreshToken = generateSecureToken()

    return { accessToken, refreshToken, expiresIn }
  }
}
