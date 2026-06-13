import { Pool, PoolClient } from 'pg';
import { Appointment, AppointmentFilters, AppointmentPagination, AppointmentStatus } from './types';
import { PaginatedResult } from '../../shared/types';
import { getDayBounds } from '../../shared/utils';

function rowToAppointment(row: Record<string, unknown>): Appointment {
  return {
    id: row['id'] as string,
    tenantId: row['tenant_id'] as string,
    patientId: row['patient_id'] as string,
    providerId: row['provider_id'] as string,
    departmentId: (row['department_id'] as string) ?? null,
    branchId: (row['branch_id'] as string) ?? null,
    appointmentType: row['appointment_type'] as Appointment['appointmentType'],
    scheduledAt: new Date(row['scheduled_at'] as string),
    durationMinutes: row['duration_minutes'] as number,
    reason: (row['reason'] as string) ?? null,
    status: row['status'] as AppointmentStatus,
    notes: (row['notes'] as string) ?? null,
    cancelledReason: (row['cancelled_reason'] as string) ?? null,
    rescheduledFromId: (row['rescheduled_from_id'] as string) ?? null,
    createdBy: (row['created_by'] as string) ?? null,
    createdAt: new Date(row['created_at'] as string),
    updatedAt: new Date(row['updated_at'] as string),
  };
}

