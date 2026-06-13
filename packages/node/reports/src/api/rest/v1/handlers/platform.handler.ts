import { FastifyRequest, FastifyReply } from 'fastify';
import { ReportService } from '../../../../features/reporting/service';

export function makePlatformMetricsHandler(reportService: ReportService) {
  return async function platformMetricsHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const metrics = await reportService.getPlatformMetrics();
    reply.status(200).send(metrics);
  };
}
