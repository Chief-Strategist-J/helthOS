import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { Department, CreateDepartmentInput, UpdateDepartmentInput, ListDepartmentsFilters } from './types.js';
import { PaginationParams } from '../../shared/types/index.js';
import { buildOffset } from '../../shared/utils/index.js';

export class DepartmentRepository {
  constructor(private readonly db: Pool) {}

  async findAll(
    tenantId: string,
    filters: ListDepartmentsFilters,
    pagination: PaginationParams,
  ): Promise<{ rows: Department[]; total: number }> {
    const conditions: string[] = ['tenant_id = $1'];
    const params: unknown[] = [tenantId];
    let idx = 2;

    if (filters.status) {
      conditions.push(`status = $${idx++}`);
      params.push(filters.status);
    }

    const where = conditions.join(' AND ');

    const countResult = await this.db.query(
      `SELECT COUNT(*) FROM departments WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = buildOffset(pagination);
    const dataResult = await this.db.query(
      `SELECT id, tenant_id, name, code, description, status, created_at, updated_at
       FROM departments
       WHERE ${where}
       ORDER BY name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, pagination.limit, offset],
    );

    return { rows: dataResult.rows.map(this.mapRow), total };
  }

  async findById(id: string, tenantId: string): Promise<Department | null> {
    const result = await this.db.query(
      `SELECT id, tenant_id, name, code, description, status, created_at, updated_at
       FROM departments
       WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId],
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  async create(input: CreateDepartmentInput): Promise<Department> {
    const id = uuidv4();
    const result = await this.db.query(
      `INSERT INTO departments (id, tenant_id, name, code, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, tenant_id, name, code, description, status, created_at, updated_at`,
      [id, input.tenantId, input.name, input.code ?? null, input.description ?? null],
    );
    return this.mapRow(result.rows[0]);
  }

  async update(id: string, tenantId: string, input: UpdateDepartmentInput): Promise<Department | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];
    let idx = 1;

    if (input.name !== undefined) {
      setClauses.push(`name = $${idx++}`);
      params.push(input.name);
    }
    if (input.code !== undefined) {
      setClauses.push(`code = $${idx++}`);
      params.push(input.code);
    }
    if (input.description !== undefined) {
      setClauses.push(`description = $${idx++}`);
      params.push(input.description);
    }
    if (input.status !== undefined) {
      setClauses.push(`status = $${idx++}`);
      params.push(input.status);
    }

    params.push(id, tenantId);

    const result = await this.db.query(
      `UPDATE departments SET ${setClauses.join(', ')}
       WHERE id = $${idx++} AND tenant_id = $${idx}
       RETURNING id, tenant_id, name, code, description, status, created_at, updated_at`,
      params,
    );
    return result.rows.length ? this.mapRow(result.rows[0]) : null;
  }

  private mapRow(row: Record<string, unknown>): Department {
    return {
      id: row.id as string,
      tenantId: row.tenant_id as string,
      name: row.name as string,
      code: (row.code as string | null) ?? null,
      description: (row.description as string | null) ?? null,
      status: row.status as Department['status'],
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    };
  }
}
