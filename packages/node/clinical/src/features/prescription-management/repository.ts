import { Pool } from 'pg';
import {
  Prescription,
  PrescriptionItem,
  CreatePrescriptionInput,
  CreatePrescriptionItemInput,
  ListPrescriptionsFilter,
  PrescriptionStatus,
} from './types';
import { rowToCamel } from '../../shared/utils';
import { DatabaseError } from '../../shared/errors';

export class PrescriptionRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    filter: ListPrescriptionsFilter
  ): Promise<{ rows: Prescription[]; total: number }> {
    const conditions: string[] = ['p.tenant_id = $1'];
    const params: unknown[] = [filter.tenantId];
    let idx = 2;

    if (filter.encounterId) {
      conditions.push(`p.encounter_id = $${idx++}`);
      params.push(filter.encounterId);
    }
    if (filter.patientId) {
      conditions.push(`p.patient_id = $${idx++}`);
      params.push(filter.patientId);
    }
    if (filter.status) {
      conditions.push(`p.status = $${idx++}`);
      params.push(filter.status);
    }

    const where = conditions.join(' AND ');

    try {
      const countResult = await this.pool.query(
        `SELECT COUNT(*) AS total FROM prescriptions p WHERE ${where}`,
        params
      );
      const dataResult = await this.pool.query(
        `SELECT p.* FROM prescriptions p WHERE ${where}
         ORDER BY p.created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, filter.limit, filter.offset]
      );
      return {
        rows: dataResult.rows.map((r) => rowToCamel<Prescription>(r)),
        total: parseInt(countResult.rows[0].total, 10),
      };
    } catch (err) {
      throw new DatabaseError('Failed to list prescriptions', err);
    }
  }

  async findById(id: string, tenantId: string): Promise<Prescription | null> {
    try {
      const result = await this.pool.query(
        'SELECT * FROM prescriptions WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<Prescription>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to find prescription', err);
    }
  }

  async create(input: CreatePrescriptionInput): Promise<Prescription> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const prescResult = await client.query(
        `INSERT INTO prescriptions (
          encounter_id, patient_id, tenant_id, prescribed_by, status, notes
        ) VALUES ($1, $2, $3, $4, 'draft', $5)
        RETURNING *`,
        [
          input.encounterId,
          input.patientId,
          input.tenantId,
          input.prescribedById,
          input.notes ?? null,
        ]
      );

      const prescription = rowToCamel<Prescription>(prescResult.rows[0]);

      for (const item of input.items) {
        await client.query(
          `INSERT INTO prescription_items (
            prescription_id, drug_name, generic_name, dosage, frequency,
            duration, route, instructions, refill_count, substitution_allowed
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            prescription.id,
            item.drugName,
            item.genericName ?? null,
            item.dosage,
            item.frequency,
            item.duration,
            item.route ?? null,
            item.instructions ?? null,
            item.refillCount ?? 0,
            item.substitutionAllowed ?? true,
          ]
        );
      }

      await client.query('COMMIT');
      return prescription;
    } catch (err) {
      await client.query('ROLLBACK');
      throw new DatabaseError('Failed to create prescription', err);
    } finally {
      client.release();
    }
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: PrescriptionStatus,
    extra?: { sentToPharmacyAt?: string }
  ): Promise<Prescription | null> {
    const setClauses: string[] = ['status = $1', 'updated_at = now()'];
    const params: unknown[] = [status];
    let idx = 2;

    if (extra?.sentToPharmacyAt) {
      setClauses.push(`sent_to_pharmacy_at = $${idx++}`);
      params.push(extra.sentToPharmacyAt);
    }

    params.push(id, tenantId);

    try {
      const result = await this.pool.query(
        `UPDATE prescriptions SET ${setClauses.join(', ')}
         WHERE id = $${idx} AND tenant_id = $${idx + 1}
         RETURNING *`,
        params
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<Prescription>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to update prescription status', err);
    }
  }

  async getItems(prescriptionId: string): Promise<PrescriptionItem[]> {
    try {
      const result = await this.pool.query(
        'SELECT * FROM prescription_items WHERE prescription_id = $1 ORDER BY created_at ASC',
        [prescriptionId]
      );
      return result.rows.map((r) => rowToCamel<PrescriptionItem>(r));
    } catch (err) {
      throw new DatabaseError('Failed to get prescription items', err);
    }
  }

  async addItem(
    prescriptionId: string,
    item: CreatePrescriptionItemInput
  ): Promise<PrescriptionItem> {
    try {
      const result = await this.pool.query(
        `INSERT INTO prescription_items (
          prescription_id, drug_name, generic_name, dosage, frequency,
          duration, route, instructions, refill_count, substitution_allowed
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          prescriptionId,
          item.drugName,
          item.genericName ?? null,
          item.dosage,
          item.frequency,
          item.duration,
          item.route ?? null,
          item.instructions ?? null,
          item.refillCount ?? 0,
          item.substitutionAllowed ?? true,
        ]
      );
      return rowToCamel<PrescriptionItem>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to add prescription item', err);
    }
  }
}
