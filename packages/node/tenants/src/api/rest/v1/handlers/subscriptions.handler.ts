import type { FastifyRequest, FastifyReply, RouteHandlerMethod } from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { z } from 'zod';
import type { Container } from '../../../../shared/di/index';
import { ValidationError } from '../../../../shared/errors/index';

const tracer = trace.getTracer('node.tenants');

// ── Validation schemas ────────────────────────────────────────────────────────

const listQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  status: z.enum(['active', 'trial', 'suspended', 'expired', 'cancelled']).optional(),
  plan: z.enum(['trial', 'starter', 'professional', 'enterprise']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const createBodySchema = z.object({
  tenantId: z.string().uuid(),
  plan: z.enum(['trial', 'starter', 'professional', 'enterprise']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  autoRenew: z.boolean().default(true),
  gracePeriodDays: z.number().int().min(0).default(7),
  notes: z.string().optional(),
});

const updateBodySchema = z.object({
  plan: z.enum(['trial', 'starter', 'professional', 'enterprise']).optional(),
  billingCycle: z.enum(['monthly', 'yearly']).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  autoRenew: z.boolean().optional(),
  gracePeriodDays: z.number().int().min(0).optional(),
  notes: z.string().optional(),
});

const suspendBodySchema = z.object({
  reason: z.string().min(5),
});

// ── Handler factory ───────────────────────────────────────────────────────────

export const subscriptionsHandler = {
  list(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('subscriptions.list', async (span) => {
        try {
          const query = listQuerySchema.safeParse(request.query);
          if (!query.success) {
            throw new ValidationError('Invalid query parameters', query.error.issues);
          }

          const { page, limit, ...filters } = query.data;
          const offset = (page - 1) * limit;

          if (filters.tenantId) span.setAttribute('tenant.id', filters.tenantId);
          span.setAttribute('subscription.filter.status', filters.status ?? 'all');

          const result = await container.subscriptionService.listSubscriptions(
            filters,
            { limit, offset },
          );
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ ...result, page, limit });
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

  create(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('subscriptions.create', async (span) => {
        try {
          const body = createBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          span.setAttribute('tenant.id', body.data.tenantId);
          span.setAttribute('subscription.plan', body.data.plan);

          const subscription = await container.subscriptionService.createSubscription(body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(201).send(subscription);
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

  getOne(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('subscriptions.getOne', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('subscription.id', id);

          const subscription = await container.subscriptionService.getById(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(subscription);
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

  update(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('subscriptions.update', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('subscription.id', id);

          const body = updateBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          const subscription = await container.subscriptionService.updateSubscription(id, body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(subscription);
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

  renew(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('subscriptions.renew', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('subscription.id', id);

          const subscription = await container.subscriptionService.renewSubscription(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(subscription);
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

  suspend(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('subscriptions.suspend', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('subscription.id', id);

          const body = suspendBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Reason is required', body.error.issues);
          }

          await container.subscriptionService.suspendSubscription(id, body.data.reason);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ success: true, message: 'Subscription suspended' });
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
