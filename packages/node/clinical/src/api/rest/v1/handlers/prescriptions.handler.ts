import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrescriptionService } from '../../../../features/prescription-management/service';
import { isAppError } from '../../../../shared/errors';
import { parsePaginationParams } from '../../../../shared/utils';

const PrescriptionItemSchema = z.object({
  drugName: z.string().min(1),
  genericName: z.string().optional(),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  duration: z.string().min(1),
  route: z.string().optional(),
  instructions: z.string().optional(),
  refillCount: z.number().int().min(0).default(0),
  substitutionAllowed: z.boolean().default(true),
});

const CreatePrescriptionSchema = z.object({
  encounterId: z.string().uuid(),
  patientId: z.string().uuid(),
  prescribedById: z.string().uuid(),
  notes: z.string().optional(),
  items: z.array(PrescriptionItemSchema).min(1),
});

function getTenantId(request: FastifyRequest): string {
  const tenantId = (request.headers as Record<string, string>)['x-tenant-id'];
  if (!tenantId) {
    throw Object.assign(new Error('x-tenant-id header is required'), {
      statusCode: 400,
      code: 'MISSING_TENANT',
    });
  }
  return tenantId;
}

export function buildPrescriptionsHandler(service: PrescriptionService) {
  return {
    async listPrescriptions(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const query = request.query as Record<string, string | undefined>;
        const { limit, offset } = parsePaginationParams(query);
        const result = await service.listPrescriptions({
          tenantId,
          encounterId: query['encounterId'],
          patientId: query['patientId'],
          status: query['status'] as any,
          limit,
          offset,
        });
        return reply.status(200).send(result);
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async createPrescription(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const body = CreatePrescriptionSchema.parse(request.body);
        const prescription = await service.createPrescription({
          ...body,
          tenantId,
        });
        return reply.status(201).send({ data: prescription });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async sendToPharmacy(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { prescriptionId } = request.params as { prescriptionId: string };
        const prescription = await service.sendToPharmacy(prescriptionId, tenantId);
        return reply.status(200).send({ data: prescription });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async cancelPrescription(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { prescriptionId } = request.params as { prescriptionId: string };
        const prescription = await service.cancelPrescription(
          prescriptionId,
          tenantId
        );
        return reply.status(200).send({ data: prescription });
      } catch (err) {
        return handleError(err, reply);
      }
    },
  };
}

function handleError(err: unknown, reply: FastifyReply) {
  if (isAppError(err)) {
    return reply.status(err.statusCode).send({
      error: err.code,
      message: err.message,
      details: err.details,
    });
  }
  if (err instanceof z.ZodError) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: err.errors,
    });
  }
  const anyErr = err as any;
  if (anyErr?.statusCode) {
    return reply.status(anyErr.statusCode).send({
      error: anyErr.code ?? 'ERROR',
      message: anyErr.message,
    });
  }
  return reply.status(500).send({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  });
}
