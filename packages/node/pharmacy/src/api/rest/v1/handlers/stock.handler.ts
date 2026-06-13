import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { StockService } from '../../../../features/stock-management/service';
import { AppError } from '../../../../shared/errors';
import { parsePagination } from '../../../../shared/utils';

const stockCategoryEnum = z.enum(['drug', 'consumable', 'supply', 'equipment']);

const createStockItemSchema = z.object({
  name: z.string().min(1),
  genericName: z.string().optional(),
  sku: z.string().optional(),
  category: stockCategoryEnum,
  unit: z.string().min(1),
  reorderLevel: z.number().nonnegative().optional(),
  location: z.string().optional(),
  description: z.string().optional(),
});

const updateStockItemSchema = z.object({
  name: z.string().min(1).optional(),
  genericName: z.string().optional(),
  category: stockCategoryEnum.optional(),
  unit: z.string().min(1).optional(),
  reorderLevel: z.number().nonnegative().optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
});

const receiveStockSchema = z.object({
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional(),
  quantity: z.number().positive(),
  unitCost: z.number().nonnegative().optional(),
  supplierId: z.string().uuid().optional(),
});

const adjustStockSchema = z.object({
  quantity: z.number(),
  reason: z.enum(['damage', 'expiry', 'count_correction', 'theft', 'return', 'other']),
  notes: z.string().optional(),
});

export class StockHandler {
  constructor(private readonly stockService: StockService) {}

  listStock = async (
    request: FastifyRequest<{
      Querystring: { category?: string; status?: string; page?: string; limit?: string };
    }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const { page, limit } = parsePagination(request.query);
    const { category, status } = request.query;

    try {
      const result = await this.stockService.listStock(tenantId, {
        category: category as 'drug' | 'consumable' | 'supply' | 'equipment' | undefined,
        status,
        page,
        limit,
      });
      return reply.status(200).send(result);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  getStock = async (
    request: FastifyRequest<{ Params: { stockItemId: string } }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    try {
      const item = await this.stockService.getStock(
        tenantId,
        request.params.stockItemId,
      );
      return reply.status(200).send(item);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  createStockItem = async (
    request: FastifyRequest<{ Body: unknown }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const parsed = createStockItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
      });
    }

    try {
      const item = await this.stockService.createStockItem(
        tenantId,
        parsed.data,
      );
      return reply.status(201).send(item);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  updateStockItem = async (
    request: FastifyRequest<{ Params: { stockItemId: string }; Body: unknown }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const parsed = updateStockItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
      });
    }

    try {
      const item = await this.stockService.updateStockItem(
        tenantId,
        request.params.stockItemId,
        parsed.data,
      );
      return reply.status(200).send(item);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  receiveStock = async (
    request: FastifyRequest<{ Params: { stockItemId: string }; Body: unknown }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const parsed = receiveStockSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
      });
    }

    try {
      const batch = await this.stockService.receiveStock(
        tenantId,
        request.params.stockItemId,
        parsed.data,
      );
      return reply.status(201).send(batch);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  adjustStock = async (
    request: FastifyRequest<{ Params: { stockItemId: string }; Body: unknown }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const parsed = adjustStockSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
      });
    }

    try {
      const item = await this.stockService.adjustStock(
        tenantId,
        request.params.stockItemId,
        parsed.data,
      );
      return reply.status(200).send(item);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  getLowStock = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    try {
      const items = await this.stockService.getLowStockItems(tenantId);
      return reply.status(200).send({ data: items });
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  private handleError(err: unknown, reply: FastifyReply): Promise<void> {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: err.code,
        message: err.message,
      }) as unknown as Promise<void>;
    }
    return reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    }) as unknown as Promise<void>;
  }
}
