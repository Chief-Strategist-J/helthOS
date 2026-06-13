import { AuditRepository } from './repository';
import { CreateAuditEvent, AuditLogFilters } from './types';
import { PaginationParams, PaginatedResult } from '../../shared/types';
import { AuditEvent } from './types';

export class AuditService {
  constructor(private readonly repo: AuditRepository) {}

  /**
   * Log an audit event.
   * By contract this method always succeeds and never throws — failures are
   * swallowed so that audit logging never disrupts the calling service.
   */
  async logEvent(data: CreateAuditEvent): Promise<void> {
    try {
      await this.repo.insertEvent(data);
    } catch (err) {
      // Intentional: audit logging must never throw
      console.error('[AuditService] Failed to persist audit event:', err);
    }
  }

  async getEvents(
    filters: AuditLogFilters,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<AuditEvent>> {
    return this.repo.findEvents(filters, pagination);
  }
}
