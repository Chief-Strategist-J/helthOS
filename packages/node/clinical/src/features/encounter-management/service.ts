import { EncounterRepository } from './repository';
import {
  Encounter,
  Diagnosis,
  CreateEncounterInput,
  UpdateEncounterInput,
  AddDiagnosisInput,
  ListEncountersFilter,
} from './types';
import {
  NotFoundError,
  EncounterLockedError,
  ConflictError,
} from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class EncounterService {
  constructor(private readonly encounterRepository: EncounterRepository) {}

  async createEncounter(input: CreateEncounterInput): Promise<Encounter> {
    return this.encounterRepository.create(input);
  }

  async getEncounter(id: string, tenantId: string): Promise<Encounter> {
    const encounter = await this.encounterRepository.findById(id, tenantId);
    if (!encounter) {
      throw new NotFoundError('Encounter', id);
    }
    return encounter;
  }

  async updateEncounter(
    id: string,
    tenantId: string,
    input: UpdateEncounterInput
  ): Promise<Encounter> {
    const existing = await this.encounterRepository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Encounter', id);
    }
    if (existing.status === 'finalized' || existing.status === 'discharged') {
      throw new EncounterLockedError(id);
    }
    const updated = await this.encounterRepository.update(id, tenantId, input);
    if (!updated) {
      throw new NotFoundError('Encounter', id);
    }
    return updated;
  }

  async finalizeEncounter(
    id: string,
    tenantId: string,
    finalizedBy: string
  ): Promise<Encounter> {
    const existing = await this.encounterRepository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Encounter', id);
    }
    if (existing.status === 'finalized') {
      throw new ConflictError('Encounter is already finalized');
    }
    if (existing.status === 'discharged') {
      throw new ConflictError('Encounter is already discharged');
    }

    const updated = await this.encounterRepository.updateStatus(
      id,
      tenantId,
      'finalized',
      {
        finalizedAt: new Date().toISOString(),
        finalizedBy,
      }
    );
    if (!updated) {
      throw new NotFoundError('Encounter', id);
    }
    return updated;
  }

  async dischargeEncounter(
    id: string,
    tenantId: string,
    dischargeNotes: string
  ): Promise<Encounter> {
    const existing = await this.encounterRepository.findById(id, tenantId);
    if (!existing) {
      throw new NotFoundError('Encounter', id);
    }
    if (existing.status === 'discharged') {
      throw new ConflictError('Encounter is already discharged');
    }
    if (existing.status !== 'finalized') {
      throw new ConflictError(
        'Encounter must be finalized before discharge'
      );
    }

    const updated = await this.encounterRepository.updateStatus(
      id,
      tenantId,
      'discharged',
      {
        dischargeNotes,
        dischargedAt: new Date().toISOString(),
      }
    );
    if (!updated) {
      throw new NotFoundError('Encounter', id);
    }
    return updated;
  }

  async addDiagnosis(input: AddDiagnosisInput): Promise<Diagnosis> {
    const encounter = await this.encounterRepository.findById(
      input.encounterId,
      input.tenantId
    );
    if (!encounter) {
      throw new NotFoundError('Encounter', input.encounterId);
    }
    if (encounter.status === 'finalized' || encounter.status === 'discharged') {
      throw new EncounterLockedError(input.encounterId);
    }
    return this.encounterRepository.addDiagnosis(input);
  }

  async removeDiagnosis(
    diagnosisId: string,
    encounterId: string,
    tenantId: string
  ): Promise<void> {
    const encounter = await this.encounterRepository.findById(
      encounterId,
      tenantId
    );
    if (!encounter) {
      throw new NotFoundError('Encounter', encounterId);
    }
    if (encounter.status === 'finalized' || encounter.status === 'discharged') {
      throw new EncounterLockedError(encounterId);
    }
    const removed = await this.encounterRepository.removeDiagnosis(
      diagnosisId,
      encounterId,
      tenantId
    );
    if (!removed) {
      throw new NotFoundError('Diagnosis', diagnosisId);
    }
  }

  async listEncounters(
    filter: ListEncountersFilter
  ): Promise<PaginatedResult<Encounter>> {
    const { rows, total } = await this.encounterRepository.findAll(filter);
    return {
      data: rows,
      pagination: {
        total,
        limit: filter.limit,
        offset: filter.offset,
      },
    };
  }

  async getEncountersByPatient(
    tenantId: string,
    patientId: string,
    limit: number,
    offset: number
  ): Promise<PaginatedResult<Encounter>> {
    return this.listEncounters({ tenantId, patientId, limit, offset });
  }

  async getDiagnoses(encounterId: string, tenantId: string): Promise<Diagnosis[]> {
    const encounter = await this.encounterRepository.findById(
      encounterId,
      tenantId
    );
    if (!encounter) {
      throw new NotFoundError('Encounter', encounterId);
    }
    return this.encounterRepository.getDiagnoses(encounterId, tenantId);
  }
}
