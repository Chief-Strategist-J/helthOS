import { Pool, PoolClient } from 'pg';
import {
  Patient,
  CreatePatientRequest,
  UpdatePatientRequest,
  PatientSearchParams,
} from './types';

function mapRowToPatient(row: Record<string, unknown>): Patient {
  return {
    id: row['id'] as string,
    tenantId: row['tenant_id'] as string,
    mrn: row['mrn'] as string,
    firstName: row['first_name'] as string,
    lastName: row['last_name'] as string,
    middleName: row['middle_name'] as string | undefined,
    dob: row['date_of_birth'] as string,
    gender: row['gender'] as Patient['gender'],
    bloodType: row['blood_type'] as Patient['bloodType'],
    phone: row['phone'] as string,
    email: row['email'] as string | undefined,
    address: (row['address'] as Patient['address']) ?? {},
    emergencyContact: (row['emergency_contact'] as Patient['emergencyContact']) ?? {},
    insurance: (row['insurance'] as Patient['insurance']) ?? {},
    allergies: (row['allergies'] as string[]) ?? [],
    status: (row['status'] as Patient['status']) ?? 'active',
    notes: row['notes'] as string | undefined,
    createdBy: row['created_by'] as string | undefined,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  };
}

export class PatientRepository {
  constructor(private readonly db: Pool) {}

  async search(
    tenantId: string,
    params: PatientSearchParams,
    limit: number,
    offset: number,
  ): Promise<Patient[]> {
    const conditions: string[] = ['tenant_id = $1', 'deleted_at IS NULL'];
    const values: unknown[] = [tenantId];
    let idx = 2;

    if (params.q) {
      conditions.push(
        `(first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR mrn ILIKE $${idx} OR phone ILIKE $${idx} OR email ILIKE $${idx})`,
      );
      values.push(`%${params.q}%`);
      idx++;
    }

    if (params.status) {
      conditions.push(`status = $${idx}`);
      values.push(params.status);
      idx++;
    }

    values.push(limit);
    values.push(offset);

    const sql = `
      SELECT *
      FROM patients
      WHERE ${conditions.join(' AND ')}
      ORDER BY last_name, first_name
      LIMIT $${idx} OFFSET $${idx + 1}
    `;

    const result = await this.db.query(sql, values);
    return result.rows.map(mapRowToPatient);
  }

  async countByTenant(tenantId: string, params: PatientSearchParams = {}): Promise<number> {
    const conditions: string[] = ['tenant_id = $1', 'deleted_at IS NULL'];
    const values: unknown[] = [tenantId];
    let idx = 2;

    if (params.q) {
      conditions.push(
        `(first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR mrn ILIKE $${idx} OR phone ILIKE $${idx} OR email ILIKE $${idx})`,
      );
      values.push(`%${params.q}%`);
      idx++;
    }

    if (params.status) {
      conditions.push(`status = $${idx}`);
      values.push(params.status);
      idx++;
    }

    const sql = `SELECT COUNT(*)::integer AS total FROM patients WHERE ${conditions.join(' AND ')}`;
    const result = await this.db.query(sql, values);
    return (result.rows[0] as { total: number })['total'];
  }

  async findById(id: string, tenantId: string): Promise<Patient | null> {
    const result = await this.db.query(
      'SELECT * FROM patients WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL',
      [id, tenantId],
    );
    if (result.rows.length === 0) return null;
    return mapRowToPatient(result.rows[0] as Record<string, unknown>);
  }

  async create(data: CreatePatientRequest & { tenantId: string; mrn: string }): Promise<Patient> {
    const sql = `
      INSERT INTO patients (
        tenant_id, mrn, first_name, last_name, middle_name, date_of_birth,
        gender, blood_type, phone, email, address, emergency_contact,
        insurance, allergies, notes, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16
      )
      RETURNING *
    `;

    const result = await this.db.query(sql, [
      data.tenantId,
      data.mrn,
      data.firstName,
      data.lastName,
      data.middleName ?? null,
      data.dob,
      data.gender,
      data.bloodType ?? null,
      data.phone,
      data.email ?? null,
      JSON.stringify(data.address ?? {}),
      JSON.stringify(data.emergencyContact ?? {}),
      JSON.stringify(data.insurance ?? {}),
      JSON.stringify(data.allergies ?? []),
      data.notes ?? null,
      data.createdBy ?? null,
    ]);

    return mapRowToPatient(result.rows[0] as Record<string, unknown>);
  }

