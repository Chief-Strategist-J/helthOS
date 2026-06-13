import { Pool } from 'pg';
import { InvoiceRepository } from '../../features/invoicing/repository';
import { InvoiceService } from '../../features/invoicing/service';
import { PaymentRepository } from '../../features/payment-processing/repository';
import { PaymentService } from '../../features/payment-processing/service';

export interface Container {
  db: Pool;
  invoiceRepository: InvoiceRepository;
  invoiceService: InvoiceService;
  paymentRepository: PaymentRepository;
  paymentService: PaymentService;
}

let _container: Container | null = null;

export function buildContainer(db: Pool): Container {
  const invoiceRepository = new InvoiceRepository(db);
  const paymentRepository = new PaymentRepository(db);
  const invoiceService = new InvoiceService(invoiceRepository);
  const paymentService = new PaymentService(paymentRepository, invoiceRepository);

  _container = {
    db,
    invoiceRepository,
    invoiceService,
    paymentRepository,
    paymentService,
  };

  return _container;
}

export function getContainer(): Container {
  if (!_container) {
    throw new Error('Container not initialized. Call buildContainer first.');
  }
  return _container;
}
