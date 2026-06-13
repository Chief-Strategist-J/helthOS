import { Pool } from 'pg';
import { StockRepository } from '../../features/stock-control/repository';
import { StockService } from '../../features/stock-control/service';
import { PurchaseRepository } from '../../features/purchase-management/repository';
import { PurchaseService } from '../../features/purchase-management/service';

export interface Container {
  pool: Pool;
  stockRepository: StockRepository;
  stockService: StockService;
  purchaseRepository: PurchaseRepository;
  purchaseService: PurchaseService;
}

let container: Container | null = null;

export function buildContainer(pool: Pool): Container {
  const stockRepository = new StockRepository(pool);
  const stockService = new StockService(stockRepository);

  const purchaseRepository = new PurchaseRepository(pool);
  const purchaseService = new PurchaseService(purchaseRepository, stockRepository);

  container = {
    pool,
    stockRepository,
    stockService,
    purchaseRepository,
    purchaseService,
  };

  return container;
}

export function getContainer(): Container {
  if (!container) {
    throw new Error('DI container not initialised. Call buildContainer() first.');
  }
  return container;
}
