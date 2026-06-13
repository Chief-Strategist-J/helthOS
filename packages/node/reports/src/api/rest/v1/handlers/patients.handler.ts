import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { ReportService } from '../../../../features/reporting/service';
import { UnauthorizedError, ValidationError } from '../../../../shared/errors';

const querySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export function makePatientsHandler(reportService: ReportService) {
  return async function patientsHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const tenantId = (request.headers['x-tenant-id'] as string | undefined)?.trim();
    if (!tenantId) {
      throw new UnauthorizedError('Missing x-tenant-id header');
    }

    const parsed = querySchema.safeParse(request.query);
    if (!parsed.success) {
      throw new ValidationError('Invalid query parameters', parsed.error.flatten());
    }

    const report = await reportService.getPatients(tenantId, parsed.data);
    reply.status(200).send({ data: report });
  };
}
