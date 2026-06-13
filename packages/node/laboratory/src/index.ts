// OTEL must be initialised before any other imports so instrumentation patches
// are applied at module load time.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME ?? 'node.laboratory',
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerRoutes } from './api/rest/v1/router';

const PORT = parseInt(process.env.PORT ?? '3009', 10);
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://healthos:password@localhost:5432/healthos_laboratory';

async function bootstrap() {
  // Database pool
  const db = new Pool({ connectionString: DATABASE_URL });

  // Verify DB connectivity
  try {
    await db.query('SELECT 1');
    console.log('Database connection established');
  } catch (err) {
    console.error('Failed to connect to database:', err);
    process.exit(1);
  }

  // Wire up dependency injection container
  buildContainer(db);

  // Fastify instance
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      transport:
        process.env.NODE_ENV === 'development'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
    requestIdHeader: 'x-request-id',
    requestIdLogLabel: 'requestId',
  });

  // Core plugins
  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  // Register all routes
  await registerRoutes(app);

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      statusCode: 500,
    });
  });

  // Start server
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`Laboratory service listening on port ${PORT}`);

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully`);
    await app.close();
    await db.end();
    await sdk.shutdown();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Failed to start laboratory service:', err);
  process.exit(1);
});
