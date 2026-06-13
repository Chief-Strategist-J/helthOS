import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { EncounterService } from '../../../../features/encounter-management/service';
import { isAppError } from '../../../../shared/errors';
import { parsePaginationParams } from '../../../../shared/utils';

const VitalsSchema = z.object({
  bloodPressure: z.string().optional(),
  pulse: z.number().optional(),
  temperature: z.number().optional(),
  respiratoryRate: z.number().optional(),
  oxygenSaturation: z.number().optional(),
  weight: z.number().optional(),
  height: z.number().optional(),
  bmi: z.number().optional(),
});

const CreateEncounterSchema = z.object({
  patientId: z.string().uuid(),
  providerId: z.string().uuid(),
  appointmentId: z.string().uuid().optional(),
  departmentId: z.string().uuid(),
  encounterType: z.enum(['outpatient', 'inpatient', 'emergency', 'day_case']),
  chiefComplaint: z.string().optional(),
  vitals: VitalsSchema.optional(),
});

const UpdateEncounterSchema = z.object({
  chiefComplaint: z.string().optional(),
  vitals: VitalsSchema.optional(),
  examinationNotes: z.string().optional(),
  treatmentPlan: z.string().optional(),
  followUpDate: z.string().optional(),
  status: z.enum(['draft', 'in_progress']).optional(),
});

const FinalizeSchema = z.object({
  finalizedBy: z.string().uuid(),
});

const DischargeSchema = z.object({
  dischargeNotes: z.string().min(1),
});

const AddDiagnosisSchema = z.object({
  icd10Code: z.string().optional(),
  description: z.string().min(1),
  diagnosisType: z.enum(['primary', 'secondary', 'provisional']).optional(),
  notes: z.string().optional(),
  createdBy: z.string().uuid().optional(),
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

export function buildEncountersHandler(service: EncounterService) {
  return {
    async listEncounters(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const query = request.query as Record<string, string | undefined>;
        const { limit, offset } = parsePaginationParams(query);
        const result = await service.listEncounters({
          tenantId,
          patientId: query['patientId'],
          providerId: query['providerId'],
          status: query['status'] as any,
          limit,
          offset,
        });
        return reply.status(200).send(result);
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async createEncounter(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const body = CreateEncounterSchema.parse(request.body);
        const encounter = await service.createEncounter({ ...body, tenantId });
        return reply.status(201).send({ data: encounter });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async getEncounter(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const encounter = await service.getEncounter(encounterId, tenantId);
        return reply.status(200).send({ data: encounter });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async updateEncounter(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const body = UpdateEncounterSchema.parse(request.body);
        const encounter = await service.updateEncounter(encounterId, tenantId, body);
        return reply.status(200).send({ data: encounter });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async finalizeEncounter(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const body = FinalizeSchema.parse(request.body);
        const encounter = await service.finalizeEncounter(
          encounterId,
          tenantId,
          body.finalizedBy
        );
        return reply.status(200).send({ data: encounter });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async dischargeEncounter(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const body = DischargeSchema.parse(request.body);
        const encounter = await service.dischargeEncounter(
          encounterId,
          tenantId,
          body.dischargeNotes
        );
        return reply.status(200).send({ data: encounter });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async listDiagnoses(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const diagnoses = await service.getDiagnoses(encounterId, tenantId);
        return reply.status(200).send({ data: diagnoses });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async addDiagnosis(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId } = request.params as { encounterId: string };
        const body = AddDiagnosisSchema.parse(request.body);
        const diagnosis = await service.addDiagnosis({
          ...body,
          encounterId,
          tenantId,
        });
        return reply.status(201).send({ data: diagnosis });
      } catch (err) {
        return handleError(err, reply);
      }
    },

    async removeDiagnosis(request: FastifyRequest, reply: FastifyReply) {
      try {
        const tenantId = getTenantId(request);
        const { encounterId, diagnosisId } = request.params as {
          encounterId: string;
          diagnosisId: string;
        };
        await service.removeDiagnosis(diagnosisId, encounterId, tenantId);
        return reply.status(204).send();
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
