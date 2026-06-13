import { FastifyInstance } from 'fastify';
import { DispensingHandler } from './handlers/dispensing.handler';
import { StockHandler } from './handlers/stock.handler';
import { Container } from '../../../shared/di';

export async function registerRoutes(
  app: FastifyInstance,
  container: Container,
): Promise<void> {
  const dispensingHandler = new DispensingHandler(
    container.dispensingService,
  );
  const stockHandler = new StockHandler(container.stockService);

  // -----------------------------------------------------------------------
  // Dispensing routes
  // -----------------------------------------------------------------------
  app.get('/api/v1/dispensing/queue', dispensingHandler.getQueue);

  app.post(
    '/api/v1/dispensing/dispense/:prescriptionId',
    dispensingHandler.dispensePrescription,
  );

  app.get(
    '/api/v1/dispensing/dispenses/:dispenseId',
    dispensingHandler.getDispense,
  );

  // -----------------------------------------------------------------------
  // Stock routes
  // -----------------------------------------------------------------------
  app.get('/api/v1/stock', stockHandler.listStock);
  app.post('/api/v1/stock', stockHandler.createStockItem);
  app.get('/api/v1/stock/low', stockHandler.getLowStock);
  app.get('/api/v1/stock/:stockItemId', stockHandler.getStock);
  app.patch('/api/v1/stock/:stockItemId', stockHandler.updateStockItem);
  app.post('/api/v1/stock/:stockItemId/receive', stockHandler.receiveStock);
  app.post('/api/v1/stock/:stockItemId/adjust', stockHandler.adjustStock);
}
