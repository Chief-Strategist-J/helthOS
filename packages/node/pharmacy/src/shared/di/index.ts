import { Pool } from 'pg';
import { StockRepository } from '../../features/stock-management/repository';
import { StockService } from '../../features/stock-management/service';
import { DispensingRepository } from '../../features/dispensing/repository';
import { DispensingService } from '../../features/dispensing/service';

export interface Container {
  pool: Pool;
  stockRepository: StockRepository;
  stockService: StockService;
  dispensingRepository: DispensingRepository;
  dispensingService: DispensingService;
}

export function buildContainer(pool: Pool): Container {
  const stockRepository = new StockRepository(pool);
  const dispensingRepository = new DispensingRepository(pool);

  const stockService = new StockService(stockRepository);
  const dispensingService = new DispensingService(
    dispensingRepository,
    stockRepository,
  );

  return {
    pool,
    stockRepository,
    stockService,
    dispensingRepository,
    dispensingService,
  };
}
