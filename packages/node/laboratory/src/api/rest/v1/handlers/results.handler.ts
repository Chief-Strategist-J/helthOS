import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { requireTenantId } from '../../../../shared/utils';
import { isLabError } from '../../../../shared/errors';

const EnterResultSchema = z.object({
  labOrderId: z.string().uuid(),
  labOrderTestId: z.string().uuid().optional(),
  testId: z.string().uuid(),
  value: z.string().optional(),
  unit: z.string().optional(),
  referenceRange: z.string().optional(),
  flags: z.enum(['normal', 'high', 'low', 'critical', 'abnormal']).optional(),
  notes: z.string().optional(),
  enteredBy: z.string().uuid(),
});

const VerifyResultSchema = z.object({
  verifiedBy: z.string().uuid(),
  isSupervisor: z.boolean(),
});

const ReleaseResultSchema = z.object({
  releasedBy: z.string().uuid(),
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

export async function enterResultHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const tenantId = requireTenantId(request.headers as Record<string, string>);
    const body = EnterResultSchema.parse(request.body);
    const { resultService } = getContainer();
    const result = await resultService.enterResult({ tenantId, ...body });
    return reply.status(201).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getResultsByOrderHandler(
  request: FastifyRequest<{ Params: { orderId: string } }>,
  reply: FastifyReply
) {
  try {
    const { orderId } = request.params;
    const { resultService } = getContainer();
    const results = await resultService.getResultsByOrder(orderId);
    return reply.status(200).send(results);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function verifyResultHandler(
  request: FastifyRequest<{ Params: { resultId: string } }>,
  reply: FastifyReply
) {
  try {
    const { resultId } = request.params;
    const body = VerifyResultSchema.parse(request.body);
    const { resultService } = getContainer();
    const result = await resultService.verifyResult({ resultId, ...body });
    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function releaseResultHandler(
  request: FastifyRequest<{ Params: { resultId: string } }>,
  reply: FastifyReply
) {
  try {
    const { resultId } = request.params;
    const body = ReleaseResultSchema.parse(request.body);
    const { resultService } = getContainer();
    const result = await resultService.releaseResult({ resultId, ...body });
    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}
