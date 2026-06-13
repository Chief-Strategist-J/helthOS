import type { Pool } from 'pg';
import type {
  Tenant,
  Branch,
  TenantListItem,
  CreateTenantRequest,
  UpdateTenantRequest,
  CreateBranchRequest,
  UpdateBranchRequest,
  TenantFilters,
  BranchFilters,
  Pagination,
  StatusCount,
} from './types';

function mapRowToTenant(row: Record<string, unknown>): Tenant {
  return {
    id: row.id as string,
    name: row.name as string,
    code: row.code as string,
    country: (row.country as string) ?? null,
    status: row.status as Tenant['status'],
    contactEmail: (row.contact_email as string) ?? null,
    contactPhone: (row.contact_phone as string) ?? null,
    logoUrl: (row.logo_url as string) ?? null,
    address: (row.address as Tenant['address']) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? null,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
    deletedAt: (row.deleted_at as Date) ?? null,
  };
}

function mapRowToBranch(row: Record<string, unknown>): Branch {
  return {
    id: row.id as string,
    tenantId: row.tenant_id as string,
    name: row.name as string,
    address: (row.address as Branch['address']) ?? null,
    phone: (row.phone as string) ?? null,
    email: (row.email as string) ?? null,
    status: row.status as Branch['status'],
    isHeadquarters: row.is_headquarters as boolean,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
    deletedAt: (row.deleted_at as Date) ?? null,
  };
}

