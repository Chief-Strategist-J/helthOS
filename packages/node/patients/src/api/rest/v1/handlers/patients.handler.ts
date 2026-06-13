import { FastifyRequest, FastifyReply } from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { AppError } from '../../../../shared/errors';

const tracer = trace.getTracer('patients-handler');

// ─── Validation schemas ────────────────────────────────────────────────────

const GenderSchema = z.enum(['male', 'female', 'other', 'prefer_not_to_say']);
const BloodTypeSchema = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const StatusSchema = z.enum(['active', 'inactive', 'deceased', 'merged']);

const AddressSchema = z
  .object({
    line1: z.string().optional(),
    line2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
  })
  .optional();

const EmergencyContactSchema = z
  .object({
    name: z.string().optional(),
    relationship: z.string().optional(),
    phone: z.string().optional(),
  })
  .optional();

const InsuranceSchema = z
  .object({
    provider: z.string().optional(),
    policyNumber: z.string().optional(),
    groupNumber: z.string().optional(),
    holderName: z.string().optional(),
  })
  .optional();

const CreatePatientSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  middleName: z.string().max(100).optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dob must be YYYY-MM-DD'),
  gender: GenderSchema,
  bloodType: BloodTypeSchema.optional(),
  phone: z.string().min(1),
  email: z.string().email().optional(),
  address: AddressSchema,
  emergencyContact: EmergencyContactSchema,
  insurance: InsuranceSchema,
  allergies: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

const UpdatePatientSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  middleName: z.string().max(100).optional(),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'dob must be YYYY-MM-DD')
    .optional(),
  gender: GenderSchema.optional(),
  bloodType: BloodTypeSchema.optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional(),
  address: AddressSchema,
  emergencyContact: EmergencyContactSchema,
  insurance: InsuranceSchema,
  allergies: z.array(z.string()).optional(),
  status: StatusSchema.optional(),
  notes: z.string().optional(),
});

const SearchParamsSchema = z.object({
  q: z.string().optional(),
  status: StatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const DuplicateCheckSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

// ─── Helpers ──────────────────────────────────────────────────────────────

function getTenantId(request: FastifyRequest, reply: FastifyReply): string | null {
  const tenantId = (request.headers['x-tenant-id'] as string) ?? '';
  if (!tenantId) {
    void reply.status(401).send({
      error: 'UNAUTHORIZED',
      message: 'Missing x-tenant-id header',
      statusCode: 401,
    });
    return null;
  }
  return tenantId;
}

function handleError(err: unknown, reply: FastifyReply): void {
  if (err instanceof AppError) {
    void reply.status(err.statusCode).send({
      error: err.code,
      message: err.message,
      statusCode: err.statusCode,
    });
    return;
  }
  void reply.status(500).send({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
    statusCode: 500,
  });
}

// ─── Handlers ─────────────────────────────────────────────────────────────

export async function listPatientsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('GET /patients');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const parsed = SearchParamsSchema.safeParse(request.query);
    if (!parsed.success) {
      void reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
        statusCode: 400,
      });
      return;
    }

    const { page, pageSize, ...params } = parsed.data;
    const { patientService } = getContainer();
    const result = await patientService.searchPatients(tenantId, params, { page, pageSize });

    void reply.status(200).send(result);
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}

export async function createPatientHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('POST /patients');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const parsed = CreatePatientSchema.safeParse(request.body);
    if (!parsed.success) {
      void reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
        statusCode: 400,
      });
      return;
    }

    const { patientService } = getContainer();

    // Run duplicate check before creating
    const dupResult = await patientService.checkDuplicates(tenantId, {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      dob: parsed.data.dob,
      phone: parsed.data.phone,
    });

    if (dupResult.possibleDuplicates.length > 0) {
      void reply.status(409).send({
        message: 'Possible duplicate patients detected. Review before proceeding.',
        possibleDuplicates: dupResult.possibleDuplicates,
      });
      return;
    }

    const patient = await patientService.createPatient(tenantId, parsed.data);
    span.setAttributes({ 'patient.id': patient.id });

    void reply.status(201).send({ data: patient });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}

export async function getPatientHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('GET /patients/:id');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const { id } = request.params;
    span.setAttributes({ 'patient.id': id });

    const { patientService } = getContainer();
    const patient = await patientService.getPatient(id, tenantId);

    void reply.status(200).send({ data: patient });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}

export async function updatePatientHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('PUT /patients/:id');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const { id } = request.params;
    span.setAttributes({ 'patient.id': id });

    const parsed = UpdatePatientSchema.safeParse(request.body);
    if (!parsed.success) {
      void reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
        statusCode: 400,
      });
      return;
    }

    const { patientService } = getContainer();
    const patient = await patientService.updatePatient(id, tenantId, parsed.data);

    void reply.status(200).send({ data: patient });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}

export async function getPatientTimelineHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('GET /patients/:id/timeline');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const { id } = request.params;
    span.setAttributes({ 'patient.id': id });

    const { patientService } = getContainer();
    const timeline = await patientService.getTimeline(id, tenantId);

    void reply.status(200).send({ data: timeline });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}

export async function checkDuplicateHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const span = tracer.startSpan('POST /patients/check-duplicate');
  try {
    const tenantId = getTenantId(request, reply);
    if (!tenantId) return;

    const parsed = DuplicateCheckSchema.safeParse(request.body);
    if (!parsed.success) {
      void reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: parsed.error.message,
        statusCode: 400,
      });
      return;
    }

    const { patientService } = getContainer();
    const result = await patientService.checkDuplicates(tenantId, parsed.data);

    void reply.status(200).send(result);
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    handleError(err, reply);
  } finally {
    span.end();
  }
}
