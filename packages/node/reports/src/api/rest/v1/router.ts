import { FastifyInstance } from 'fastify';
import { getContainer } from '../../../shared/di';
import { makeAuditHandler } from './handlers/audit.handler';
import { makePatientsHandler } from './handlers/patients.handler';
import { makeRevenueHandler } from './handlers/revenue.handler';
import { makeSummaryHandler } from './handlers/summary.handler';
import { makePlatformMetricsHandler } from './handlers/platform.handler';

export async function registerReportRoutes(fastify: FastifyInstance): Promise<void> {
  const { reportService, auditService } = getContainer();

  const { getAuditLog, ingestAuditEvent } = makeAuditHandler(reportService, auditService);
  const patientsHandler = makePatientsHandler(reportService);
  const revenueHandler = makeRevenueHandler(reportService);
  const summaryHandler = makeSummaryHandler(reportService);
  const platformMetricsHandler = makePlatformMetricsHandler(reportService);

  // Summary
  fastify.get('/reports/summary', summaryHandler);

  // Revenue
  fastify.get('/reports/revenue', revenueHandler);

  // Patients analytics
  fastify.get('/reports/patients', patientsHandler);

  // Audit log — query must come before /audit/ingest to avoid path conflict
  fastify.get('/reports/audit', getAuditLog);
  fastify.post('/reports/audit/ingest', ingestAuditEvent);

  // Platform-wide tenant metrics (platform admin only)
  fastify.get('/reports/tenants/metrics', platformMetricsHandler);
}
