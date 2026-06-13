import { Pool } from 'pg';
import { ReportRepository } from '../../features/reporting/repository';
import { ReportService } from '../../features/reporting/service';
import { AuditRepository } from '../../features/audit-logging/repository';
import { AuditService } from '../../features/audit-logging/service';

export interface Container {
  db: Pool;
  reportRepository: ReportRepository;
  reportService: ReportService;
  auditRepository: AuditRepository;
  auditService: AuditService;
}

let _container: Container | null = null;

export function initContainer(db: Pool): Container {
  const auditRepository = new AuditRepository(db);
  const auditService = new AuditService(auditRepository);
  const reportRepository = new ReportRepository(db);
  const reportService = new ReportService(reportRepository, auditRepository);

  _container = {
    db,
    auditRepository,
    auditService,
    reportRepository,
    reportService,
  };
  return _container;
}

export function getContainer(): Container {
  if (!_container) {
    throw new Error('DI container has not been initialized. Call initContainer first.');
  }
  return _container;
}
