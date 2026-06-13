import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { isAppError } from '../../../../shared/errors';

const RecordPaymentSchema = z.object({
  tenantId: z.string().uuid(),
  invoiceId: z.string().uuid(),
  patientId: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(['cash', 'card', 'bank_transfer', 'mobile_money', 'insurance', 'other']),
  reference: z.string().optional(),
  notes: z.string().optional(),
  receivedBy: z.string().uuid(),
});

const ReversePaymentSchema = z.object({
  reason: z.string().min(1),
  authorizedBy: z.string().uuid(),
});

const ListPaymentsQuerySchema = z.object({
  tenantId: z.string().uuid(),
  invoiceId: z.string().uuid().optional(),
  patientId: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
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

export async function listPaymentsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const query = ListPaymentsQuerySchema.parse(request.query);
    const { paymentService } = getContainer();
    const result = await paymentService.listPayments(query);
    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function recordPaymentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const body = RecordPaymentSchema.parse(request.body);
    const { paymentService } = getContainer();
    const payment = await paymentService.recordPayment(body);
    return reply.status(201).send({ data: payment });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getPaymentHandler(
  request: FastifyRequest<{ Params: { paymentId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { paymentId } = request.params;
    const { paymentRepository } = getContainer();
    const payment = await paymentRepository.findById(paymentId);
    if (!payment) {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: `Payment not found: ${paymentId}` },
      });
    }
    return reply.status(200).send({ data: payment });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function reversePaymentHandler(
  request: FastifyRequest<{ Params: { paymentId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const { paymentId } = request.params;
    const body = ReversePaymentSchema.parse(request.body);
    const { paymentService } = getContainer();
    const payment = await paymentService.reversePayment(paymentId, body);
    return reply.status(200).send({ data: payment });
  } catch (err) {
    return sendError(reply, err);
  }
}
