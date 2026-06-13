export type AppointmentStatus =
  | 'booked'
  | 'confirmed'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'rescheduled';

export type AppointmentType =
  | 'consultation'
  | 'follow_up'
  | 'procedure'
  | 'emergency'
  | 'telemedicine';

export interface Appointment {
  id: string;
  tenantId: string;
  patientId: string;
  providerId: string;
  departmentId: string | null;
  branchId: string | null;
  appointmentType: AppointmentType;
  scheduledAt: Date;
  durationMinutes: number;
  reason: string | null;
  status: AppointmentStatus;
  notes: string | null;
  cancelledReason: string | null;
  rescheduledFromId: string | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface QueueEntry {
  appointmentId: string;
  patientId: string;
  patientName: string;
  scheduledAt: Date;
  checkedInAt: Date | null;
  status: AppointmentStatus;
  queuePosition: number;
}

export interface CreateAppointmentRequest {
  patientId: string;
  providerId: string;
  departmentId?: string;
  branchId?: string;
  appointmentType?: AppointmentType;
  scheduledAt: string | Date;
  durationMinutes?: number;
  reason?: string;
  notes?: string;
  createdBy?: string;
}

export interface UpdateAppointmentRequest {
  notes?: string;
  reason?: string;
  durationMinutes?: number;
}

export interface RescheduleRequest {
  scheduledAt: string | Date;
  durationMinutes?: number;
  reason?: string;
}

export interface AppointmentFilters {
  providerId?: string;
  patientId?: string;
  departmentId?: string;
  status?: AppointmentStatus;
  date?: string;
}

export interface AppointmentPagination {
  page: number;
  pageSize: number;
}
