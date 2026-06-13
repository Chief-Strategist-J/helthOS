import { trace, SpanStatusCode } from '@opentelemetry/api';
import { PatientRepository } from './repository';
import {
  Patient,
  CreatePatientRequest,
  UpdatePatientRequest,
  PatientSearchParams,
  DuplicateCheckRequest,
  DuplicateCheckResult,
  PatientTimelineItem,
} from './types';
import { PaginatedResult, PaginationParams } from '../../shared/types';
import { NotFoundError } from '../../shared/errors';
import { formatDateForMrn, padSequence } from '../../shared/utils';

const tracer = trace.getTracer('patients-service');

export class PatientService {
  constructor(private readonly repository: PatientRepository) {}

  async searchPatients(
    tenantId: string,
    params: PatientSearchParams,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Patient>> {
    return tracer.startActiveSpan('PatientService.searchPatients', async (span) => {
      try {
        span.setAttributes({ 'tenant.id': tenantId, 'search.q': params.q ?? '' });
        const { page, pageSize } = pagination;
        const limit = pageSize;
        const offset = (page - 1) * pageSize;

        const [data, total] = await Promise.all([
          this.repository.search(tenantId, params, limit, offset),
          this.repository.countByTenant(tenantId, params),
        ]);

        return {
          data,
          pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
          },
        };
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async createPatient(tenantId: string, data: CreatePatientRequest): Promise<Patient> {
    return tracer.startActiveSpan('PatientService.createPatient', async (span) => {
      try {
        span.setAttributes({ 'tenant.id': tenantId });

        const mrnPrefix = process.env['MRN_PREFIX'] ?? 'HOS';
        const mrn = await this.generateMrn(tenantId, mrnPrefix);

        const patient = await this.repository.create({ ...data, tenantId, mrn });

        span.setAttributes({ 'patient.id': patient.id, 'patient.mrn': patient.mrn });
        return patient;
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async getPatient(id: string, tenantId: string): Promise<Patient> {
    return tracer.startActiveSpan('PatientService.getPatient', async (span) => {
      try {
        span.setAttributes({ 'patient.id': id, 'tenant.id': tenantId });
        const patient = await this.repository.findById(id, tenantId);
        if (!patient) {
          throw new NotFoundError('Patient', id);
        }
        return patient;
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async updatePatient(id: string, tenantId: string, data: UpdatePatientRequest): Promise<Patient> {
    return tracer.startActiveSpan('PatientService.updatePatient', async (span) => {
      try {
        span.setAttributes({ 'patient.id': id, 'tenant.id': tenantId });
        const patient = await this.repository.update(id, tenantId, data);
        if (!patient) {
          throw new NotFoundError('Patient', id);
        }
        return patient;
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async checkDuplicates(
    tenantId: string,
    data: DuplicateCheckRequest,
  ): Promise<DuplicateCheckResult> {
    return tracer.startActiveSpan('PatientService.checkDuplicates', async (span) => {
      try {
        span.setAttributes({ 'tenant.id': tenantId });
        const possibleDuplicates = await this.repository.findPossibleDuplicates(
          tenantId,
          data.firstName,
          data.lastName,
          data.dob,
          data.phone,
        );
        return { possibleDuplicates };
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async getTimeline(patientId: string, tenantId: string): Promise<PatientTimelineItem[]> {
    return tracer.startActiveSpan('PatientService.getTimeline', async (span) => {
      try {
        span.setAttributes({ 'patient.id': patientId, 'tenant.id': tenantId });

        // Verify patient exists and is scoped to tenant
        const patient = await this.repository.findById(patientId, tenantId);
        if (!patient) {
          throw new NotFoundError('Patient', patientId);
        }

        // Stage 0: Return registration event only.
        // Future stages will aggregate across encounter, lab, prescription services.
        const timeline: PatientTimelineItem[] = [
          {
            type: 'registration',
            date: patient.createdAt,
            summary: `Patient ${patient.firstName} ${patient.lastName} registered with MRN ${patient.mrn}`,
            id: patient.id,
            status: patient.status,
          },
        ];

        return timeline;
      } catch (err) {
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw err;
      } finally {
        span.end();
      }
    });
  }

  async generateMrn(tenantId: string, prefix: string): Promise<string> {
    const seq = await this.repository.getNextMrnSequence(tenantId, prefix);
    const dateStr = formatDateForMrn(new Date());
    return `${prefix}-${dateStr}-${padSequence(seq, 4)}`;
  }
}
