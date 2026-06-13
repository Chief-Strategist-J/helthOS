import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { isAppError } from '../../../../shared/errors';

const ProcessRefundSchema = z.object({
  tenantId: z.string().uuid(),
  paymentId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().min(1),
  processedBy: z.string().uuid(),
});

function sendError(reply: FastifyReply, err: unknown): FastifyReply {
  if (isAppError(err)) {
    return reply.status(err.statusCode).send({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  return reply.status(500).send({
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred' },
  });
}

export async function processRefundHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = ProcessRefundSchema.parse(request.body);
    const { paymentService } = getContainer();
    const refund = await paymentService.processRefund(body);
    return reply.status(201).send({ data: refund });
  } catch (err) {
    return sendError(reply, err);
  }
}
