import { Pool } from 'pg';
import { SummaryReport, RevenueReport, DailyRevenueBreakdown, ReportFilters } from './types';
import { todayIso } from '../../shared/utils';

export class ReportRepository {
  constructor(private readonly db: Pool) {}

  /**
   * Query the daily_summaries table to build a summary report for a tenant.
   * Stage 2 note: this should be populated via event-sourcing from a message broker.
   */
  async querySummary(tenantId: string): Promise<SummaryReport> {
    const today = todayIso();

    // Aggregate totals from daily_summaries
    const totalsResult = await this.db.query<{
      total_patients: string;
      total_revenue: string;
    }>(
      `SELECT
         COALESCE(SUM(patients_registered), 0) AS total_patients,
         COALESCE(SUM(revenue_total), 0)        AS total_revenue
       FROM daily_summaries
       WHERE tenant_id = $1`,
      [tenantId],
    );

    const todayResult = await this.db.query<{
      patients_registered: string;
      appointments_total: string;
    }>(
      `SELECT
         COALESCE(patients_registered, 0) AS patients_registered,
         COALESCE(appointments_total, 0)  AS appointments_total
       FROM daily_summaries
       WHERE tenant_id = $1
         AND summary_date = $2`,
      [tenantId, today],
    );

    const totals = totalsResult.rows[0] ?? { total_patients: '0', total_revenue: '0' };
    const todayRow = todayResult.rows[0] ?? { patients_registered: '0', appointments_total: '0' };

    // pending_invoices and lab/stock metrics will come from inter-service calls at Stage 2.
    // At Stage 0 they default to 0.
    return {
      totalPatients: parseInt(totals.total_patients, 10),
      todayPatients: parseInt(todayRow.patients_registered, 10),
      todayAppointments: parseInt(todayRow.appointments_total, 10),
      pendingInvoices: 0,
      totalRevenue: parseFloat(totals.total_revenue),
      lowStockItems: 0,
      pendingLabOrders: 0,
    };
  }

  async queryRevenue(tenantId: string, filters: ReportFilters): Promise<RevenueReport> {
    const conditions = ['tenant_id = $1'];
    const params: unknown[] = [tenantId];
    let idx = 2;

    if (filters.startDate) {
      conditions.push(`summary_date >= $${idx++}`);
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push(`summary_date <= $${idx++}`);
      params.push(filters.endDate);
    }

    const where = conditions.join(' AND ');

    const totalsResult = await this.db.query<{
      revenue_total: string;
      payments_received: string;
    }>(
      `SELECT
         COALESCE(SUM(revenue_total), 0)       AS revenue_total,
         COALESCE(SUM(payments_received), 0)   AS payments_received
       FROM daily_summaries
       WHERE ${where}`,
      params,
    );

    const dailyResult = await this.db.query<{
      summary_date: string;
      revenue_total: string;
      payments_received: string;
    }>(
      `SELECT summary_date, revenue_total, payments_received
       FROM daily_summaries
       WHERE ${where}
       ORDER BY summary_date ASC`,
      params,
    );

    const totals = totalsResult.rows[0] ?? { revenue_total: '0', payments_received: '0' };
    const totalRevenue = parseFloat(totals.revenue_total);
    const paidAmount = parseFloat(totals.payments_received);

    const dailyBreakdown: DailyRevenueBreakdown[] = dailyResult.rows.map((row) => ({
      date: row.summary_date,
      revenue: parseFloat(row.revenue_total),
      payments: parseFloat(row.payments_received),
    }));

    return {
      totalRevenue,
      paidAmount,
      pendingAmount: Math.max(0, totalRevenue - paidAmount),
      dailyBreakdown,
    };
  }
}