  async update(
    id: string,
    tenantId: string,
    data: UpdatePatientRequest,
  ): Promise<Patient | null> {
    const setClauses: string[] = ['updated_at = NOW()'];
    const values: unknown[] = [];
    let idx = 1;

    const fieldMap: Array<[keyof UpdatePatientRequest, string, boolean]> = [
      ['firstName', 'first_name', false],
      ['lastName', 'last_name', false],
      ['middleName', 'middle_name', false],
      ['dob', 'date_of_birth', false],
      ['gender', 'gender', false],
      ['bloodType', 'blood_type', false],
      ['phone', 'phone', false],
      ['email', 'email', false],
      ['address', 'address', true],
      ['emergencyContact', 'emergency_contact', true],
      ['insurance', 'insurance', true],
      ['allergies', 'allergies', true],
      ['status', 'status', false],
      ['notes', 'notes', false],
    ];

    for (const [jsKey, dbCol, isJson] of fieldMap) {
      if (data[jsKey] !== undefined) {
        setClauses.push(`${dbCol} = $${idx}`);
        values.push(isJson ? JSON.stringify(data[jsKey]) : data[jsKey]);
        idx++;
      }
    }

    values.push(id);
    values.push(tenantId);

    const sql = `
      UPDATE patients
      SET ${setClauses.join(', ')}
      WHERE id = $${idx} AND tenant_id = $${idx + 1} AND deleted_at IS NULL
      RETURNING *
    `;

    const result = await this.db.query(sql, values);
    if (result.rows.length === 0) return null;
    return mapRowToPatient(result.rows[0] as Record<string, unknown>);
  }

  async findPossibleDuplicates(
    tenantId: string,
    firstName: string,
    lastName: string,
    dob: string,
    phone?: string,
  ): Promise<Array<{ patient: Patient; similarity: number }>> {
    // Use pg_trgm similarity for fuzzy name matching combined with exact dob or phone match
    const sql = `
      SELECT *,
        (
          similarity(first_name, $2) * 0.35 +
          similarity(last_name, $3) * 0.35 +
          CASE WHEN date_of_birth::text = $4 THEN 0.20 ELSE 0 END +
          CASE WHEN $5::text IS NOT NULL AND phone = $5 THEN 0.10 ELSE 0 END
        ) AS similarity_score
      FROM patients
      WHERE tenant_id = $1
        AND deleted_at IS NULL
        AND (
          similarity(first_name, $2) > 0.3
          OR similarity(last_name, $3) > 0.3
          OR (date_of_birth::text = $4 AND (
            similarity(first_name, $2) > 0.1 OR similarity(last_name, $3) > 0.1
          ))
        )
      ORDER BY similarity_score DESC
      LIMIT 10
    `;

    const result = await this.db.query(sql, [tenantId, firstName, lastName, dob, phone ?? null]);

    return result.rows
      .map((row) => ({
        patient: mapRowToPatient(row as Record<string, unknown>),
        similarity: parseFloat(String((row as Record<string, unknown>)['similarity_score'])),
      }))
      .filter((r) => r.similarity > 0.4);
  }

  async getNextMrnSequence(tenantId: string, prefix: string): Promise<number> {
    // Upsert the mrn_sequences row and atomically increment
    const sql = `
      INSERT INTO mrn_sequences (tenant_id, prefix, last_sequence)
      VALUES ($1, $2, 1)
      ON CONFLICT (tenant_id) DO UPDATE
        SET last_sequence = mrn_sequences.last_sequence + 1,
            updated_at    = NOW()
      RETURNING last_sequence
    `;
    const result = await this.db.query(sql, [tenantId, prefix]);
    return (result.rows[0] as { last_sequence: number })['last_sequence'];
  }
}
