import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { getTenantId, parsePagination } from '../../../../shared/utils';
import { AppError, ValidationError } from '../../../../shared/errors';

const ItemCategorySchema = z.enum([
  'consumable', 'supply', 'equipment', 'linen', 'stationary', 'other',
]);
const ItemStatusSchema = z.enum(['active', 'inactive', 'discontinued']);

const CreateItemSchema = z.object({
  name: z.string().min(1),
  sku: z.string().optional(),
  category: ItemCategorySchema,
  unit: z.string().optional(),
  reorderLevel: z.number().min(0).optional(),
  location: z.string().optional(),
  description: z.string().optional(),
});

const UpdateItemSchema = z.object({
  name: z.string().min(1).optional(),
  sku: z.string().optional(),
  category: ItemCategorySchema.optional(),
  unit: z.string().optional(),
  reorderLevel: z.number().min(0).optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  status: ItemStatusSchema.optional(),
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

export async function listItemsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, unknown>;
    const { page, limit } = parsePagination(query);

    const categoryResult = ItemCategorySchema.safeParse(query['category']);
    const statusResult = ItemStatusSchema.safeParse(query['status']);

    const { stockService } = getContainer();
    const result = await stockService.listItems({
      tenantId,
      category: categoryResult.success ? categoryResult.data : undefined,
      status: statusResult.success ? statusResult.data : undefined,
      page,
      limit,
    });

    return reply.status(200).send(result);
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function getItemHandler(
  request: FastifyRequest<{ Params: { itemId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { itemId } = request.params;
    const { stockService } = getContainer();
    const item = await stockService.getItem(itemId, tenantId);
    return reply.status(200).send({ data: item });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function createItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const parsed = CreateItemSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', {
        issues: parsed.error.issues,
      });
    }

    const { stockService } = getContainer();
    const item = await stockService.createItem({ ...parsed.data, tenantId });
    return reply.status(201).send({ data: item });
  } catch (err) {
    return sendError(reply, err);
  }
}

export async function updateItemHandler(
  request: FastifyRequest<{ Params: { itemId: string } }>,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { itemId } = request.params;
    const parsed = UpdateItemSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', {
        issues: parsed.error.issues,
      });
    }

    const { stockService } = getContainer();
    const item = await stockService.updateItem(itemId, tenantId, parsed.data);
    return reply.status(200).send({ data: item });
  } catch (err) {
    return sendError(reply, err);
  }
}
