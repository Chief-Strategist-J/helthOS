import type { FastifyRequest, FastifyReply, RouteHandlerMethod } from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { z } from 'zod';
import type { Container } from '../../../../shared/di/index';
import { NotFoundError, ValidationError } from '../../../../shared/errors/index';

const tracer = trace.getTracer('node.tenants');

// ── Validation schemas ────────────────────────────────────────────────────────

const listQuerySchema = z.object({
  status: z.enum(['active', 'inactive', 'suspended', 'trial', 'expired']).optional(),
  country: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const createBodySchema = z.object({
  name: z.string().min(2).max(255),
  code: z.string().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Code must be uppercase alphanumeric'),
  country: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  logoUrl: z.string().url().optional(),
  address: z.record(z.unknown()).optional(),
});

const updateBodySchema = createBodySchema
  .omit({ code: true })
  .partial();

const suspendBodySchema = z.object({
  reason: z.string().min(5),
});

const createBranchBodySchema = z.object({
  tenantId: z.string().uuid(),
  name: z.string().min(1).max(255),
  address: z.record(z.unknown()).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  isHeadquarters: z.boolean().default(false),
});

const updateBranchBodySchema = z.object({
  name: z.string().optional(),
  address: z.record(z.unknown()).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  isHeadquarters: z.boolean().optional(),
});

const branchListQuerySchema = z.object({
  tenantId: z.string().uuid(),
  status: z.enum(['active', 'inactive']).optional(),
});

// ── Handler factory ───────────────────────────────────────────────────────────

export const tenantsHandler = {
  list(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.list', async (span) => {
        try {
          const query = listQuerySchema.safeParse(request.query);
          if (!query.success) {
            throw new ValidationError('Invalid query parameters', query.error.issues);
          }

          const { page, limit, ...filters } = query.data;
          const offset = (page - 1) * limit;
          span.setAttribute('tenants.filter.status', filters.status ?? 'all');

          const result = await container.tenantService.listTenants(filters, { limit, offset });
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
      return tracer.startActiveSpan('tenants.create', async (span) => {
        try {
          const body = createBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          span.setAttribute('tenant.code', body.data.code);
          const tenant = await container.tenantService.createTenant(body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(201).send(tenant);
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
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.getOne', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);
          const tenant = await container.tenantService.getTenant(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(tenant);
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
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.update', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);

          const body = updateBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          const tenant = await container.tenantService.updateTenant(id, body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(tenant);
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

  remove(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.delete', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);
          await container.tenantService.deleteTenant(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(204).send();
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

  activate(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.activate', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);
          await container.tenantService.activateTenant(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ success: true, message: 'Tenant activated' });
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
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.suspend', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);

          const body = suspendBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Reason is required', body.error.issues);
          }

          await container.tenantService.suspendTenant(id, body.data.reason);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ success: true, message: 'Tenant suspended' });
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

  reactivate(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('tenants.reactivate', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('tenant.id', id);
          await container.tenantService.reactivateTenant(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send({ success: true, message: 'Tenant reactivated' });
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

  // ── Branch handlers (tenant-scoped, lives in tenants handler) ──────────────

  listBranches(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('branches.list', async (span) => {
        try {
          const query = branchListQuerySchema.safeParse(request.query);
          if (!query.success) {
            throw new ValidationError('Invalid query parameters', query.error.issues);
          }

          span.setAttribute('tenant.id', query.data.tenantId);
          const result = await container.tenantService.listBranches(query.data);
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

  createBranch(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('branches.create', async (span) => {
        try {
          const body = createBranchBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          span.setAttribute('tenant.id', body.data.tenantId);
          const branch = await container.tenantService.createBranch(body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(201).send(branch);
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

  getBranch(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('branches.getOne', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('branch.id', id);
          const branch = await container.tenantService.getBranch(id);
          if (!branch) throw new NotFoundError('Branch', id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(branch);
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

  updateBranch(container: Container): RouteHandlerMethod {
    return async (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => {
      return tracer.startActiveSpan('branches.update', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('branch.id', id);

          const body = updateBranchBodySchema.safeParse(request.body);
          if (!body.success) {
            throw new ValidationError('Invalid request body', body.error.issues);
          }

          const branch = await container.tenantService.updateBranch(id, body.data);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(200).send(branch);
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

  deleteBranch(container: Container): RouteHandlerMethod {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      return tracer.startActiveSpan('branches.delete', async (span) => {
        try {
          const { id } = request.params as any;
          span.setAttribute('branch.id', id);
          await container.tenantService.deleteBranch(id);
          span.setStatus({ code: SpanStatusCode.OK });
          return reply.status(204).send();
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
