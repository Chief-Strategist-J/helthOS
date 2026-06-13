// OpenTelemetry must be initialised before any other imports so instrumentation
// can patch modules at require-time.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

const otelEndpoint =
  process.env['OTEL_EXPORTER_OTLP_ENDPOINT'] ?? 'http://localhost:4318';
const serviceName = process.env['SERVICE_NAME'] ?? 'node.clinical';

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: serviceName,
  }),
  traceExporter: new OTLPTraceExporter({ url: `${otelEndpoint}/v1/traces` }),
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

// ── Application bootstrap ─────────────────────────────────────────────────

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Pool } from 'pg';
import { buildContainer } from './shared/di';
import { registerV1Routes } from './api/rest/v1/router';

const PORT = parseInt(process.env['PORT'] ?? '3006', 10);
const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgresql://healthos:password@localhost:5432/healthos_clinical';

async function bootstrap() {
  const pool = new Pool({ connectionString: DATABASE_URL });

  // Verify DB connectivity at startup
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error('[clinical] Failed to connect to database:', err);
    process.exit(1);
  }

  const container = buildContainer(pool);

  const app = Fastify({
    logger: {
      level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    },
  });

  await app.register(cors, { origin: true });
  await app.register(helmet);

  app.get('/health', async () => ({
    status: 'ok',
    service: serviceName,
    timestamp: new Date().toISOString(),
  }));

  await registerV1Routes(app, container);

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  await app.listen({ port: PORT, host: '0.0.0.0' });
  app.log.info(`[clinical] Service listening on port ${PORT}`);

  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}, shutting down...`);
    await app.close();
    await pool.end();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[clinical] Fatal startup error:', err);
  process.exit(1);
});
