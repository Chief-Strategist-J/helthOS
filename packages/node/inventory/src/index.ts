// OTEL instrumentation must be initialised before any other imports.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const otelSdk = new NodeSDK({
  serviceName: process.env['SERVICE_NAME'] ?? 'node.inventory',
  instrumentations: [getNodeAutoInstrumentations()],
});

otelSdk.start();

// Graceful OTEL shutdown.
process.on('SIGTERM', () => {
  otelSdk
    .shutdown()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Error shutting down OTEL SDK', err);
      process.exit(1);
    });
});

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerV1Routes } from './api/rest/v1/router';

async function bootstrap(): Promise<void> {
  const port = parseInt(process.env['PORT'] ?? '3010', 10);
  const databaseUrl = process.env['DATABASE_URL'];

  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  // Database pool.
  const pool = new Pool({ connectionString: databaseUrl });

  // Dependency injection container.
  buildContainer(pool);

  // Fastify instance.
  const app = Fastify({
    logger: {
      level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    },
  });

  // Security headers.
  await app.register(helmet, { global: true });

  // CORS.
  await app.register(cors, {
    origin: process.env['CORS_ORIGIN'] ?? '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Health check — not versioned, no tenant required.
  app.get('/health', async (_req, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'node.inventory' });
  });

  // V1 REST routes.
  await app.register(
    async (instance) => {
      await registerV1Routes(instance);
    },
    { prefix: '/api/v1' },
  );

  // Graceful shutdown.
  const shutdown = async (): Promise<void> => {
    app.log.info('Shutting down...');
    await app.close();
    await pool.end();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`HealthOS Inventory service listening on port ${port}`);
}

bootstrap().catch((err) => {
  console.error('Fatal error during bootstrap', err);
  process.exit(1);
});
