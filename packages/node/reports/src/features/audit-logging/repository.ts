import { Pool } from 'pg';
import { AuditEvent, CreateAuditEvent, AuditLogFilters } from './types';
import { PaginationParams, PaginatedResult } from '../../shared/types';
import { pageToOffset, totalPages } from '../../shared/utils';

function rowToAuditEvent(row: Record<string, unknown>): AuditEvent {
  return {
    id: row.id as string,
    tenantId: (row.tenant_id as string) ?? null,
    actorId: (row.actor_id as string) ?? null,
    actorEmail: (row.actor_email as string) ?? null,
    actorRole: (row.actor_role as string) ?? null,
    action: row.action as string,
    entity: row.entity as string,
    entityId: (row.entity_id as string) ?? null,
    beforeValue: (row.before_value as Record<string, unknown>) ?? null,
    afterValue: (row.after_value as Record<string, unknown>) ?? null,
    ipAddress: (row.ip_address as string) ?? null,
    userAgent: (row.user_agent as string) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? null,
    createdAt: row.created_at as Date,
  };
}

export class AuditRepository {
  constructor(private readonly db: Pool) {}

  async insertEvent(data: CreateAuditEvent): Promise<void> {
    await this.db.query(
      `INSERT INTO audit_logs
         (tenant_id, actor_id, actor_email, actor_role, action, entity, entity_id,
          before_value, after_value, ip_address, user_agent, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        data.tenantId ?? null,
        data.actorId ?? null,
        data.actorEmail ?? null,
        data.actorRole ?? null,
        data.action,
        data.entity,
        data.entityId ?? null,
        data.beforeValue ? JSON.stringify(data.beforeValue) : null,
        data.afterValue ? JSON.stringify(data.afterValue) : null,
        data.ipAddress ?? null,
        data.userAgent ?? null,
        data.metadata ? JSON.stringify(data.metadata) : null,
      ],
    );
  }

  async findEvents(
    filters: AuditLogFilters,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<AuditEvent>> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (filters.tenantId) {
      conditions.push(`tenant_id = $${idx++}`);
      params.push(filters.tenantId);
    }
    if (filters.actorId) {
      conditions.push(`actor_id = $${idx++}`);
      params.push(filters.actorId);
    }
    if (filters.action) {
      conditions.push(`action = $${idx++}`);
      params.push(filters.action);
    }
    if (filters.entity) {
      conditions.push(`entity = $${idx++}`);
      params.push(filters.entity);
    }
    if (filters.entityId) {
      conditions.push(`entity_id = $${idx++}`);
      params.push(filters.entityId);
    }
    if (filters.startDate) {
      conditions.push(`created_at >= $${idx++}`);
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push(`created_at < ($${idx++}::date + interval '1 day')`);
      params.push(filters.endDate);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM audit_logs ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = pageToOffset(pagination.page, pagination.limit);
    const dataParams = [...params, pagination.limit, offset];

    const dataResult = await this.db.query(
      `SELECT * FROM audit_logs ${where}
       ORDER BY created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      dataParams,
    );

    return {
      data: dataResult.rows.map(rowToAuditEvent),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: totalPages(total, pagination.limit),
      },
    };
  }
}
