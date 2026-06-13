import { Pool } from 'pg';
import { PatientRepository } from '../../features/patient-registration/repository';
import { PatientService } from '../../features/patient-registration/service';

export interface Container {
  db: Pool;
  patientRepository: PatientRepository;
  patientService: PatientService;
}

let _container: Container | null = null;

export function buildContainer(db: Pool): Container {
  const patientRepository = new PatientRepository(db);
  const patientService = new PatientService(patientRepository);

  _container = {
    db,
    patientRepository,
    patientService,
  };

  return _container;
}

export function getContainer(): Container {
  if (!_container) {
    throw new Error('Container not initialised. Call buildContainer() first.');
  }
  return _container;
}
