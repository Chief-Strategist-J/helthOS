// OTEL must be initialized before any other imports
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  serviceName: process.env.SERVICE_NAME ?? 'node.tenants',
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { registerRoutes } from './api/rest/v1/router';
import { container } from './shared/di/index';
import { AppError } from './shared/errors/index';

const PORT = parseInt(process.env.PORT ?? '3002', 10);
const HOST = process.env.HOST ?? '0.0.0.0';

async function bootstrap(): Promise<void> {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      transport:
        process.env.NODE_ENV === 'development'
          ? { target: 'pino-pretty' }
          : undefined,
    },
    requestIdHeader: 'x-request-id',
    genReqId: () => crypto.randomUUID(),
  });

  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.name,
        code: error.code,
        message: error.message,
        details: error.details ?? [],
      });
    }

    if (error.validation) {
      return reply.status(400).send({
        error: 'ValidationError',
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: error.validation,
      });
    }

    app.log.error(error);
    return reply.status(500).send({
      error: 'InternalServerError',
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  // Register all versioned routes
  await registerRoutes(app, container);

  // Health probe (outside versioned prefix)
  app.get('/health', async () => ({
    status: 'ok',
    service: 'node.tenants',
    timestamp: new Date().toISOString(),
  }));

  await app.listen({ port: PORT, host: HOST });
  app.log.info(`node.tenants listening on ${HOST}:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('Fatal error during bootstrap:', err);
  process.exitCode = 1;
  sdk.shutdown().finally(() => process.exit(1));
});

process.on('SIGTERM', async () => {
  await sdk.shutdown();
  process.exit(0);
});
