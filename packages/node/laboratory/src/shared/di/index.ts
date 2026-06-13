import { Pool } from 'pg';
import { LabOrderRepository } from '../../features/lab-ordering/repository';
import { LabOrderService } from '../../features/lab-ordering/service';
import { ResultRepository } from '../../features/result-management/repository';
import { ResultService } from '../../features/result-management/service';
import { CatalogRepository } from '../../features/test-catalog/repository';
import { CatalogService } from '../../features/test-catalog/service';

export interface Container {
  db: Pool;
  labOrderRepository: LabOrderRepository;
  labOrderService: LabOrderService;
  resultRepository: ResultRepository;
  resultService: ResultService;
  catalogRepository: CatalogRepository;
  catalogService: CatalogService;
}

let container: Container | null = null;

export function buildContainer(db: Pool): Container {
  const labOrderRepository = new LabOrderRepository(db);
  const resultRepository = new ResultRepository(db);
  const catalogRepository = new CatalogRepository(db);

  const labOrderService = new LabOrderService(labOrderRepository);
  const resultService = new ResultService(resultRepository, labOrderRepository);
  const catalogService = new CatalogService(catalogRepository);

  container = {
    db,
    labOrderRepository,
    labOrderService,
    resultRepository,
    resultService,
    catalogRepository,
    catalogService,
  };

  return container;
}

export function getContainer(): Container {
  if (!container) {
    throw new Error('DI container not initialized. Call buildContainer first.');
  }
  return container;
}
