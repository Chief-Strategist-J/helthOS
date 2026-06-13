import { Pool } from 'pg';
import { EncounterRepository } from '../../features/encounter-management/repository';
import { EncounterService } from '../../features/encounter-management/service';
import { PrescriptionRepository } from '../../features/prescription-management/repository';
import { PrescriptionService } from '../../features/prescription-management/service';
import { ICD10Repository } from '../../features/icd10-lookup/repository';
import { ICD10Service } from '../../features/icd10-lookup/service';

export interface Container {
  pool: Pool;
  encounterRepository: EncounterRepository;
  encounterService: EncounterService;
  prescriptionRepository: PrescriptionRepository;
  prescriptionService: PrescriptionService;
  icd10Repository: ICD10Repository;
  icd10Service: ICD10Service;
}

export function buildContainer(pool: Pool): Container {
  const encounterRepository = new EncounterRepository(pool);
  const encounterService = new EncounterService(encounterRepository);

  const prescriptionRepository = new PrescriptionRepository(pool);
  const prescriptionService = new PrescriptionService(prescriptionRepository);

  const icd10Repository = new ICD10Repository(pool);
  const icd10Service = new ICD10Service(icd10Repository);

  return {
    pool,
    encounterRepository,
    encounterService,
    prescriptionRepository,
    prescriptionService,
    icd10Repository,
    icd10Service,
  };
}