export class AppointmentRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    tenantId: string,
    filters: AppointmentFilters,
    pagination: AppointmentPagination,
  ): Promise<PaginatedResult<Appointment>> {
    const conditions: string[] = ['a.tenant_id = $1'];
    const values: unknown[] = [tenantId];
    let idx = 2;

    if (filters.providerId) {
      conditions.push(`a.provider_id = $${idx++}`);
      values.push(filters.providerId);
    }
    if (filters.patientId) {
      conditions.push(`a.patient_id = $${idx++}`);
      values.push(filters.patientId);
    }
    if (filters.departmentId) {
      conditions.push(`a.department_id = $${idx++}`);
      values.push(filters.departmentId);
    }
    if (filters.status) {
      conditions.push(`a.status = $${idx++}`);
      values.push(filters.status);
    }
    if (filters.date) {
      const { startOfDay, endOfDay } = getDayBounds(new Date(filters.date));
      conditions.push(`a.scheduled_at >= $${idx++} AND a.scheduled_at <= $${idx++}`);
      values.push(startOfDay, endOfDay);
    }

    const where = conditions.join(' AND ');
    const offset = (pagination.page - 1) * pagination.pageSize;

    const countQuery = `SELECT COUNT(*) FROM appointments a WHERE ${where}`;
    const dataQuery = `
      SELECT a.*
      FROM appointments a
      WHERE ${where}
      ORDER BY a.scheduled_at ASC
      LIMIT $${idx++} OFFSET $${idx++}
    `;

    values.push(pagination.pageSize, offset);

    const [countResult, dataResult] = await Promise.all([
      this.pool.query(countQuery, values.slice(0, values.length - 2)),
      this.pool.query(dataQuery, values),
    ]);

    return {
      data: dataResult.rows.map(rowToAppointment),
      total: parseInt(countResult.rows[0].count, 10),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
  }

  async findById(id: string, tenantId: string): Promise<Appointment | null> {
    const result = await this.pool.query(
      'SELECT * FROM appointments WHERE id = $1 AND tenant_id = $2',
      [id, tenantId],
    );
    return result.rows.length > 0 ? rowToAppointment(result.rows[0]) : null;
  }

  async create(
    tenantId: string,
    data: {
      patientId: string;
      providerId: string;
      departmentId?: string;
      branchId?: string;
      appointmentType: string;
      scheduledAt: Date;
      durationMinutes: number;
      reason?: string;
      notes?: string;
      createdBy?: string;
    },
    client?: PoolClient,
  ): Promise<Appointment> {
    const executor = client ?? this.pool;
    const result = await executor.query(
      `INSERT INTO appointments (
        tenant_id, patient_id, provider_id, department_id, branch_id,
        appointment_type, scheduled_at, duration_minutes, reason, notes,
        created_by, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'booked')
      RETURNING *`,
      [
        tenantId,
        data.patientId,
        data.providerId,
        data.departmentId ?? null,
        data.branchId ?? null,
        data.appointmentType,
        data.scheduledAt,
        data.durationMinutes,
        data.reason ?? null,
        data.notes ?? null,
        data.createdBy ?? null,
      ],
    );
    return rowToAppointment(result.rows[0]);
  }

  async update(
    id: string,
    tenantId: string,
    data: { notes?: string; reason?: string; durationMinutes?: number },
  ): Promise<Appointment | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const values: unknown[] = [];
    let idx = 1;

    if (data.notes !== undefined) {
      setClauses.push(`notes = $${idx++}`);
      values.push(data.notes);
    }
    if (data.reason !== undefined) {
      setClauses.push(`reason = $${idx++}`);
      values.push(data.reason);
    }
    if (data.durationMinutes !== undefined) {
      setClauses.push(`duration_minutes = $${idx++}`);
      values.push(data.durationMinutes);
    }

    values.push(id, tenantId);

    const result = await this.pool.query(
      `UPDATE appointments SET ${setClauses.join(', ')}
       WHERE id = $${idx++} AND tenant_id = $${idx++}
       RETURNING *`,
      values,
    );
    return result.rows.length > 0 ? rowToAppointment(result.rows[0]) : null;
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: AppointmentStatus,
    extra?: { cancelledReason?: string },
    client?: PoolClient,
  ): Promise<Appointment | null> {
    const executor = client ?? this.pool;
    const setClauses = ['status = $1', 'updated_at = now()'];
    const values: unknown[] = [status];
    let idx = 2;

    if (extra?.cancelledReason !== undefined) {
      setClauses.push(`cancelled_reason = $${idx++}`);
      values.push(extra.cancelledReason);
    }

    values.push(id, tenantId);

    const result = await executor.query(
      `UPDATE appointments SET ${setClauses.join(', ')}
       WHERE id = $${idx++} AND tenant_id = $${idx++}
       RETURNING *`,
      values,
    );
    return result.rows.length > 0 ? rowToAppointment(result.rows[0]) : null;
  }

  async getQueueByDepartment(
    tenantId: string,
    departmentId: string,
    date: Date,
  ): Promise<Appointment[]> {
    const { startOfDay, endOfDay } = getDayBounds(date);
    const result = await this.pool.query(
      `SELECT * FROM appointments
       WHERE tenant_id = $1
         AND department_id = $2
         AND scheduled_at >= $3
         AND scheduled_at <= $4
         AND status NOT IN ('cancelled', 'no_show', 'rescheduled')
       ORDER BY
         CASE WHEN status = 'arrived' THEN 0 ELSE 1 END ASC,
         scheduled_at ASC`,
      [tenantId, departmentId, startOfDay, endOfDay],
    );
    return result.rows.map(rowToAppointment);
  }

  async findConflicts(
    providerId: string,
    tenantId: string,
    startAt: Date,
    endAt: Date,
    excludeId?: string,
  ): Promise<Appointment[]> {
    const conditions = [
      'provider_id = $1',
      'tenant_id = $2',
      'scheduled_at < $3',
      `(scheduled_at + (duration_minutes * INTERVAL '1 minute')) > $4`,
      `status NOT IN ('cancelled', 'no_show', 'rescheduled')`,
    ];
    const values: unknown[] = [providerId, tenantId, endAt, startAt];

    if (excludeId) {
      conditions.push(`id != $5`);
      values.push(excludeId);
    }

    const result = await this.pool.query(
      `SELECT * FROM appointments WHERE ${conditions.join(' AND ')}`,
      values,
    );
    return result.rows.map(rowToAppointment);
  }

  async countByDate(tenantId: string, date: Date): Promise<number> {
    const { startOfDay, endOfDay } = getDayBounds(date);
    const result = await this.pool.query(
      `SELECT COUNT(*) FROM appointments
       WHERE tenant_id = $1
         AND scheduled_at >= $2
         AND scheduled_at <= $3
         AND status NOT IN ('cancelled', 'no_show', 'rescheduled')`,
      [tenantId, startOfDay, endOfDay],
    );
    return parseInt(result.rows[0].count, 10);
  }

  getPool(): Pool {
    return this.pool;
  }
}
