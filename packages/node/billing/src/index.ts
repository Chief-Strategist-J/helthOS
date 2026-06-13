// OTEL must be initialized before any other imports to ensure auto-instrumentation
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const otelSdk = new NodeSDK({
  serviceName: process.env['SERVICE_NAME'] ?? 'node.billing',
  instrumentations: [getNodeAutoInstrumentations()],
});

otelSdk.start();

process.on('SIGTERM', () => {
  otelSdk
    .shutdown()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
});

// Application imports come after OTEL setup
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerV1Routes } from './api/rest/v1/router';
import { parsePort } from './shared/utils';

async function main(): Promise<void> {
  const port = parsePort(process.env['PORT'], 3007);
  const databaseUrl = process.env['DATABASE_URL'];

  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  // Database connection pool
  const db = new Pool({ connectionString: databaseUrl });

  // Verify DB connectivity on startup
  try {
    await db.query('SELECT 1');
    console.log('Database connection established');
  } catch (err) {
    console.error('Failed to connect to database:', err);
    process.exit(1);
  }

  // Build dependency injection container
  buildContainer(db);

  // Build Fastify instance
  const app = Fastify({
    logger: {
      level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    },
  });

  // Register plugins
  await app.register(cors, {
    origin: process.env['NODE_ENV'] !== 'production',
  });

  await app.register(helmet);

  // Health check
  app.get('/health', async (_req, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'node.billing' });
  });

  // API v1 routes
  app.register(
    async (instance) => {
      await registerV1Routes(instance);
    },
    { prefix: '/api/v1' },
  );

  // Start server
  try {
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`HealthOS Billing service listening on port ${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error during startup:', err);
  process.exit(1);
});
