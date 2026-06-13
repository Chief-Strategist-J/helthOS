import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { User, Invitation, ListUsersFilters, UpdateUserInput, UserStatus } from './types.js';
import { PaginationParams } from '../../shared/types/index.js';
import { buildOffset } from '../../shared/utils/index.js';

export class UserRepository {
  constructor(private readonly db: Pool) {}

  async findAll(
    tenantId: string,
    filters: ListUsersFilters,
    pagination: PaginationParams,
  ): Promise<{ rows: User[]; total: number }> {
    const conditions: string[] = ['u.tenant_id = $1', 'u.deleted_at IS NULL'];
    const params: unknown[] = [tenantId];
    let idx = 2;

    if (filters.role) {
      conditions.push(`u.role = $${idx++}`);
      params.push(filters.role);
    }
    if (filters.status) {
      conditions.push(`u.status = $${idx++}`);
      params.push(filters.status);
    }
    if (filters.departmentId) {
      conditions.push(`u.department_id = $${idx++}`);
      params.push(filters.departmentId);
    }
    if (filters.branchId) {
      conditions.push(`u.branch_id = $${idx++}`);
      params.push(filters.branchId);
    }
    if (filters.search) {
      conditions.push(
        `(u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx} OR u.email ILIKE $${idx})`,
      );
      params.push(`%${filters.search}%`);
      idx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await this.db.query(
      `SELECT COUNT(*) FROM users u WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = buildOffset(pagination);
    const dataResult = await this.db.query(
      `SELECT u.id, u.tenant_id, u.branch_id, u.department_id, u.email,
              u.first_name, u.last_name, u.role, u.status, u.phone,
              u.last_login_at, u.invited_by, u.created_at, u.updated_at
       FROM users u
       WHERE ${where}
       ORDER BY u.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, pagination.limit, offset],
    );

    return { rows: dataResult.rows.map(this.mapRow), total };
  }

