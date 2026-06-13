import { FastifyRequest, FastifyReply } from 'fastify';
import { ReportService } from '../../../../features/reporting/service';
import { UnauthorizedError } from '../../../../shared/errors';

export function makeSummaryHandler(reportService: ReportService) {
  return async function summaryHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const tenantId = (request.headers['x-tenant-id'] as string | undefined)?.trim();
    if (!tenantId) {
      throw new UnauthorizedError('Missing x-tenant-id header');
    }

    const report = await reportService.getSummary(tenantId);
    reply.status(200).send(report);
  };
}
