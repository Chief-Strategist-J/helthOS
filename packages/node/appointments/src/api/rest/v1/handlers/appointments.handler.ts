import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getContainer } from '../../../../shared/di';
import { isAppError } from '../../../../shared/errors';
import { parseIntParam } from '../../../../shared/utils';
import { AppointmentFilters } from '../../../../features/scheduling/types';

const createSchema = z.object({
  patientId: z.string().uuid(),
  providerId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  appointmentType: z
    .enum(['consultation', 'follow_up', 'procedure', 'emergency', 'telemedicine'])
    .optional(),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  reason: z.string().optional(),
  notes: z.string().optional(),
  createdBy: z.string().uuid().optional(),
});

const updateSchema = z.object({
  notes: z.string().optional(),
  reason: z.string().optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
});

const cancelSchema = z.object({
  reason: z.string().min(1),
});

const rescheduleSchema = z.object({
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  reason: z.string().optional(),
});

function getTenantId(request: FastifyRequest): string {
  const tenantId = (request.headers['x-tenant-id'] as string) ?? '';
  if (!tenantId) {
    throw Object.assign(new Error('Missing x-tenant-id header'), { statusCode: 400 });
  }
  return tenantId;
}

function handleError(reply: FastifyReply, error: unknown): FastifyReply {
  if (isAppError(error)) {
    return reply.status(error.statusCode).send({ error: error.code, message: error.message });
  }
  const err = error as Error & { statusCode?: number };
  const statusCode = err.statusCode ?? 500;
  return reply.status(statusCode).send({ error: 'INTERNAL_ERROR', message: err.message });
}

export async function listAppointmentsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, string>;
    const filters: AppointmentFilters = {
      providerId: query['providerId'],
      patientId: query['patientId'],
      departmentId: query['departmentId'],
      status: query['status'] as AppointmentFilters['status'],
      date: query['date'],
    };
    const pagination = {
      page: parseIntParam(query['page'], 1),
      pageSize: Math.min(parseIntParam(query['pageSize'], 20), 100),
    };
    const { schedulingService } = getContainer();
    const result = await schedulingService.listAppointments(tenantId, filters, pagination);
    return reply.status(200).send(result);
  } catch (error) {
    return handleError(reply, error);
  }
}

export async function createAppointmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const body = createSchema.parse(request.body);
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.createAppointment(tenantId, body);
    return reply.status(201).send(appointment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: error.message, details: error.errors });
    }
    return handleError(reply, error);
  }
}

export async function getAppointmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.getAppointment(id, tenantId);
    return reply.status(200).send(appointment);
  } catch (error) {
    return handleError(reply, error);
  }
}

export async function updateAppointmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const body = updateSchema.parse(request.body);
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.updateAppointment(id, tenantId, body);
    return reply.status(200).send(appointment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: error.message, details: error.errors });
    }
    return handleError(reply, error);
  }
}

export async function checkInHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.checkIn(id, tenantId);
    return reply.status(200).send(appointment);
  } catch (error) {
    return handleError(reply, error);
  }
}

export async function cancelHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const body = cancelSchema.parse(request.body);
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.cancel(id, tenantId, body.reason);
    return reply.status(200).send(appointment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: error.message, details: error.errors });
    }
    return handleError(reply, error);
  }
}

export async function noShowHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.noShow(id, tenantId);
    return reply.status(200).send(appointment);
  } catch (error) {
    return handleError(reply, error);
  }
}

export async function rescheduleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { id } = request.params as { id: string };
    const body = rescheduleSchema.parse(request.body);
    const { schedulingService } = getContainer();
    const appointment = await schedulingService.reschedule(id, tenantId, body);
    return reply.status(201).send(appointment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: error.message, details: error.errors });
    }
    return handleError(reply, error);
  }
}