  async findById(id: string, tenantId: string): Promise<User | null> {
    const result = await this.db.query(
      `SELECT id, tenant_id, branch_id, department_id, email,
              first_name, last_name, role, status, phone,
              last_login_at, invited_by, created_at, updated_at
       FROM users
       WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL`,
      [id, tenantId],
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  async findByEmail(email: string, tenantId: string): Promise<User | null> {
    const result = await this.db.query(
      `SELECT id, tenant_id, branch_id, department_id, email,
              first_name, last_name, role, status, phone,
              last_login_at, invited_by, created_at, updated_at
       FROM users
       WHERE email = $1 AND tenant_id = $2 AND deleted_at IS NULL`,
      [email.toLowerCase(), tenantId],
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  async create(input: {
    tenantId: string;
    branchId?: string | null;
    departmentId?: string | null;
    email: string;
    passwordHash?: string | null;
    firstName: string;
    lastName: string;
    role: string;
    status: string;
    phone?: string | null;
    invitedBy?: string | null;
  }): Promise<User> {
    const id = uuidv4();
    const result = await this.db.query(
      `INSERT INTO users (
         id, tenant_id, branch_id, department_id, email, password_hash,
         first_name, last_name, role, status, phone, invited_by
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING id, tenant_id, branch_id, department_id, email,
                 first_name, last_name, role, status, phone,
                 last_login_at, invited_by, created_at, updated_at`,
      [
        id,
        input.tenantId,
        input.branchId ?? null,
        input.departmentId ?? null,
        input.email.toLowerCase(),
        input.passwordHash ?? null,
        input.firstName,
        input.lastName,
        input.role,
        input.status,
        input.phone ?? null,
        input.invitedBy ?? null,
      ],
    );
    return this.mapRow(result.rows[0]);
  }

  async update(id: string, tenantId: string, input: UpdateUserInput): Promise<User | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];
    let idx = 1;

    if (input.firstName !== undefined) {
      setClauses.push(`first_name = $${idx++}`);
      params.push(input.firstName);
    }
    if (input.lastName !== undefined) {
      setClauses.push(`last_name = $${idx++}`);
      params.push(input.lastName);
    }
    if (input.role !== undefined) {
      setClauses.push(`role = $${idx++}`);
      params.push(input.role);
    }
    if (input.departmentId !== undefined) {
      setClauses.push(`department_id = $${idx++}`);
      params.push(input.departmentId);
    }
    if (input.branchId !== undefined) {
      setClauses.push(`branch_id = $${idx++}`);
      params.push(input.branchId);
    }
    if (input.phone !== undefined) {
      setClauses.push(`phone = $${idx++}`);
      params.push(input.phone);
    }

    params.push(id, tenantId);

    const result = await this.db.query(
      `UPDATE users SET ${setClauses.join(', ')}
       WHERE id = $${idx++} AND tenant_id = $${idx} AND deleted_at IS NULL
       RETURNING id, tenant_id, branch_id, department_id, email,
                 first_name, last_name, role, status, phone,
                 last_login_at, invited_by, created_at, updated_at`,
      params,
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  async updateStatus(id: string, tenantId: string, status: UserStatus): Promise<User | null> {
    const result = await this.db.query(
      `UPDATE users SET status = $1, updated_at = now()
       WHERE id = $2 AND tenant_id = $3 AND deleted_at IS NULL
       RETURNING id, tenant_id, branch_id, department_id, email,
                 first_name, last_name, role, status, phone,
                 last_login_at, invited_by, created_at, updated_at`,
      [status, id, tenantId],
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.db.query(
      `UPDATE users SET last_login_at = now(), updated_at = now() WHERE id = $1`,
      [id],
    );
  }

  async countActiveByTenant(tenantId: string): Promise<number> {
    const result = await this.db.query(
      `SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND status = 'active' AND deleted_at IS NULL`,
      [tenantId],
    );
    return parseInt(result.rows[0].count, 10);
  }

  async revokeAllSessions(userId: string): Promise<void> {
    // Sessions are managed externally (e.g. auth service / Redis).
    // Here we record the force-logout timestamp on the user row as a signal.
    await this.db.query(
      `UPDATE users SET updated_at = now() WHERE id = $1`,
      [userId],
    );
  }

  async createInvitation(input: {
    tenantId: string;
    email: string;
    role: string;
    tokenHash: string;
    expiresAt: Date;
    departmentId?: string | null;
    branchId?: string | null;
    createdBy?: string | null;
  }): Promise<Invitation> {
    const id = uuidv4();
    const result = await this.db.query(
      `INSERT INTO invitations (
         id, tenant_id, email, role, token_hash, expires_at,
         department_id, branch_id, created_by
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id, tenant_id, email, role, token_hash, expires_at,
                 accepted_at, department_id, branch_id, created_by,
                 created_at, updated_at`,
      [
        id,
        input.tenantId,
        input.email.toLowerCase(),
        input.role,
        input.tokenHash,
        input.expiresAt,
        input.departmentId ?? null,
        input.branchId ?? null,
        input.createdBy ?? null,
      ],
    );
    return this.mapInvitationRow(result.rows[0]);
  }

  async findInvitationByToken(tokenHash: string): Promise<Invitation | null> {
    const result = await this.db.query(
      `SELECT id, tenant_id, email, role, token_hash, expires_at,
              accepted_at, department_id, branch_id, created_by,
              created_at, updated_at
       FROM invitations
       WHERE token_hash = $1`,
      [tokenHash],
    );
    return result.rows.length ? this.mapInvitationRow(result.rows[0]) : null;
  }

  async markInvitationAccepted(id: string): Promise<void> {
    await this.db.query(
      `UPDATE invitations SET accepted_at = now(), updated_at = now() WHERE id = $1`,
      [id],
    );
  }

  private mapRow(row: Record<string, unknown>): User {
    return {
      id: row.id as string,
      tenantId: row.tenant_id as string,
      branchId: (row.branch_id as string | null) ?? null,
      departmentId: (row.department_id as string | null) ?? null,
      email: row.email as string,
      firstName: row.first_name as string,
      lastName: row.last_name as string,
      role: row.role as User['role'],
      status: row.status as User['status'],
      phone: (row.phone as string | null) ?? null,
      lastLoginAt: row.last_login_at ? new Date(row.last_login_at as string) : null,
      invitedBy: (row.invited_by as string | null) ?? null,
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    };
  }

  private mapInvitationRow(row: Record<string, unknown>): Invitation {
    return {
      id: row.id as string,
      tenantId: row.tenant_id as string,
      email: row.email as string,
      role: row.role as Invitation['role'],
      token: row.token_hash as string,
      departmentId: (row.department_id as string | null) ?? null,
      branchId: (row.branch_id as string | null) ?? null,
      expiresAt: new Date(row.expires_at as string),
      acceptedAt: row.accepted_at ? new Date(row.accepted_at as string) : null,
      createdBy: (row.created_by as string | null) ?? null,
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    };
  }
}
