import { FastifyInstance } from 'fastify';
import {
  listInvoicesHandler,
  createInvoiceHandler,
  getInvoiceHandler,
  updateInvoiceHandler,
  postInvoiceHandler,
  voidInvoiceHandler,
  getInvoicePdfHandler,
} from './handlers/invoices.handler';
import {
  listPaymentsHandler,
  recordPaymentHandler,
  getPaymentHandler,
  reversePaymentHandler,
} from './handlers/payments.handler';
import { processRefundHandler } from './handlers/refunds.handler';

export async function registerV1Routes(app: FastifyInstance): Promise<void> {
  // Invoice routes
  app.get('/invoices', listInvoicesHandler);
  app.post('/invoices', createInvoiceHandler);
  app.get('/invoices/:invoiceId', getInvoiceHandler);
  app.put('/invoices/:invoiceId', updateInvoiceHandler);
  app.post('/invoices/:invoiceId/post', postInvoiceHandler);
  app.post('/invoices/:invoiceId/void', voidInvoiceHandler);
  app.get('/invoices/:invoiceId/pdf', getInvoicePdfHandler);

  // Payment routes
  app.get('/payments', listPaymentsHandler);
  app.post('/payments', recordPaymentHandler);
  app.get('/payments/:paymentId', getPaymentHandler);
  app.post('/payments/:paymentId/reverse', reversePaymentHandler);

  // Refund routes
  app.post('/refunds', processRefundHandler);
}
