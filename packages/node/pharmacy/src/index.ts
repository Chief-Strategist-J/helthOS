// OpenTelemetry must be initialised before any other imports
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME ?? 'node.pharmacy',
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();

// Graceful OTEL shutdown
process.on('SIGTERM', () => {
  sdk
    .shutdown()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
});

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerRoutes } from './api/rest/v1/router';

async function main(): Promise<void> {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
    },
  });

  await app.register(cors, { origin: true });
  await app.register(helmet);

  // Health check
  app.get('/health', async (_req, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'pharmacy' });
  });

  const pool = new Pool({
    connectionString:
      process.env.DATABASE_URL ??
      'postgresql://healthos:password@localhost:5432/healthos_pharmacy',
    max: 10,
  });

  const container = buildContainer(pool);
  await registerRoutes(app, container);

  const port = parseInt(process.env.PORT ?? '3008', 10);
  const host = process.env.HOST ?? '0.0.0.0';

  await app.listen({ port, host });
  app.log.info(`[pharmacy] Listening on ${host}:${port}`);
}

main().catch((err) => {
  console.error('[pharmacy] Fatal startup error:', err);
  process.exit(1);
});
