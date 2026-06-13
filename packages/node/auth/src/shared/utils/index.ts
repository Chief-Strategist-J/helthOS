import bcrypt from 'bcrypt'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'

// ── Password hashing ───────────────────────────────────────────────────────────

function getBcryptRounds(): number {
  return parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10)
}

/**
 * Hash a plaintext password using bcrypt.
 */
export async function hashPassword(plaintext: string): Promise<string> {
  const rounds = getBcryptRounds()
  return bcrypt.hash(plaintext, rounds)
}

/**
 * Verify a plaintext password against a stored bcrypt hash.
 */
export async function verifyPassword(
  plaintext: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plaintext, hash)
}

// ── JWT helpers ────────────────────────────────────────────────────────────────

interface JwtPayload {
  sub: string
  tenantId: string
  role: string
  sessionId?: string
  iat?: number
  exp?: number
}

/**
 * Sign a JWT with the application secret.
 */
export function generateJwt(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  expiresIn: string | number = '15m',
): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET env var is required')
  return jwt.sign(payload as object, secret, { expiresIn: expiresIn as any })
}

/**
 * Verify and decode a JWT. Throws if the token is invalid or expired.
 */
export function verifyJwt(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET env var is required')
  return jwt.verify(token, secret) as JwtPayload
}

// ── Secure token generation ────────────────────────────────────────────────────

/**
 * Generate a cryptographically secure random token (hex string).
 * Default byte length is 32 which produces a 64-character hex string.
 */
export function generateSecureToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('hex')
}

/**
 * Compute the SHA-256 hash of a token for safe storage in the database.
 * Only the hash is persisted; the plaintext token is returned to the caller.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}
