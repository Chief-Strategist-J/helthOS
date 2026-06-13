import { PaymentRepository } from './repository';
import { InvoiceRepository } from '../invoicing/repository';
import {
  Payment,
  Refund,
  RecordPaymentInput,
  ReversePaymentInput,
  ProcessRefundInput,
  ListPaymentsFilter,
} from './types';
import {
  NotFoundError,
  ConflictError,
  UnprocessableEntityError,
} from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class PaymentService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly invoiceRepository: InvoiceRepository,
  ) {}

  async recordPayment(input: RecordPaymentInput): Promise<Payment> {
    const invoice = await this.invoiceRepository.findById(input.invoiceId);
    if (!invoice) throw new NotFoundError('Invoice', input.invoiceId);

    if (invoice.status === 'void' || invoice.status === 'draft') {
      throw new UnprocessableEntityError(
        `Cannot record payment against invoice in status '${invoice.status}'`,
      );
    }
    if (invoice.status === 'paid') {
      throw new ConflictError(`Invoice ${input.invoiceId} is already fully paid`);
    }

    if (input.amount <= 0) {
      throw new UnprocessableEntityError('Payment amount must be greater than zero');
    }

    const payment = await this.paymentRepository.create(input);

    // Recalculate invoice paid amount and status
    const newPaidAmount = parseFloat((invoice.paidAmount + input.amount).toFixed(2));
    const newStatus =
      newPaidAmount >= invoice.totalAmount ? 'paid' : 'partially_paid';

    await this.invoiceRepository.updateStatus(invoice.id, newStatus, {
      paidAmount: newPaidAmount,
    });

    return payment;
  }

  async reversePayment(id: string, input: ReversePaymentInput): Promise<Payment> {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) throw new NotFoundError('Payment', id);
    if (payment.reversedAt) {
      throw new ConflictError(`Payment ${id} has already been reversed`);
    }

    const reversed = await this.paymentRepository.markReversed(
      id,
      input.reason,
      input.authorizedBy,
    );
    if (!reversed) throw new NotFoundError('Payment', id);

    // Recalculate invoice status after reversal
    const invoice = await this.invoiceRepository.findById(payment.invoiceId);
    if (invoice) {
      const allPayments = await this.paymentRepository.findByInvoice(payment.invoiceId);
      const activeTotal = allPayments
        .filter((p) => !p.reversedAt)
        .reduce((sum, p) => sum + p.amount, 0);

      const newPaidAmount = parseFloat(activeTotal.toFixed(2));
      let newStatus: 'posted' | 'partially_paid' | 'paid';
      if (newPaidAmount <= 0) {
        newStatus = 'posted';
      } else if (newPaidAmount >= invoice.totalAmount) {
        newStatus = 'paid';
      } else {
        newStatus = 'partially_paid';
      }

      await this.invoiceRepository.updateStatus(payment.invoiceId, newStatus, {
        paidAmount: newPaidAmount,
      });
    }

    return reversed;
  }

  async processRefund(input: ProcessRefundInput): Promise<Refund> {
    const payment = await this.paymentRepository.findById(input.paymentId);
    if (!payment) throw new NotFoundError('Payment', input.paymentId);
    if (payment.reversedAt) {
      throw new ConflictError(`Payment ${input.paymentId} has been reversed and cannot be refunded`);
    }
    if (input.amount <= 0) {
      throw new UnprocessableEntityError('Refund amount must be greater than zero');
    }
    if (input.amount > payment.amount) {
      throw new UnprocessableEntityError(
        `Refund amount ${input.amount} exceeds original payment amount ${payment.amount}`,
      );
    }

    return this.paymentRepository.createRefund(input);
  }

  async getPaymentsByInvoice(invoiceId: string): Promise<Payment[]> {
    return this.paymentRepository.findByInvoice(invoiceId);
  }

  async listPayments(filter: ListPaymentsFilter): Promise<PaginatedResult<Payment>> {
    return this.paymentRepository.listPayments(filter);
  }
}
