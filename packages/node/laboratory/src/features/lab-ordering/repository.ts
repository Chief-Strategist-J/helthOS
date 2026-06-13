import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { LabOrder, LabOrderTest, CreateLabOrderInput, ListOrdersParams, LabOrderStatus } from './types';
import { rowToCamel } from '../../shared/utils';

export class LabOrderRepository {
  constructor(private readonly db: Pool) {}

  async findAll(params: ListOrdersParams): Promise<{ rows: LabOrder[]; total: number }> {
    const conditions: string[] = ['o.tenant_id = $1'];
    const values: unknown[] = [params.tenantId];
    let paramIdx = 2;

    if (params.status) {
      conditions.push(`o.status = $${paramIdx++}`);
      values.push(params.status);
    }

    if (params.patientId) {
      conditions.push(`o.patient_id = $${paramIdx++}`);
      values.push(params.patientId);
    }

    const where = conditions.join(' AND ');
    const limit = params.limit ?? 20;
    const offset = params.offset ?? 0;

    const countResult = await this.db.query(
      `SELECT COUNT(*) FROM lab_orders o WHERE ${where}`,
      values
    );

    const result = await this.db.query(
      `SELECT * FROM lab_orders o WHERE ${where} ORDER BY o.created_at DESC LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...values, limit, offset]
    );

    return {
      rows: result.rows.map((r) => rowToCamel<LabOrder>(r)),
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  async findById(id: string, tenantId: string): Promise<LabOrder | null> {
    const result = await this.db.query(
      'SELECT * FROM lab_orders WHERE id = $1 AND tenant_id = $2',
      [id, tenantId]
    );
    return result.rows.length ? rowToCamel<LabOrder>(result.rows[0]) : null;
  }

  async create(input: CreateLabOrderInput): Promise<LabOrder> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');

      const orderId = uuidv4();
      const orderResult = await client.query(
        `INSERT INTO lab_orders (id, tenant_id, patient_id, encounter_id, requested_by, status, priority, notes)
         VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7)
         RETURNING *`,
        [
          orderId,
          input.tenantId,
          input.patientId,
          input.encounterId ?? null,
          input.requestedBy,
          input.priority ?? 'routine',
          input.notes ?? null,
        ]
      );

      for (const test of input.tests) {
        await client.query(
          `INSERT INTO lab_order_tests (id, lab_order_id, test_id, status, priority, result_status)
           VALUES ($1, $2, $3, 'pending', $4, 'pending')`,
          [uuidv4(), orderId, test.testId, test.priority ?? 'routine']
        );
      }

      await client.query('COMMIT');
      return rowToCamel<LabOrder>(orderResult.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async update(id: string, tenantId: string, fields: Partial<LabOrder>): Promise<LabOrder | null> {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    const columnMap: Record<string, string> = {
      status: 'status',
      priority: 'priority',
      notes: 'notes',
    };

    for (const [key, value] of Object.entries(fields)) {
      const column = columnMap[key];
      if (column) {
        setClauses.push(`${column} = $${paramIdx++}`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) return this.findById(id, tenantId);

    setClauses.push(`updated_at = now()`);
    values.push(id, tenantId);

    const result = await this.db.query(
      `UPDATE lab_orders SET ${setClauses.join(', ')} WHERE id = $${paramIdx++} AND tenant_id = $${paramIdx} RETURNING *`,
      values
    );

    return result.rows.length ? rowToCamel<LabOrder>(result.rows[0]) : null;
  }

  async updateStatus(id: string, tenantId: string, status: LabOrderStatus): Promise<LabOrder | null> {
    const result = await this.db.query(
      `UPDATE lab_orders SET status = $1, updated_at = now() WHERE id = $2 AND tenant_id = $3 RETURNING *`,
      [status, id, tenantId]
    );
    return result.rows.length ? rowToCamel<LabOrder>(result.rows[0]) : null;
  }

  async getByPatient(patientId: string, tenantId: string): Promise<LabOrder[]> {
    const result = await this.db.query(
      'SELECT * FROM lab_orders WHERE patient_id = $1 AND tenant_id = $2 ORDER BY created_at DESC',
      [patientId, tenantId]
    );
    return result.rows.map((r) => rowToCamel<LabOrder>(r));
  }

  async getByEncounter(encounterId: string, tenantId: string): Promise<LabOrder[]> {
    const result = await this.db.query(
      'SELECT * FROM lab_orders WHERE encounter_id = $1 AND tenant_id = $2 ORDER BY created_at DESC',
      [encounterId, tenantId]
    );
    return result.rows.map((r) => rowToCamel<LabOrder>(r));
  }

  async getOrderTests(labOrderId: string): Promise<LabOrderTest[]> {
    const result = await this.db.query(
      'SELECT * FROM lab_order_tests WHERE lab_order_id = $1 ORDER BY created_at ASC',
      [labOrderId]
    );
    return result.rows.map((r) => rowToCamel<LabOrderTest>(r));
  }
}
