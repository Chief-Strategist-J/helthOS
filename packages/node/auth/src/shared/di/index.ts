import { Pool } from 'pg'
import { AuthRepository } from '../../features/authentication/repository'
import { AuthService } from '../../features/authentication/service'

// ── DI container type ─────────────────────────────────────────────────────────

export interface Container {
  db: Pool
  authRepo: AuthRepository
  authService: AuthService
}

// ── Factory ───────────────────────────────────────────────────────────────────

/**
 * Wire up the dependency graph for the auth service.
 *
 * Call once at application startup. All dependencies are singletons within
 * the lifetime of the process. The `db` Pool manages its own connection pool;
 * call `container.db.end()` on graceful shutdown.
 */
export function createContainer(): Container {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var is required')
  }

  const db = new Pool({
    connectionString: databaseUrl,
    // Conservative pool settings for Stage 0; tune for production load
    max: parseInt(process.env.PG_POOL_MAX ?? '10', 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  })

  // Propagate unexpected pool errors rather than silently swallowing them
  db.on('error', (err: Error) => {
    console.error('Unexpected pg pool error', err)
  })

  const authRepo = new AuthRepository(db)
  const authService = new AuthService(authRepo)

  return { db, authRepo, authService }
}
