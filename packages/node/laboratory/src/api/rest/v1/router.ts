import { FastifyInstance } from 'fastify';
import {
  listOrdersHandler,
  createOrderHandler,
  getOrderHandler,
  updateOrderStatusHandler,
  cancelOrderHandler,
  getOrdersByPatientHandler,
} from './handlers/orders.handler';
import {
  enterResultHandler,
  getResultsByOrderHandler,
  verifyResultHandler,
  releaseResultHandler,
} from './handlers/results.handler';
import {
  listTestsHandler,
  searchTestsHandler,
  getTestHandler,
  createTestHandler,
  updateTestHandler,
} from './handlers/catalog.handler';

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  // Lab orders
  app.get('/api/v1/orders', listOrdersHandler);
  app.post('/api/v1/orders', createOrderHandler);
  app.get('/api/v1/orders/patient/:patientId', getOrdersByPatientHandler);
  app.get('/api/v1/orders/:orderId', getOrderHandler);
  app.patch('/api/v1/orders/:orderId', updateOrderStatusHandler);
  app.post('/api/v1/orders/:orderId/cancel', cancelOrderHandler);

  // Results
  app.post('/api/v1/results', enterResultHandler);
  app.get('/api/v1/results/order/:orderId', getResultsByOrderHandler);
  app.post('/api/v1/results/:resultId/verify', verifyResultHandler);
  app.post('/api/v1/results/:resultId/release', releaseResultHandler);

  // Test catalog
  app.get('/api/v1/catalog', listTestsHandler);
  app.post('/api/v1/catalog', createTestHandler);
  app.get('/api/v1/catalog/search', searchTestsHandler);
  app.get('/api/v1/catalog/:testId', getTestHandler);
  app.patch('/api/v1/catalog/:testId', updateTestHandler);

  // Health check
  app.get('/health', async (_request, reply) => {
    return reply.status(200).send({ status: 'ok', service: 'laboratory', timestamp: new Date().toISOString() });
  });
}
