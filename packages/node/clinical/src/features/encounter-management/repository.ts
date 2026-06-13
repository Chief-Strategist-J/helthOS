import { Pool, PoolClient } from 'pg';
import {
  Encounter,
  Diagnosis,
  CreateEncounterInput,
  UpdateEncounterInput,
  AddDiagnosisInput,
  ListEncountersFilter,
  EncounterStatus,
} from './types';
import { rowToCamel } from '../../shared/utils';
import { DatabaseError } from '../../shared/errors';

export class EncounterRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    filter: ListEncountersFilter
  ): Promise<{ rows: Encounter[]; total: number }> {
    const conditions: string[] = ['tenant_id = $1'];
    const params: unknown[] = [filter.tenantId];
    let idx = 2;

    if (filter.patientId) {
      conditions.push(`patient_id = $${idx++}`);
      params.push(filter.patientId);
    }
    if (filter.providerId) {
      conditions.push(`provider_id = $${idx++}`);
      params.push(filter.providerId);
    }
    if (filter.status) {
      conditions.push(`status = $${idx++}`);
      params.push(filter.status);
    }

    const where = conditions.join(' AND ');

    try {
      const countResult = await this.pool.query(
        `SELECT COUNT(*) AS total FROM encounters WHERE ${where}`,
        params
      );

      const dataResult = await this.pool.query(
        `SELECT * FROM encounters WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, filter.limit, filter.offset]
      );

      return {
        rows: dataResult.rows.map((r) => rowToCamel<Encounter>(r)),
        total: parseInt(countResult.rows[0].total, 10),
      };
    } catch (err) {
      throw new DatabaseError('Failed to list encounters', err);
    }
  }

  async findById(id: string, tenantId: string): Promise<Encounter | null> {
    try {
      const result = await this.pool.query(
        'SELECT * FROM encounters WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<Encounter>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to find encounter', err);
    }
  }

  async create(input: CreateEncounterInput): Promise<Encounter> {
    try {
      const result = await this.pool.query(
        `INSERT INTO encounters (
          tenant_id, patient_id, provider_id, appointment_id,
          department_id, encounter_type, status, chief_complaint, vitals
        ) VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7, $8)
        RETURNING *`,
        [
          input.tenantId,
          input.patientId,
          input.providerId,
          input.appointmentId ?? null,
          input.departmentId,
          input.encounterType,
          input.chiefComplaint ?? null,
          JSON.stringify(input.vitals ?? {}),
        ]
      );
      return rowToCamel<Encounter>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to create encounter', err);
    }
  }

  async update(
    id: string,
    tenantId: string,
    input: UpdateEncounterInput
  ): Promise<Encounter | null> {
    const setClauses: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (input.chiefComplaint !== undefined) {
      setClauses.push(`chief_complaint = $${idx++}`);
      params.push(input.chiefComplaint);
    }
    if (input.vitals !== undefined) {
      setClauses.push(`vitals = $${idx++}`);
      params.push(JSON.stringify(input.vitals));
    }
    if (input.examinationNotes !== undefined) {
      setClauses.push(`examination_notes = $${idx++}`);
      params.push(input.examinationNotes);
    }
    if (input.treatmentPlan !== undefined) {
      setClauses.push(`treatment_plan = $${idx++}`);
      params.push(input.treatmentPlan);
    }
    if (input.followUpDate !== undefined) {
      setClauses.push(`follow_up_date = $${idx++}`);
      params.push(input.followUpDate);
    }
    if (input.status !== undefined) {
      setClauses.push(`status = $${idx++}`);
      params.push(input.status);
    }

    if (setClauses.length === 0) {
      return this.findById(id, tenantId);
    }

    setClauses.push(`updated_at = now()`);
    params.push(id, tenantId);

    try {
      const result = await this.pool.query(
        `UPDATE encounters SET ${setClauses.join(', ')}
         WHERE id = $${idx} AND tenant_id = $${idx + 1}
         RETURNING *`,
        params
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<Encounter>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to update encounter', err);
    }
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: EncounterStatus,
    extra?: {
      finalizedAt?: string;
      finalizedBy?: string;
      dischargeNotes?: string;
      dischargedAt?: string;
    }
  ): Promise<Encounter | null> {
    const setClauses: string[] = ['status = $1', 'updated_at = now()'];
    const params: unknown[] = [status];
    let idx = 2;

    if (extra?.finalizedAt) {
      setClauses.push(`finalized_at = $${idx++}`);
      params.push(extra.finalizedAt);
    }
    if (extra?.finalizedBy) {
      setClauses.push(`finalized_by = $${idx++}`);
      params.push(extra.finalizedBy);
    }
    if (extra?.dischargeNotes) {
      setClauses.push(`discharge_notes = $${idx++}`);
      params.push(extra.dischargeNotes);
    }
    if (extra?.dischargedAt) {
      setClauses.push(`discharged_at = $${idx++}`);
      params.push(extra.dischargedAt);
    }

    params.push(id, tenantId);

    try {
      const result = await this.pool.query(
        `UPDATE encounters SET ${setClauses.join(', ')}
         WHERE id = $${idx} AND tenant_id = $${idx + 1}
         RETURNING *`,
        params
      );
      if (result.rows.length === 0) return null;
      return rowToCamel<Encounter>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to update encounter status', err);
    }
  }

  async addDiagnosis(input: AddDiagnosisInput): Promise<Diagnosis> {
    try {
      const result = await this.pool.query(
        `INSERT INTO diagnoses (
          encounter_id, tenant_id, icd10_code, description,
          diagnosis_type, notes, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *`,
        [
          input.encounterId,
          input.tenantId,
          input.icd10Code ?? null,
          input.description,
          input.diagnosisType ?? 'primary',
          input.notes ?? null,
          input.createdBy ?? null,
        ]
      );
      return rowToCamel<Diagnosis>(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to add diagnosis', err);
    }
  }

  async removeDiagnosis(
    diagnosisId: string,
    encounterId: string,
    tenantId: string
  ): Promise<boolean> {
    try {
      const result = await this.pool.query(
        'DELETE FROM diagnoses WHERE id = $1 AND encounter_id = $2 AND tenant_id = $3',
        [diagnosisId, encounterId, tenantId]
      );
      return (result.rowCount ?? 0) > 0;
    } catch (err) {
      throw new DatabaseError('Failed to remove diagnosis', err);
    }
  }

  async getDiagnoses(encounterId: string, tenantId: string): Promise<Diagnosis[]> {
    try {
      const result = await this.pool.query(
        'SELECT * FROM diagnoses WHERE encounter_id = $1 AND tenant_id = $2 ORDER BY created_at ASC',
        [encounterId, tenantId]
      );
      return result.rows.map((r) => rowToCamel<Diagnosis>(r));
    } catch (err) {
      throw new DatabaseError('Failed to get diagnoses', err);
    }
  }
}
