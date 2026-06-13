import { Pool, PoolClient } from 'pg';
import { toCamel } from '../../shared/utils';
import {
  Dispense,
  DispenseItem,
  PrescriptionQueueItem,
  CreateDispenseInput,
  DispensingQueueFilters,
} from './types';

export class DispensingRepository {
  constructor(private readonly pool: Pool) {}

  /**
   * Returns the dispensing queue. In a real multi-service setup this data
   * would come from a prescriptions service. Here we read dispenses joined
   * with a pharmacy-side queue table if one exists, or return dispenses with
   * pending status. For Stage 0 the queue is derived from dispenses that
   * haven't been marked dispensed yet — callers may augment with event data.
   */
  async getQueue(
    tenantId: string,
    filters: DispensingQueueFilters,
  ): Promise<{ items: PrescriptionQueueItem[]; total: number }> {
    const { status, page = 1, limit = 20 } = filters;
    const offset = (page - 1) * limit;
    const params: unknown[] = [tenantId];
    const conditions: string[] = ['d.tenant_id = $1'];

    if (status) {
      params.push(status);
      conditions.push(`d.status = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const countRes = await this.pool.query(
      `SELECT COUNT(*) AS total FROM dispenses d WHERE ${where}`,
      params,
    );
    const total = parseInt(countRes.rows[0].total as string, 10);

    params.push(limit, offset);
    const dataRes = await this.pool.query(
      `SELECT
         d.prescription_id,
         d.patient_id,
         d.status,
         d.created_at,
         d.updated_at
       FROM dispenses d
       WHERE ${where}
       ORDER BY d.created_at ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const items: PrescriptionQueueItem[] = dataRes.rows.map((row) => ({
      prescriptionId: row.prescription_id as string,
      patientId: row.patient_id as string,
      patientMrn: '',
      patientName: '',
      encounterId: '',
      status: row.status as string,
      items: [],
      createdAt: row.created_at as Date,
      sentAt: null,
    }));

    return { items, total };
  }

  async createDispense(
    input: CreateDispenseInput,
    client: PoolClient,
  ): Promise<Dispense> {
    const res = await client.query(
      `INSERT INTO dispenses
         (tenant_id, prescription_id, patient_id, dispensed_by, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.tenantId,
        input.prescriptionId,
        input.patientId,
        input.dispensedBy ?? null,
        input.status ?? 'full',
        input.notes ?? null,
      ],
    );

    const dispense = toCamel<Dispense>(res.rows[0]);

    const itemRows: DispenseItem[] = [];
    for (const item of input.items) {
      const itemRes = await client.query(
        `INSERT INTO dispense_items
           (dispense_id, prescription_item_id, drug_name, quantity_dispensed, batch_id, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          dispense.id,
          item.prescriptionItemId ?? null,
          item.drugName,
          item.quantityDispensed,
          item.batchId ?? null,
          item.notes ?? null,
        ],
      );
      itemRows.push(toCamel<DispenseItem>(itemRes.rows[0]));
    }

    dispense.items = itemRows;
    return dispense;
  }

  async getDispense(
    tenantId: string,
    dispenseId: string,
  ): Promise<Dispense | null> {
    const dispRes = await this.pool.query(
      `SELECT * FROM dispenses WHERE id = $1 AND tenant_id = $2`,
      [dispenseId, tenantId],
    );

    if (!dispRes.rows[0]) return null;

    const dispense = toCamel<Dispense>(dispRes.rows[0]);

    const itemsRes = await this.pool.query(
      `SELECT * FROM dispense_items WHERE dispense_id = $1 ORDER BY created_at ASC`,
      [dispenseId],
    );
    dispense.items = itemsRes.rows.map((r) => toCamel<DispenseItem>(r));

    return dispense;
  }

  async updatePrescriptionStatus(
    _tenantId: string,
    _prescriptionId: string,
    _status: string,
    client?: PoolClient,
  ): Promise<void> {
    // In Stage 0 the prescriptions service is external (no cross-package FK).
    // Status sync is done via events (prescription.dispensed).
    // Update local dispense record status if needed via the dispenses table.
    void client;
  }

  getPool(): Pool {
    return this.pool;
  }
}
