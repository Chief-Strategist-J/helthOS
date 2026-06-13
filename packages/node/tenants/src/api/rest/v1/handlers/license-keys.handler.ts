import type { FastifyRequest, FastifyReply, RouteHandlerMethod } from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { z } from 'zod';
import type { Container } from '../../../../shared/di/index';
import { ValidationError } from '../../../../shared/errors/index';

const tracer = trace.getTracer('node.tenants');

// ── Validation schemas ────────────────────────────────────────────────────────

const listQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  status: z.enum(['active', 'expired', 'revoked', 'pending']).optional(),
});

const generateBodySchema = z.object({
  tenantId: z.string().uuid(),
  subscriptionId: z.string().uuid().optional(),
  maxUsers: z.number().int().min(1),
  maxBranches: z.number().int().min(1),
  expiresAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

const revokeBodySchema = z.object({
  reason: z.string().min(5),
});

// ── Handler factory ───────────────────────────────────────────────────────────

export const licenseKeysHandler = {
  list(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('licenseKeys.list', async (span) => {
        try {
          const query = listQuerySchema.safeParse(request.query);
          if (!query.success) {
            throw new ValidationError('Invalid query parameters', query.error.issues);
          }

          if (query.data.tenantId) {
            span.setAttribute('tenant.id', query.data.tenantId);
          }

          const keys = await container.licenseService.listKeys(query.data.tenantId);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ data: keys, total: keys.length });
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

  generate(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('licenseKeys.generate', async (span) => {
        try {
          const body = generateBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          span.setAttribute('tenant.id', body.data.tenantId);
          span.setAttribute('license.maxUsers', body.data.maxUsers);
          span.setAttribute('license.maxBranches', body.data.maxBranches);

          const result = await container.licenseService.generateKey(body.data);

          // Do NOT log or set the raw licenseKey as span attribute (security: no secrets in traces)
          span.setAttribute('license.id', result.record.id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(201).send(result);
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

  revoke(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('licenseKeys.revoke', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('license.id', id);

          const body = revokeBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Reason is required', body.error.issues);
          }

          await container.licenseService.revokeKey(id, body.data.reason);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ success: true, message: 'License key revoked' });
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

  regenerate(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('licenseKeys.regenerate', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('license.id', id);

          const result = await container.licenseService.regenerateKey(id);
          span.setAttribute('license.newId', result.record.id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(result);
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
