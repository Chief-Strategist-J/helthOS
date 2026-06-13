import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { getTenantId, parsePagination } from '../../../../shared/utils';
import { AppError, ValidationError } from '../../../../shared/errors';

const MovementTypeSchema = z.enum([
  'receive', 'dispense', 'transfer', 'adjustment', 'waste', 'return',
]);

const RecordMovementSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().refine((n) => n !== 0, { message: 'quantity must be non-zero' }),
  type: MovementTypeSchema,
  reason: z.string().optional(),
  sourceLocation: z.string().optional(),
  destinationLocation: z.string().optional(),
  referenceId: z.string().uuid().optional(),
  referenceType: z.string().optional(),
  batchId: z.string().uuid().optional(),
  performedBy: z.string().uuid(),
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

export async function listMovementsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, unknown>;
    const { page, limit } = parsePagination(query);

    const movementTypeResult = MovementTypeSchema.safeParse(query['movementType']);

    const fromDate = query['fromDate'] ? new Date(query['fromDate'] as string) : undefined;
    const toDate = query['toDate'] ? new Date(query['toDate'] as string) : undefined;

    const { stockService } = getContainer();
    const result = await stockService.getMovements({
      tenantId,
      itemId: typeof query['itemId'] === 'string' ? query['itemId'] : undefined,
      movementType: movementTypeResult.success ? movementTypeResult.data : undefined,
      fromDate,
      toDate,
      page,
      limit,
    });

    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function recordMovementHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const parsed = RecordMovementSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', {
        issues: parsed.error.issues,
      });
    }

    const { stockService } = getContainer();
    const movement = await stockService.recordMovement({ ...parsed.data, tenantId });
    return reply.status(201).send({ data: movement });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getLowStockHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, unknown>;
    const category = typeof query['category'] === 'string' ? query['category'] : undefined;

    const { stockService } = getContainer();
    const items = await stockService.getLowStockItems(tenantId, category);
    return reply.status(200).send({
      data: items,
      meta: { total: items.length },
    });
  } catch (err) {
    return sendError(reply, err);
  }
}
