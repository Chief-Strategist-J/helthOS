// OTEL must be initialized before any other imports that might use instrumented libraries
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const otelSdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME ?? 'node.users',
  instrumentations: [getNodeAutoInstrumentations()],
});

otelSdk.start();

process.on('SIGTERM', async () => {
  await otelSdk.shutdown();
  process.exit(0);
});

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di/index.js';
import { registerRoutes } from './api/rest/v1/router.js';

const PORT = parseInt(process.env.PORT ?? '3003', 10);
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is required');
  process.exit(1);
}

async function main(): Promise<void> {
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

  // Build DI container
  buildContainer(db);

  // Fastify app
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
    },
  });

  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(helmet);

  // Health check
  app.get('/health', async (_request, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'node.users' });
  });

  // Register API routes
  await registerRoutes(app);

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.status(error.statusCode ?? 500).send({
      code: 'INTERNAL_ERROR',
      message: error.message ?? 'An unexpected error occurred',
    });
  });

  // Graceful shutdown
  const shutdown = async (): Promise<void> => {
    app.log.info('Shutting down gracefully...');
    await app.close();
    await db.end();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Start listening
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`HealthOS Users service listening on port ${PORT}`);
}

main().catch((err) => {
  console.error('Fatal error during startup:', err);
  process.exit(1);
});
