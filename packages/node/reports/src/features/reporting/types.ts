export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface SummaryReport {
  totalPatients: number;
  todayPatients: number;
  todayAppointments: number;
  pendingInvoices: number;
  totalRevenue: number;
  lowStockItems: number;
  pendingLabOrders: number;
}

export interface DailyRevenueBreakdown {
  date: string;
  revenue: number;
  payments: number;
}

export interface RevenueReport {
  totalRevenue: number;
  paidAmount: number;
  pendingAmount: number;
  dailyBreakdown: DailyRevenueBreakdown[];
}

export interface PlatformMetrics {
  totalHospitals: number;
  activeHospitals: number;
  suspendedHospitals: number;
  trialHospitals: number;
  expiringIn30Days: number;
}

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
}
