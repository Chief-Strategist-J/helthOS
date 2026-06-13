/**
 * ReportService — Stage 0 implementation.
 *
 * At Stage 0, all data is read from this service's own Postgres schema
 * (daily_summaries, audit_logs) which is populated by:
 *   - Direct ingestion of audit events via POST /api/v1/reports/audit/ingest
 *   - Manual or batch population of daily_summaries
 *
 * Stage 2 note: Replace the above with event-sourcing. Consume domain events
 * from a message broker (e.g. NATS JetStream or Kafka) to populate reporting
 * tables asynchronously, removing the need for direct HTTP calls between services.
 *
 * For metrics that cannot be derived from local tables at Stage 0
 * (pendingInvoices, lowStockItems, pendingLabOrders, platformMetrics),
 * the values default to 0 until Stage 1 inter-service HTTP calls are added.
 */

import { ReportRepository } from './repository';
import { AuditRepository } from '../audit-logging/repository';
import { AuditLogFilters } from '../audit-logging/types';
import { PaginationParams, PaginatedResult } from '../../shared/types';
import { AuditEvent } from '../audit-logging/types';
import { SummaryReport, RevenueReport, ReportFilters, PlatformMetrics } from './types';

export class ReportService {
  constructor(
    private readonly reportRepo: ReportRepository,
    private readonly auditRepo: AuditRepository,
  ) {}

  async getSummary(tenantId: string): Promise<SummaryReport> {
    return this.reportRepo.querySummary(tenantId);
  }

  async getRevenue(tenantId: string, filters: ReportFilters): Promise<RevenueReport> {
    return this.reportRepo.queryRevenue(tenantId, filters);
  }

  /**
   * Patient analytics.
   * Stage 0: returns data from daily_summaries (patients_registered column).
   * Stage 2: join against a dedicated patient analytics projection table.
   */
  async getPatients(
    tenantId: string,
    filters: ReportFilters,
  ): Promise<{ totalRegistered: number; dailyBreakdown: Array<{ date: string; count: number }> }> {
    const revenue = await this.reportRepo.queryRevenue(tenantId, filters);
    // Re-use daily_summaries query; extract patient counts via a parallel summary call
    const summary = await this.reportRepo.querySummary(tenantId);
    return {
      totalRegistered: summary.totalPatients,
      // Stage 0: placeholder — daily patient breakdown will come from dedicated projection at Stage 2
      dailyBreakdown: revenue.dailyBreakdown.map((d) => ({ date: d.date, count: 0 })),
    };
  }

  /**
   * Appointment analytics.
   * Stage 0: reads from daily_summaries.appointments_total.
   */
  async getAppointments(
    tenantId: string,
    _filters: ReportFilters,
  ): Promise<{ total: number }> {
    const summary = await this.reportRepo.querySummary(tenantId);
    return { total: summary.todayAppointments };
  }

  /**
   * Stock analytics.
   * Stage 0: low stock data not yet available locally — returns 0.
   * Stage 1+: call inventory service or consume its events.
   */
  async getStock(
    _tenantId: string,
    _filters: ReportFilters,
  ): Promise<{ lowStockItems: number }> {
    return { lowStockItems: 0 };
  }

  /**
   * Lab analytics.
   * Stage 0: pending lab orders not yet available locally — returns 0.
   * Stage 1+: call lab service or consume its events.
   */
  async getLab(
    _tenantId: string,
    _filters: ReportFilters,
  ): Promise<{ pendingLabOrders: number }> {
    return { pendingLabOrders: 0 };
  }

  async getAuditLog(
    tenantId: string,
    filters: Omit<AuditLogFilters, 'tenantId'>,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<AuditEvent>> {
    return this.auditRepo.findEvents({ ...filters, tenantId }, pagination);
  }

  /**
   * Platform-wide metrics (platform admin only).
   * Stage 0: metrics not yet available locally — returns zeroed object.
   * Stage 1+: call tenants service HTTP API or consume tenant lifecycle events.
   */
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    return {
      totalHospitals: 0,
      activeHospitals: 0,
      suspendedHospitals: 0,
      trialHospitals: 0,
      expiringIn30Days: 0,
    };
  }
}
