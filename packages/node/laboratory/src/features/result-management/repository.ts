import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { LabResult, EnterResultInput } from './types';
import { rowToCamel } from '../../shared/utils';

export class ResultRepository {
  constructor(private readonly db: Pool) {}

  async create(input: EnterResultInput): Promise<LabResult> {
    const id = uuidv4();
    const result = await this.db.query(
      `INSERT INTO lab_results
         (id, tenant_id, lab_order_id, lab_order_test_id, test_id, value, unit, reference_range, flags, notes, entered_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        id,
        input.tenantId,
        input.labOrderId,
        input.labOrderTestId ?? null,
        input.testId,
        input.value ?? null,
        input.unit ?? null,
        input.referenceRange ?? null,
        input.flags ?? null,
        input.notes ?? null,
        input.enteredBy,
      ]
    );
    return rowToCamel<LabResult>(result.rows[0]);
  }

  async findById(id: string): Promise<LabResult | null> {
    const result = await this.db.query('SELECT * FROM lab_results WHERE id = $1', [id]);
    return result.rows.length ? rowToCamel<LabResult>(result.rows[0]) : null;
  }

  async findByOrder(labOrderId: string): Promise<LabResult[]> {
    const result = await this.db.query(
      'SELECT * FROM lab_results WHERE lab_order_id = $1 ORDER BY created_at ASC',
      [labOrderId]
    );
    return result.rows.map((r) => rowToCamel<LabResult>(r));
  }

  async update(id: string, fields: Partial<LabResult>): Promise<LabResult | null> {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    const columnMap: Record<string, string> = {
      value: 'value',
      unit: 'unit',
      referenceRange: 'reference_range',
      flags: 'flags',
      notes: 'notes',
      verifiedBy: 'verified_by',
      verifiedAt: 'verified_at',
      releasedBy: 'released_by',
      releasedAt: 'released_at',
    };

    for (const [key, value] of Object.entries(fields)) {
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
      `UPDATE lab_results SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    return result.rows.length ? rowToCamel<LabResult>(result.rows[0]) : null;
  }

  async updateStatus(id: string, status: string): Promise<LabResult | null> {
    const result = await this.db.query(
      `UPDATE lab_results SET updated_at = now() WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows.length ? rowToCamel<LabResult>(result.rows[0]) : null;
  }
}
