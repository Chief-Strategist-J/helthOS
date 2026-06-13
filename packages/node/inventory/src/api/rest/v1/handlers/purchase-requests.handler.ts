import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { getTenantId, parsePagination } from '../../../../shared/utils';
import { AppError, ValidationError } from '../../../../shared/errors';

const PurchaseRequestStatusSchema = z.enum([
  'draft', 'submitted', 'approved', 'ordered', 'received', 'rejected',
]);

const CreatePurchaseRequestSchema = z.object({
  requestedBy: z.string().uuid().optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        quantityRequested: z.number().positive(),
        notes: z.string().optional(),
      }),
    )
    .min(1, 'At least one item is required'),
});

const UpdateStatusSchema = z.object({
  status: PurchaseRequestStatusSchema,
  notes: z.string().optional(),
});

function sendError(reply: FastifyReply, err: unknown): FastifyReply {
  if (err instanceof AppError) {
    return reply.status(err.statusCode).send({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  return reply.status(500).send({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}

export async function listPurchaseRequestsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, unknown>;
    const { page, limit } = parsePagination(query);

    const statusResult = PurchaseRequestStatusSchema.safeParse(query['status']);

    const { purchaseService } = getContainer();
    const result = await purchaseService.listRequests({
      tenantId,
      status: statusResult.success ? statusResult.data : undefined,
      page,
      limit,
    });

    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getPurchaseRequestHandler(
  request: FastifyRequest<{ Params: { requestId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { requestId } = request.params;
    const { purchaseService } = getContainer();
    const pr = await purchaseService.getRequest(requestId, tenantId);
    return reply.status(200).send({ data: pr });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function createPurchaseRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const parsed = CreatePurchaseRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', {
        issues: parsed.error.issues,
      });
    }

    const { purchaseService } = getContainer();
    const pr = await purchaseService.createRequest({ ...parsed.data, tenantId });
    return reply.status(201).send({ data: pr });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function updatePurchaseRequestStatusHandler(
  request: FastifyRequest<{ Params: { requestId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { requestId } = request.params;
    const parsed = UpdateStatusSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', {
        issues: parsed.error.issues,
      });
    }

    const { purchaseService } = getContainer();
    const pr = await purchaseService.updateRequestStatus(requestId, tenantId, parsed.data);
    return reply.status(200).send({ data: pr });
  } catch (err) {
    return sendError(reply, err);
  }
}
