import type { Pool } from 'pg';
import type {
  Subscription,
  CreateSubscriptionRequest,
  UpdateSubscriptionRequest,
  SubscriptionFilters,
  Pagination,
} from './types';

function mapRowToSubscription(row: Record<string, unknown>): Subscription {
  return {
    id: row.id as string,
    tenantId: row.tenant_id as string,
    plan: row.plan as Subscription['plan'],
    billingCycle: row.billing_cycle as Subscription['billingCycle'],
    startDate: row.start_date instanceof Date
      ? row.start_date.toISOString().split('T')[0]
      : (row.start_date as string),
    endDate: row.end_date
      ? (row.end_date instanceof Date
          ? row.end_date.toISOString().split('T')[0]
          : (row.end_date as string))
      : null,
    status: row.status as Subscription['status'],
    autoRenew: row.auto_renew as boolean,
    gracePeriodDays: row.grace_period_days as number,
    notes: (row.notes as string) ?? null,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

export class SubscriptionRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    filters: SubscriptionFilters,
    pagination: Pagination,
  ): Promise<{ rows: Subscription[]; total: number }> {
    const conditions: string[] = ['1=1'];
    const params: unknown[] = [];

    if (filters.tenantId) {
      params.push(filters.tenantId);
      conditions.push(`tenant_id = $${params.length}`);
    }
    if (filters.status) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filters.plan) {
      params.push(filters.plan);
      conditions.push(`plan = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM subscriptions WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].count as string, 10);

    params.push(pagination.limit, pagination.offset);
    const dataResult = await this.pool.query(
      `SELECT * FROM subscriptions WHERE ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return { rows: dataResult.rows.map(mapRowToSubscription), total };
  }

  async findById(id: string): Promise<Subscription | null> {
    const result = await this.pool.query(
      'SELECT * FROM subscriptions WHERE id = $1',
      [id],
    );
    return result.rows.length ? mapRowToSubscription(result.rows[0]) : null;
  }

  async findByTenantId(tenantId: string): Promise<Subscription[]> {
    const result = await this.pool.query(
      'SELECT * FROM subscriptions WHERE tenant_id = $1 ORDER BY created_at DESC',
      [tenantId],
    );
    return result.rows.map(mapRowToSubscription);
  }

  async create(data: CreateSubscriptionRequest): Promise<Subscription> {
    const result = await this.pool.query(
      `INSERT INTO subscriptions
        (tenant_id, plan, billing_cycle, start_date, end_date, status, auto_renew, grace_period_days, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.tenantId,
        data.plan,
        data.billingCycle ?? 'monthly',
        data.startDate,
        data.endDate ?? null,
        data.plan === 'trial' ? 'trial' : 'active',
        data.autoRenew ?? true,
        data.gracePeriodDays ?? 7,
        data.notes ?? null,
      ],
    );
    return mapRowToSubscription(result.rows[0]);
  }

  async update(id: string, data: UpdateSubscriptionRequest): Promise<Subscription | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];

    if (data.plan !== undefined) {
      params.push(data.plan);
      setClauses.push(`plan = $${params.length}`);
    }
    if (data.billingCycle !== undefined) {
      params.push(data.billingCycle);
      setClauses.push(`billing_cycle = $${params.length}`);
    }
    if (data.endDate !== undefined) {
      params.push(data.endDate);
      setClauses.push(`end_date = $${params.length}`);
    }
    if (data.autoRenew !== undefined) {
      params.push(data.autoRenew);
      setClauses.push(`auto_renew = $${params.length}`);
    }
    if (data.gracePeriodDays !== undefined) {
      params.push(data.gracePeriodDays);
      setClauses.push(`grace_period_days = $${params.length}`);
    }
    if (data.notes !== undefined) {
      params.push(data.notes);
      setClauses.push(`notes = $${params.length}`);
    }

    params.push(id);
    const result = await this.pool.query(
      `UPDATE subscriptions SET ${setClauses.join(', ')}
       WHERE id = $${params.length}
       RETURNING *`,
      params,
    );
    return result.rows.length ? mapRowToSubscription(result.rows[0]) : null;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.pool.query(
      'UPDATE subscriptions SET status = $1, updated_at = now() WHERE id = $2',
      [status, id],
    );
  }

  async updateEndDate(id: string, endDate: string): Promise<void> {
    await this.pool.query(
      'UPDATE subscriptions SET end_date = $1, status = $2, updated_at = now() WHERE id = $3',
      [endDate, 'active', id],
    );
  }

  async findExpiredActive(): Promise<Subscription[]> {
    const result = await this.pool.query(
      `SELECT * FROM subscriptions
       WHERE status IN ('active', 'trial')
         AND end_date IS NOT NULL
         AND end_date < CURRENT_DATE`,
    );
    return result.rows.map(mapRowToSubscription);
  }
}
