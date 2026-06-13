import { FastifyInstance } from 'fastify';
import {
  listItemsHandler,
  getItemHandler,
  createItemHandler,
  updateItemHandler,
} from './handlers/items.handler';
import {
  listMovementsHandler,
  recordMovementHandler,
  getLowStockHandler,
} from './handlers/movements.handler';
import {
  listPurchaseRequestsHandler,
  getPurchaseRequestHandler,
  createPurchaseRequestHandler,
  updatePurchaseRequestStatusHandler,
} from './handlers/purchase-requests.handler';

export async function registerV1Routes(fastify: FastifyInstance): Promise<void> {
  // Items
  fastify.get('/items', listItemsHandler);
  fastify.post('/items', createItemHandler);
  fastify.get('/items/:itemId', getItemHandler);
  fastify.patch('/items/:itemId', updateItemHandler);

  // Movements & low-stock
  fastify.get('/movements', listMovementsHandler);
  fastify.post('/movements', recordMovementHandler);
  fastify.get('/low-stock', getLowStockHandler);

  // Purchase requests
  fastify.get('/purchase-requests', listPurchaseRequestsHandler);
  fastify.post('/purchase-requests', createPurchaseRequestHandler);
  fastify.get('/purchase-requests/:requestId', getPurchaseRequestHandler);
  fastify.patch('/purchase-requests/:requestId', updatePurchaseRequestStatusHandler);
}
