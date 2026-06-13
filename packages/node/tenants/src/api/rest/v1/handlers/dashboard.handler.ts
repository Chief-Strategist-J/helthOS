import type { FastifyRequest, FastifyReply, RouteHandlerMethod } from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import type { Container } from '../../../../shared/di/index';

const tracer = trace.getTracer('node.tenants');

export const dashboardHandler = {
  getMetrics(container: Container): RouteHandlerMethod {
    return async (_request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('dashboard.getMetrics', async (span) => {
        try {
          const metrics = await container.tenantService.getPlatformMetrics();
          span.setAttribute('metrics.totalTenants', metrics.totalTenants);
          span.setAttribute('metrics.activeTenants', metrics.activeTenants);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(metrics);
        } catch (err) {
          span.recordException(err as Error);
          span.setStatus({ code: SpanStatusCode.ERROR });
          throw err;
        } finally {
          span.end();
        }
      });
    };
  },
};
