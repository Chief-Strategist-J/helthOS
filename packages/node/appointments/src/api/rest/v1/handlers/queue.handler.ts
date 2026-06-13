import { FastifyRequest, FastifyReply } from 'fastify';
import { getContainer } from '../../../../shared/di';
import { isAppError } from '../../../../shared/errors';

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

export async function getTodayQueueHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const query = request.query as Record<string, string>;
    const departmentId = query['departmentId'];

    if (!departmentId) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Missing required query parameter: departmentId',
      });
    }

    const { schedulingService } = getContainer();
    const queue = await schedulingService.getTodayQueue(tenantId, departmentId);
    return reply.status(200).send(queue);
  } catch (error) {
    return handleError(reply, error);
  }
}

export async function checkProviderAvailabilityHandler(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply> {
  try {
    const tenantId = getTenantId(request);
    const { providerId } = request.params as { providerId: string };
    const query = request.query as Record<string, string>;

    const startAtStr = query['startAt'];
    const durationStr = query['durationMinutes'];

    if (!startAtStr || !durationStr) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Missing required query parameters: startAt, durationMinutes',
      });
    }

    const startAt = new Date(startAtStr);
    if (isNaN(startAt.getTime())) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid startAt date format',
      });
    }

    const durationMinutes = parseInt(durationStr, 10);
    if (isNaN(durationMinutes) || durationMinutes < 5) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'durationMinutes must be a positive integer >= 5',
      });
    }

    const { schedulingService } = getContainer();
    const available = await schedulingService.checkProviderAvailability(
      providerId,
      tenantId,
      startAt,
      durationMinutes,
    );

    return reply.status(200).send({ available });
  } catch (error) {
    return handleError(reply, error);
  }
}
