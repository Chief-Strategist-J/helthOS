import { NodeSDK } from '@opentelemetry/sdk-node'
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'

// T-1: OTEL must be initialised before any other imports so instrumentation patches
// are in place before the libraries they wrap are loaded.
const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME ?? 'node.auth',
  instrumentations: [getNodeAutoInstrumentations()],
})
sdk.start()

// Import app components after OTEL is running
import Fastify from 'fastify'
import fastifyJwt from '@fastify/jwt'
import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyRateLimit from '@fastify/rate-limit'
import { authRouter } from './api/rest/v1/router'
import { createContainer } from './shared/di'

const PORT = parseInt(process.env.PORT ?? '3001', 10)
const HOST = process.env.HOST ?? '0.0.0.0'

async function bootstrap(): Promise<void> {
  const container = createContainer()

  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      transport:
        process.env.NODE_ENV === 'development'
          ? { target: 'pino-pretty' }
          : undefined,
    },
  })

  // Security headers
  await app.register(fastifyHelmet)

  // CORS
  await app.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN ?? false,
    credentials: true,
  })

  // Global rate limit (stricter per-route limits applied in the router)
  await app.register(fastifyRateLimit, {
    max: 200,
    timeWindow: '1 minute',
  })

  // JWT plugin — used by route handlers via request.jwtVerify()
  await app.register(fastifyJwt, {
    secret: process.env.JWT_SECRET ?? (() => { throw new Error('JWT_SECRET env var is required') })(),
    sign: { expiresIn: process.env.JWT_EXPIRES_IN ?? '15m' },
  })

  // Auth routes
  await app.register(authRouter, { prefix: '/auth', container })

  // Health probe (liveness)
  app.get('/healthz', async (_req, reply) => {
    await reply.code(200).send({ status: 'ok', service: 'node.auth' })
  })

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'Received shutdown signal')
    await app.close()
    await container.db.end()
    await sdk.shutdown()
    process.exit(0)
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))

  await app.listen({ port: PORT, host: HOST })
  app.log.info(`node.auth listening on ${HOST}:${PORT}`)
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal error during bootstrap', err)
  process.exit(1)
})
