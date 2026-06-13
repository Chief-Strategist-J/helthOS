import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { DispensingService } from '../../../../features/dispensing/service';
import { AppError } from '../../../../shared/errors';
import { parsePagination } from '../../../../shared/utils';

const dispenseItemSchema = z.object({
  prescriptionItemId: z.string().uuid().optional(),
  drugName: z.string().min(1),
  quantityDispensed: z.number().positive(),
  batchId: z.string().uuid().optional(),
  stockItemId: z.string().uuid().optional(),
  notes: z.string().optional(),
});

const dispenseBodySchema = z.object({
  dispensedBy: z.string().uuid(),
  patientId: z.string().uuid().optional(),
  notes: z.string().optional(),
  status: z.enum(['full', 'partial']).optional().default('full'),
  items: z.array(dispenseItemSchema).min(1),
});

export class DispensingHandler {
  constructor(private readonly dispensingService: DispensingService) {}

  getQueue = async (
    request: FastifyRequest<{
      Querystring: { status?: string; page?: string; limit?: string };
    }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const { page, limit } = parsePagination(request.query);
    const { status } = request.query;

    try {
      const result = await this.dispensingService.getDispensingQueue(
        tenantId,
        { status, page, limit },
      );
      return reply.status(200).send(result);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  dispensePrescription = async (
    request: FastifyRequest<{
      Params: { prescriptionId: string };
      Body: unknown;
    }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    const parsed = dispenseBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
      });
    }

    const { prescriptionId } = request.params;
    const { dispensedBy, patientId, notes, status, items } = parsed.data;

    try {
      const dispense = await this.dispensingService.dispense(
        tenantId,
        prescriptionId,
        items,
        dispensedBy,
        { patientId, notes, status },
      );
      return reply.status(201).send(dispense);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  getDispense = async (
    request: FastifyRequest<{ Params: { dispenseId: string } }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tenantId = request.headers['x-tenant-id'] as string;
    if (!tenantId) {
      return reply.status(400).send({ error: 'MISSING_TENANT', message: 'x-tenant-id header required' });
    }

    try {
      const dispense = await this.dispensingService.getDispense(
        tenantId,
        request.params.dispenseId,
      );
      return reply.status(200).send(dispense);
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
