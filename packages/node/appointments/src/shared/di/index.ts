import { Pool } from 'pg';
import { AppointmentRepository } from '../../features/scheduling/repository';
import { SchedulingService } from '../../features/scheduling/service';

export interface Container {
  pool: Pool;
  appointmentRepository: AppointmentRepository;
  schedulingService: SchedulingService;
}

let _container: Container | null = null;

export function buildContainer(pool: Pool): Container {
  const appointmentRepository = new AppointmentRepository(pool);
  const schedulingService = new SchedulingService(appointmentRepository);

  _container = {
    pool,
    appointmentRepository,
    schedulingService,
  };

  return _container;
}

export function getContainer(): Container {
  if (!_container) {
    throw new Error('Container not initialized. Call buildContainer() first.');
  }
  return _container;
}
