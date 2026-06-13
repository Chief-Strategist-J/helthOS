// OTEL must be initialized before any other imports to ensure proper instrumentation
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  serviceName: process.env['SERVICE_NAME'] ?? 'node.appointments',
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerV1Routes } from './api/rest/v1/router';

const PORT = parseInt(process.env['PORT'] ?? '3005', 10);
const DATABASE_URL = process.env['DATABASE_URL'];

if (!DATABASE_URL) {
  console.error('FATAL: DATABASE_URL environment variable is required');
  process.exit(1);
}

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: DATABASE_URL });

  // Verify DB connectivity on startup
  try {
    await pool.query('SELECT 1');
    console.log('Database connection established');
  } catch (err) {
    console.error('FATAL: Cannot connect to database', err);
    process.exit(1);
  }

  buildContainer(pool);

  const app = Fastify({
    logger: {
      level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    },
  });

  await app.register(cors, {
    origin: process.env['CORS_ORIGIN'] ?? '*',
  });

  await app.register(helmet);

  // Health probe
  app.get('/health', async (_req, reply) => {
    await reply.status(200).send({ status: 'ok', service: 'node.appointments' });
  });

  // Register versioned routes
  await app.register(
    async (instance) => {
      await registerV1Routes(instance);
    },
    { prefix: '/api/v1' },
  );

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.status(error.statusCode ?? 500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: error.message,
    });
  });

  const address = await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`HealthOS Appointments service listening at ${address}`);

  // Graceful shutdown
  const shutdown = async (): Promise<void> => {
    app.log.info('Shutting down...');
    await app.close();
    await pool.end();
    await sdk.shutdown();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Unhandled error during startup', err);
  process.exit(1);
});
