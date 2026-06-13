import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { getTenantId } from '../../../../shared/utils';
import { isLabError } from '../../../../shared/errors';

const CreateTestSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  category: z.string().min(1),
  unit: z.string().min(1),
  referenceRange: z.string().min(1),
  turnaroundHours: z.number().int().positive().optional(),
  price: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

const UpdateTestSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  unit: z.string().min(1).optional(),
  referenceRange: z.string().min(1).optional(),
  turnaroundHours: z.number().int().positive().optional(),
  price: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

const ListQuerySchema = z.object({
  category: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

const SearchQuerySchema = z.object({
  q: z.string().min(1),
});

function sendError(reply: FastifyReply, error: unknown) {
  if (isLabError(error)) {
    return reply.status(error.statusCode).send({
      error: error.code,
      message: error.message,
      statusCode: error.statusCode,
    });
  }
  return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'An unexpected error occurred', statusCode: 500 });
}

export async function listTestsHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = getTenantId(request.headers as Record<string, string>) ?? undefined;
    const query = ListQuerySchema.parse(request.query);
    const { catalogService } = getContainer();
    const tests = await catalogService.listTests({ tenantId, ...query });
    return reply.status(200).send(tests);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function searchTestsHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = getTenantId(request.headers as Record<string, string>) ?? undefined;
    const { q } = SearchQuerySchema.parse(request.query);
    const { catalogService } = getContainer();
    const tests = await catalogService.searchTests({ query: q, tenantId, isActive: true });
    return reply.status(200).send(tests);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getTestHandler(
  request: FastifyRequest<{ Params: { testId: string } }>,
  reply: FastifyReply
) {
  try {
    const { testId } = request.params;
    const { catalogService } = getContainer();
    const test = await catalogService.getTest(testId);
    return reply.status(200).send(test);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function createTestHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = getTenantId(request.headers as Record<string, string>) ?? undefined;
    const body = CreateTestSchema.parse(request.body);
    const { catalogService } = getContainer();
    const test = await catalogService.createTest({ tenantId, ...body });
    return reply.status(201).send(test);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function updateTestHandler(
  request: FastifyRequest<{ Params: { testId: string } }>,
  reply: FastifyReply
) {
  try {
    const { testId } = request.params;
    const body = UpdateTestSchema.parse(request.body);
    const { catalogService } = getContainer();
    const test = await catalogService.updateTest(testId, body);
    return reply.status(200).send(test);
  } catch (err) {
    return sendError(reply, err);
  }
}
