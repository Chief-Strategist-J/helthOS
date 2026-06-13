import {
  Appointment,
  AppointmentFilters,
  AppointmentPagination,
  CreateAppointmentRequest,
  QueueEntry,
  RescheduleRequest,
  UpdateAppointmentRequest,
} from './types';
import { AppointmentRepository } from './repository';
import { PaginatedResult } from '../../shared/types';
import { ConflictError, NotFoundError, UnprocessableError } from '../../shared/errors';

export class SchedulingService {
  constructor(private readonly repository: AppointmentRepository) {}

  async listAppointments(
    tenantId: string,
    filters: AppointmentFilters,
    pagination: AppointmentPagination,
  ): Promise<PaginatedResult<Appointment>> {
    return this.repository.findAll(tenantId, filters, pagination);
  }

  async createAppointment(
    tenantId: string,
    data: CreateAppointmentRequest,
  ): Promise<Appointment> {
    const scheduledAt = new Date(data.scheduledAt);
    const durationMinutes = data.durationMinutes ?? 30;
    const endAt = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);

    const isAvailable = await this.checkProviderAvailability(
      data.providerId,
      tenantId,
      scheduledAt,
      durationMinutes,
    );

    if (!isAvailable) {
      throw new ConflictError(
        `Provider ${data.providerId} has a conflicting appointment at ${scheduledAt.toISOString()}`,
      );
    }

    return this.repository.create(tenantId, {
      patientId: data.patientId,
      providerId: data.providerId,
      departmentId: data.departmentId,
      branchId: data.branchId,
      appointmentType: data.appointmentType ?? 'consultation',
      scheduledAt,
      durationMinutes,
      reason: data.reason,
      notes: data.notes,
      createdBy: data.createdBy,
    });
  }

  async getAppointment(id: string, tenantId: string): Promise<Appointment> {
    const appointment = await this.repository.findById(id, tenantId);
    if (!appointment) {
      throw new NotFoundError('Appointment', id);
    }
    return appointment;
  }

  async updateAppointment(
    id: string,
    tenantId: string,
    data: UpdateAppointmentRequest,
  ): Promise<Appointment> {
    const existing = await this.repository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Appointment', id);
    }

    const updated = await this.repository.update(id, tenantId, data);
    if (!updated) {
      throw new NotFoundError('Appointment', id);
    }
    return updated;
  }

  async checkIn(id: string, tenantId: string): Promise<Appointment> {
    const appointment = await this.repository.findById(id, tenantId);
    if (!appointment) {
      throw new NotFoundError('Appointment', id);
    }

    const allowedFromStatuses = ['booked', 'confirmed'];
    if (!allowedFromStatuses.includes(appointment.status)) {
      throw new UnprocessableError(
        `Cannot check in appointment with status '${appointment.status}'. Must be 'booked' or 'confirmed'.`,
      );
    }

    const updated = await this.repository.updateStatus(id, tenantId, 'arrived');
    if (!updated) {
      throw new NotFoundError('Appointment', id);
    }
    return updated;
  }

  async cancel(id: string, tenantId: string, reason: string): Promise<Appointment> {
    const appointment = await this.repository.findById(id, tenantId);
    if (!appointment) {
      throw new NotFoundError('Appointment', id);
    }

    const nonCancellableStatuses = ['completed', 'cancelled', 'no_show', 'rescheduled'];
    if (nonCancellableStatuses.includes(appointment.status)) {
      throw new UnprocessableError(
        `Cannot cancel appointment with status '${appointment.status}'.`,
      );
    }

    const updated = await this.repository.updateStatus(id, tenantId, 'cancelled', {
      cancelledReason: reason,
    });
    if (!updated) {
      throw new NotFoundError('Appointment', id);
    }
    return updated;
  }

  async noShow(id: string, tenantId: string): Promise<Appointment> {
    const appointment = await this.repository.findById(id, tenantId);
    if (!appointment) {
      throw new NotFoundError('Appointment', id);
    }

    const allowedFromStatuses = ['booked', 'confirmed', 'arrived'];
    if (!allowedFromStatuses.includes(appointment.status)) {
      throw new UnprocessableError(
        `Cannot mark appointment as no-show with status '${appointment.status}'.`,
      );
    }

    const updated = await this.repository.updateStatus(id, tenantId, 'no_show');
    if (!updated) {
      throw new NotFoundError('Appointment', id);
    }
    return updated;
  }

  async reschedule(
    id: string,
    tenantId: string,
    data: RescheduleRequest,
  ): Promise<Appointment> {
    const existing = await this.repository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Appointment', id);
    }

    const nonReschedulableStatuses = ['completed', 'cancelled', 'no_show', 'rescheduled'];
    if (nonReschedulableStatuses.includes(existing.status)) {
      throw new UnprocessableError(
        `Cannot reschedule appointment with status '${existing.status}'.`,
      );
    }

    const scheduledAt = new Date(data.scheduledAt);
    const durationMinutes = data.durationMinutes ?? existing.durationMinutes;

    const isAvailable = await this.checkProviderAvailability(
      existing.providerId,
      tenantId,
      scheduledAt,
      durationMinutes,
      id,
    );

    if (!isAvailable) {
      throw new ConflictError(
        `Provider ${existing.providerId} has a conflicting appointment at ${scheduledAt.toISOString()}`,
      );
    }

    const pool = this.repository.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      await this.repository.updateStatus(id, tenantId, 'rescheduled', undefined, client);

      const newAppointment = await this.repository.create(
        tenantId,
        {
          patientId: existing.patientId,
          providerId: existing.providerId,
          departmentId: existing.departmentId ?? undefined,
          branchId: existing.branchId ?? undefined,
          appointmentType: existing.appointmentType,
          scheduledAt,
          durationMinutes,
          reason: data.reason ?? existing.reason ?? undefined,
          notes: existing.notes ?? undefined,
          createdBy: existing.createdBy ?? undefined,
        },
        client,
      );

      await client.query(
        'UPDATE appointments SET rescheduled_from_id = $1 WHERE id = $2',
        [id, newAppointment.id],
      );

      await client.query('COMMIT');
      return newAppointment;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getTodayQueue(tenantId: string, departmentId: string): Promise<QueueEntry[]> {
    const today = new Date();
    const appointments = await this.repository.getQueueByDepartment(
      tenantId,
      departmentId,
      today,
    );

    return appointments.map((appt, index) => ({
      appointmentId: appt.id,
      patientId: appt.patientId,
      patientName: appt.patientId, // patient name resolution would require patient service call
      scheduledAt: appt.scheduledAt,
      checkedInAt: appt.status === 'arrived' ? appt.updatedAt : null,
      status: appt.status,
      queuePosition: index + 1,
    }));
  }

  async checkProviderAvailability(
    providerId: string,
    tenantId: string,
    startAt: Date,
    durationMinutes: number,
    excludeAppointmentId?: string,
  ): Promise<boolean> {
    const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);
    const conflicts = await this.repository.findConflicts(
      providerId,
      tenantId,
      startAt,
      endAt,
      excludeAppointmentId,
    );
    return conflicts.length === 0;
  }
}
