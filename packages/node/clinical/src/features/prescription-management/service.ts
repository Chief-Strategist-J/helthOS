import { PrescriptionRepository } from './repository';
import {
  Prescription,
  PrescriptionWithItems,
  CreatePrescriptionInput,
  ListPrescriptionsFilter,
} from './types';
import { NotFoundError, ConflictError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class PrescriptionService {
  constructor(
    private readonly prescriptionRepository: PrescriptionRepository
  ) {}

  async createPrescription(
    input: CreatePrescriptionInput
  ): Promise<PrescriptionWithItems> {
    const prescription = await this.prescriptionRepository.create(input);
    const items = await this.prescriptionRepository.getItems(prescription.id);
    return { ...prescription, items };
  }

  async cancelPrescription(
    id: string,
    tenantId: string
  ): Promise<Prescription> {
    const existing = await this.prescriptionRepository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Prescription', id);
    }
    if (existing.status === 'cancelled') {
      throw new ConflictError('Prescription is already cancelled');
    }
    if (existing.status === 'dispensed') {
      throw new ConflictError('Cannot cancel a dispensed prescription');
    }

    const updated = await this.prescriptionRepository.updateStatus(
      id,
      tenantId,
      'cancelled'
    );
    if (!updated) {
      throw new NotFoundError('Prescription', id);
    }
    return updated;
  }

  async sendToPharmacy(
    id: string,
    tenantId: string
  ): Promise<Prescription> {
    const existing = await this.prescriptionRepository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Prescription', id);
    }
    if (existing.status === 'cancelled') {
      throw new ConflictError('Cannot send cancelled prescription to pharmacy');
    }
    if (existing.status === 'sent_to_pharmacy') {
      throw new ConflictError('Prescription already sent to pharmacy');
    }
    if (existing.status === 'dispensed') {
      throw new ConflictError('Prescription already dispensed');
    }

    const updated = await this.prescriptionRepository.updateStatus(
      id,
      tenantId,
      'sent_to_pharmacy',
      { sentToPharmacyAt: new Date().toISOString() }
    );
    if (!updated) {
      throw new NotFoundError('Prescription', id);
    }
    return updated;
  }

  async getPrescriptionsByEncounter(
    tenantId: string,
    encounterId: string
  ): Promise<PrescriptionWithItems[]> {
    const { rows } = await this.prescriptionRepository.findAll({
      tenantId,
      encounterId,
      limit: 100,
      offset: 0,
    });
    const results = await Promise.all(
      rows.map(async (p) => {
        const items = await this.prescriptionRepository.getItems(p.id);
        return { ...p, items };
      })
    );
    return results;
  }

  async getPrescriptionsByPatient(
    tenantId: string,
    patientId: string,
    limit: number,
    offset: number
  ): Promise<PaginatedResult<PrescriptionWithItems>> {
    const { rows, total } = await this.prescriptionRepository.findAll({
      tenantId,
      patientId,
      limit,
      offset,
    });
    const data = await Promise.all(
      rows.map(async (p) => {
        const items = await this.prescriptionRepository.getItems(p.id);
        return { ...p, items };
      })
    );
    return { data, pagination: { total, limit, offset } };
  }

  async listPrescriptions(
    filter: ListPrescriptionsFilter
  ): Promise<PaginatedResult<PrescriptionWithItems>> {
    const { rows, total } = await this.prescriptionRepository.findAll(filter);
    const data = await Promise.all(
      rows.map(async (p) => {
        const items = await this.prescriptionRepository.getItems(p.id);
        return { ...p, items };
      })
    );
    return { data, pagination: { total, limit: filter.limit, offset: filter.offset } };
  }
}
