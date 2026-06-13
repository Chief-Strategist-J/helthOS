import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { ReportService } from '../../../../features/reporting/service';
import { AuditService } from '../../../../features/audit-logging/service';
import { UnauthorizedError, ValidationError } from '../../../../shared/errors';
import { clamp, parseIntSafe } from '../../../../shared/utils';

const querySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  actorId: z.string().uuid().optional(),
  action: z.string().optional(),
  entity: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

const ingestSchema = z.object({
  tenantId: z.string().uuid().optional().nullable(),
  actorId: z.string().uuid().optional().nullable(),
  actorEmail: z.string().email().optional().nullable(),
  actorRole: z.string().max(50).optional().nullable(),
  action: z.string().min(1).max(100),
  entity: z.string().min(1).max(100),
  entityId: z.string().uuid().optional().nullable(),
  beforeValue: z.record(z.unknown()).optional().nullable(),
  afterValue: z.record(z.unknown()).optional().nullable(),
  ipAddress: z.string().optional().nullable(),
  userAgent: z.string().optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export function makeAuditHandler(reportService: ReportService, auditService: AuditService) {
  async function getAuditLog(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const tenantId = (request.headers['x-tenant-id'] as string | undefined)?.trim();
    if (!tenantId) {
      throw new UnauthorizedError('Missing x-tenant-id header');
    }

    const parsed = querySchema.safeParse(request.query);
    if (!parsed.success) {
      throw new ValidationError('Invalid query parameters', parsed.error.flatten());
    }

    const q = parsed.data;
    const page = clamp(parseIntSafe(q.page, 1), 1, 10_000);
    const limit = clamp(parseIntSafe(q.limit, 20), 1, 100);

    const result = await reportService.getAuditLog(
      tenantId,
      {
        actorId: q.actorId,
        action: q.action,
        entity: q.entity,
        startDate: q.startDate,
        endDate: q.endDate,
      },
      { page, limit },
    );

    reply.status(200).send(result);
  }

  async function ingestAuditEvent(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const parsed = ingestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Invalid request body', parsed.error.flatten());
    }

    await auditService.logEvent(parsed.data);
    reply.status(204).send();
  }

  return { getAuditLog, ingestAuditEvent };
}
