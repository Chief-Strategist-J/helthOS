// ── Base application error ─────────────────────────────────────────────────────

/**
 * Base error class for all application-layer errors.
 * All subclasses carry an HTTP status code so that route handlers can map
 * them to the correct HTTP response without additional logic.
 */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message)
    this.name = this.constructor.name
    // Restore prototype chain (required when extending built-ins in TypeScript)
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

// ── Auth-specific error codes ──────────────────────────────────────────────────

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'  // Wrong email/password combination
  | 'TOKEN_EXPIRED'        // JWT access token has expired
  | 'TOKEN_INVALID'        // Token signature invalid or session revoked
  | 'SESSION_NOT_FOUND'    // Session record does not exist
  | 'USER_NOT_FOUND'       // User record does not exist
  | 'USER_INACTIVE'        // User account has been deactivated
  | 'RESET_TOKEN_INVALID'  // Password reset token is invalid or expired
  | 'RESET_TOKEN_USED'     // Password reset token has already been consumed

/**
 * Authentication and authorisation errors (4xx).
 */
export class AuthError extends AppError {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
    httpStatus: 400 | 401 | 403 | 404 | 409 = 401,
  ) {
    super(code, message, httpStatus)
  }
}

// ── Validation error ───────────────────────────────────────────────────────────

/**
 * Request payload validation error (400).
 */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly details?: unknown,
  ) {
    super('VALIDATION_ERROR', message, 400)
  }
}

// ── Not found error ────────────────────────────────────────────────────────────

/**
 * Resource not found error (404).
 */
export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const msg = id ? `${resource} with id "${id}" not found` : `${resource} not found`
    super('NOT_FOUND', msg, 404)
  }
}

// ── Conflict error ─────────────────────────────────────────────────────────────

/**
 * Conflict / duplicate resource error (409).
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409)
  }
}
