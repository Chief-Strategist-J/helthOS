// OTEL must be initialised before any other imports so instrumentation patches run first.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

const otelEndpoint =
  process.env['OTEL_EXPORTER_OTLP_ENDPOINT'] ?? 'http://localhost:4318';
const serviceName = process.env['SERVICE_NAME'] ?? 'node.patients';

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: `${otelEndpoint}/v1/traces` }),
  instrumentations: [getNodeAutoInstrumentations()],
  serviceName,
});

sdk.start();

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';

import { buildContainer } from './shared/di';
import { registerPatientRoutes } from './api/rest/v1/router';

const PORT = parseInt(process.env['PORT'] ?? '3004', 10);
const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgresql://healthos:password@localhost:5432/healthos_patients';

async function bootstrap(): Promise<void> {
  // Database pool
  const db = new Pool({ connectionString: DATABASE_URL });

  // Dependency container
  buildContainer(db);

  // Fastify instance
  const app = Fastify({
    logger: {
      level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    },
  });

  await app.register(cors, { origin: true });
  await app.register(helmet);

  // Health probe
  app.get('/health', async (_req, reply) => {
    await reply.status(200).send({ status: 'ok', service: serviceName });
  });

  // API routes under /api/v1
  await app.register(
    async (prefixed) => {
      await registerPatientRoutes(prefixed);
    },
    { prefix: '/api/v1' },
  );

  // Start listening
  await app.listen({ port: PORT, host: '0.0.0.0' });
  app.log.info(`${serviceName} listening on port ${PORT}`);

  // Graceful shutdown
  const shutdown = async (): Promise<void> => {
    app.log.info('Shutting down...');
    await app.close();
    await db.end();
    await sdk.shutdown();
    process.exit(0);
  };

  process.on('SIGTERM', () => { void shutdown(); });
  process.on('SIGINT', () => { void shutdown(); });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
