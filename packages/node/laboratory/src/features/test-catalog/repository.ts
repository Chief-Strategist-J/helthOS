import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { LabTest, CreateLabTestInput, UpdateLabTestInput, SearchTestsParams } from './types';
import { rowToCamel } from '../../shared/utils';

export class CatalogRepository {
  constructor(private readonly db: Pool) {}

  async findAll(params?: SearchTestsParams): Promise<LabTest[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    if (params?.tenantId) {
      conditions.push(`(tenant_id = $${paramIdx++} OR tenant_id IS NULL)`);
      values.push(params.tenantId);
    }

    if (params?.category) {
      conditions.push(`category = $${paramIdx++}`);
      values.push(params.category);
    }

    if (params?.isActive !== undefined) {
      conditions.push(`is_active = $${paramIdx++}`);
      values.push(params.isActive);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.db.query(
      `SELECT * FROM lab_tests ${where} ORDER BY category, name`,
      values
    );
    return result.rows.map((r) => rowToCamel<LabTest>(r));
  }

  async findById(id: string): Promise<LabTest | null> {
    const result = await this.db.query('SELECT * FROM lab_tests WHERE id = $1', [id]);
    return result.rows.length ? rowToCamel<LabTest>(result.rows[0]) : null;
  }

  async search(params: SearchTestsParams): Promise<LabTest[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    if (params.query) {
      conditions.push(`(name ILIKE $${paramIdx} OR code ILIKE $${paramIdx})`);
      values.push(`%${params.query}%`);
      paramIdx++;
    }

    if (params.category) {
      conditions.push(`category = $${paramIdx++}`);
      values.push(params.category);
    }

    if (params.tenantId) {
      conditions.push(`(tenant_id = $${paramIdx++} OR tenant_id IS NULL)`);
      values.push(params.tenantId);
    }

    if (params.isActive !== undefined) {
      conditions.push(`is_active = $${paramIdx++}`);
      values.push(params.isActive);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.db.query(
      `SELECT * FROM lab_tests ${where} ORDER BY category, name LIMIT 50`,
      values
    );
    return result.rows.map((r) => rowToCamel<LabTest>(r));
  }

  async create(input: CreateLabTestInput): Promise<LabTest> {
    const id = uuidv4();
    const result = await this.db.query(
      `INSERT INTO lab_tests (id, tenant_id, name, code, category, unit, reference_range, turnaround_hours, price, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        id,
        input.tenantId ?? null,
        input.name,
        input.code,
        input.category,
        input.unit,
        input.referenceRange,
        input.turnaroundHours ?? 24,
        input.price ?? null,
        input.isActive ?? true,
      ]
    );
    return rowToCamel<LabTest>(result.rows[0]);
  }

  async update(id: string, input: UpdateLabTestInput): Promise<LabTest | null> {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    const columnMap: Record<string, string> = {
      name: 'name',
      category: 'category',
      unit: 'unit',
      referenceRange: 'reference_range',
      turnaroundHours: 'turnaround_hours',
      price: 'price',
      isActive: 'is_active',
    };

    for (const [key, value] of Object.entries(input)) {
      const column = columnMap[key];
      if (column !== undefined) {
        setClauses.push(`${column} = $${paramIdx++}`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return this.findById(id);

    setClauses.push(`updated_at = now()`);
    values.push(id);

    const result = await this.db.query(
      `UPDATE lab_tests SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    return result.rows.length ? rowToCamel<LabTest>(result.rows[0]) : null;
  }
}
