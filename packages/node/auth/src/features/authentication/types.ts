// ── Auth domain types ─────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
  tenantCode: string
}

export interface AuthenticatedUser {
  id: string
  email: string
  role: string
  tenantId: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  /** Lifetime of the access token in seconds */
  expiresIn: number
}

export interface LoginResponse extends TokenPair {
  user: AuthenticatedUser
}

export interface RefreshRequest {
  refreshToken: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface PasswordResetRequest {
  token: string
  newPassword: string
}

// ── Database row shapes ───────────────────────────────────────────────────────

/** Row returned from the `users` external table (no FK, read via external ID) */
export interface User {
  id: string
  email: string
  passwordHash: string
  role: string
  tenantId: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface SessionData {
  id: string
  userId: string
  tenantId: string
  refreshTokenHash: string
  deviceInfo: Record<string, unknown> | null
  ipAddress: string | null
  userAgent: string | null
  expiresAt: Date
  revokedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateSessionData {
  userId: string
  tenantId: string
  refreshTokenHash: string
  deviceInfo?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  expiresAt: Date
}

export interface PasswordReset {
  id: string
  userId: string
  tenantId: string
  tokenHash: string
  expiresAt: Date
  usedAt: Date | null
  createdAt: Date
  updatedAt: Date
}