export class TenantRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    filters: TenantFilters,
    pagination: Pagination,
  ): Promise<{ rows: TenantListItem[]; total: number }> {
    const conditions: string[] = ['t.deleted_at IS NULL'];
    const params: unknown[] = [];

    if (filters.status) {
      params.push(filters.status);
      conditions.push(`t.status = $${params.length}`);
    }

    if (filters.country) {
      params.push(filters.country);
      conditions.push(`t.country = $${params.length}`);
    }

    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(`(t.name ILIKE $${params.length} OR t.code ILIKE $${params.length})`);
    }

    const where = conditions.join(' AND ');

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM tenants t WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].count as string, 10);

    params.push(pagination.limit, pagination.offset);
    const dataResult = await this.pool.query(
      `SELECT
        t.*,
        (SELECT COUNT(*) FROM branches b WHERE b.tenant_id = t.id AND b.deleted_at IS NULL)::int AS branch_count,
        0::int AS user_count,
        (SELECT s.status FROM subscriptions s WHERE s.tenant_id = t.id ORDER BY s.created_at DESC LIMIT 1) AS subscription_status
       FROM tenants t
       WHERE ${where}
       ORDER BY t.created_at DESC
       LIMIT $${params.length - 1}
       OFFSET $${params.length}`,
      params,
    );

    const rows = dataResult.rows.map((row) => ({
      ...mapRowToTenant(row),
      branchCount: row.branch_count as number,
      userCount: row.user_count as number,
      subscriptionStatus: (row.subscription_status as string) ?? null,
    }));

    return { rows, total };
  }

  async findById(id: string): Promise<Tenant | null> {
    const result = await this.pool.query(
      'SELECT * FROM tenants WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    return result.rows.length ? mapRowToTenant(result.rows[0]) : null;
  }

  async create(data: CreateTenantRequest): Promise<Tenant> {
    const result = await this.pool.query(
      `INSERT INTO tenants (name, code, country, status, contact_email, contact_phone, logo_url, address)
       VALUES ($1, $2, $3, 'trial', $4, $5, $6, $7)
       RETURNING *`,
      [
        data.name,
        data.code,
        data.country ?? null,
        data.contactEmail ?? null,
        data.contactPhone ?? null,
        data.logoUrl ?? null,
        data.address ? JSON.stringify(data.address) : null,
      ],
    );
    return mapRowToTenant(result.rows[0]);
  }

  async update(id: string, data: UpdateTenantRequest): Promise<Tenant | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      params.push(data.name);
      setClauses.push(`name = $${params.length}`);
    }
    if (data.country !== undefined) {
      params.push(data.country);
      setClauses.push(`country = $${params.length}`);
    }
    if (data.contactEmail !== undefined) {
      params.push(data.contactEmail);
      setClauses.push(`contact_email = $${params.length}`);
    }
    if (data.contactPhone !== undefined) {
      params.push(data.contactPhone);
      setClauses.push(`contact_phone = $${params.length}`);
    }
    if (data.logoUrl !== undefined) {
      params.push(data.logoUrl);
      setClauses.push(`logo_url = $${params.length}`);
    }
    if (data.address !== undefined) {
      params.push(JSON.stringify(data.address));
      setClauses.push(`address = $${params.length}`);
    }

    params.push(id);
    const result = await this.pool.query(
      `UPDATE tenants SET ${setClauses.join(', ')}
       WHERE id = $${params.length} AND deleted_at IS NULL
       RETURNING *`,
      params,
    );
    return result.rows.length ? mapRowToTenant(result.rows[0]) : null;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.pool.query(
      'UPDATE tenants SET status = $1, updated_at = now() WHERE id = $2 AND deleted_at IS NULL',
      [status, id],
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.pool.query(
      'UPDATE tenants SET deleted_at = now(), updated_at = now() WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
  }

  async countByStatus(): Promise<StatusCount[]> {
    const result = await this.pool.query(
      `SELECT status, COUNT(*)::int AS count
       FROM tenants
       WHERE deleted_at IS NULL
       GROUP BY status`,
    );
    return result.rows as StatusCount[];
  }

  async getRecentSignups(days: number): Promise<number> {
    const result = await this.pool.query(
      `SELECT COUNT(*)::int AS count
       FROM tenants
       WHERE deleted_at IS NULL
         AND created_at >= now() - ($1 || ' days')::interval`,
      [days],
    );
    return result.rows[0].count as number;
  }

  async findExpiring(days: number): Promise<number> {
    const result = await this.pool.query(
      `SELECT COUNT(*)::int AS count
       FROM subscriptions s
       JOIN tenants t ON t.id = s.tenant_id
       WHERE t.deleted_at IS NULL
         AND s.status IN ('active', 'trial')
         AND s.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + ($1 || ' days')::interval`,
      [days],
    );
    return result.rows[0].count as number;
  }

  // ── Branch methods ─────────────────────────────────────────────────────────

  async findBranches(filters: BranchFilters): Promise<Branch[]> {
    const conditions: string[] = ['deleted_at IS NULL', 'tenant_id = $1'];
    const params: unknown[] = [filters.tenantId];

    if (filters.status) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }

    const result = await this.pool.query(
      `SELECT * FROM branches WHERE ${conditions.join(' AND ')} ORDER BY is_headquarters DESC, name ASC`,
      params,
    );
    return result.rows.map(mapRowToBranch);
  }

  async findBranchById(id: string): Promise<Branch | null> {
    const result = await this.pool.query(
      'SELECT * FROM branches WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    return result.rows.length ? mapRowToBranch(result.rows[0]) : null;
  }

  async createBranch(data: CreateBranchRequest): Promise<Branch> {
    const result = await this.pool.query(
      `INSERT INTO branches (tenant_id, name, address, phone, email, is_headquarters)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.tenantId,
        data.name,
        data.address ? JSON.stringify(data.address) : null,
        data.phone ?? null,
        data.email ?? null,
        data.isHeadquarters ?? false,
      ],
    );
    return mapRowToBranch(result.rows[0]);
  }

  async updateBranch(id: string, data: UpdateBranchRequest): Promise<Branch | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      params.push(data.name);
      setClauses.push(`name = $${params.length}`);
    }
    if (data.address !== undefined) {
      params.push(JSON.stringify(data.address));
      setClauses.push(`address = $${params.length}`);
    }
    if (data.phone !== undefined) {
      params.push(data.phone);
      setClauses.push(`phone = $${params.length}`);
    }
    if (data.email !== undefined) {
      params.push(data.email);
      setClauses.push(`email = $${params.length}`);
    }
    if (data.status !== undefined) {
      params.push(data.status);
      setClauses.push(`status = $${params.length}`);
    }
    if (data.isHeadquarters !== undefined) {
      params.push(data.isHeadquarters);
      setClauses.push(`is_headquarters = $${params.length}`);
    }

    params.push(id);
    const result = await this.pool.query(
      `UPDATE branches SET ${setClauses.join(', ')}
       WHERE id = $${params.length} AND deleted_at IS NULL
       RETURNING *`,
      params,
    );
    return result.rows.length ? mapRowToBranch(result.rows[0]) : null;
  }

  async softDeleteBranch(id: string): Promise<void> {
    await this.pool.query(
      'UPDATE branches SET deleted_at = now(), updated_at = now() WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
  }

  async countBranches(): Promise<number> {
    const result = await this.pool.query(
      'SELECT COUNT(*)::int AS count FROM branches WHERE deleted_at IS NULL',
    );
    return result.rows[0].count as number;
  }
}
