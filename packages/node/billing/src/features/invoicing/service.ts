import { InvoiceRepository } from './repository';
import {
  Invoice,
  CreateInvoiceInput,
  UpdateInvoiceInput,
  ListInvoicesFilter,
} from './types';
import {
  NotFoundError,
  ImmutableRecordError,
  ConflictError,
  UnprocessableEntityError,
} from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class InvoiceService {
  constructor(private readonly invoiceRepository: InvoiceRepository) {}

  async createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
    const invoiceNumber = await this.generateInvoiceNumber(input.tenantId);
    return this.invoiceRepository.create({ ...input, invoiceNumber });
  }

  async getInvoice(id: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findById(id);
    if (!invoice) throw new NotFoundError('Invoice', id);
    return invoice;
  }

  async updateInvoice(id: string, input: UpdateInvoiceInput): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findById(id);
    if (!invoice) throw new NotFoundError('Invoice', id);
    if (invoice.status !== 'draft') throw new ImmutableRecordError('Invoice');

    let updated: Invoice | null;
    if (input.items !== undefined) {
      await this.invoiceRepository.replaceItems(id, input.items);
    }
    updated = await this.invoiceRepository.update(id, { notes: input.notes });
    if (!updated) throw new NotFoundError('Invoice', id);

    const result = await this.invoiceRepository.findById(id);
    if (!result) throw new NotFoundError('Invoice', id);
    return result;
  }

  async postInvoice(id: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findById(id);
    if (!invoice) throw new NotFoundError('Invoice', id);
    if (invoice.status !== 'draft') {
      throw new ConflictError(`Invoice ${id} is already in status '${invoice.status}' and cannot be posted`);
    }

    const updated = await this.invoiceRepository.updateStatus(id, 'posted', {
      postedAt: new Date(),
    });
    if (!updated) throw new NotFoundError('Invoice', id);
    return updated;
  }

  async listInvoices(filter: ListInvoicesFilter): Promise<PaginatedResult<Invoice>> {
    return this.invoiceRepository.findAll(filter);
  }

  async voidInvoice(id: string, _reason: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findById(id);
    if (!invoice) throw new NotFoundError('Invoice', id);

    if (invoice.status === 'void') {
      throw new ConflictError(`Invoice ${id} is already voided`);
    }
    if (invoice.status === 'paid' || invoice.status === 'partially_paid') {
      throw new UnprocessableEntityError(
        `Cannot void invoice ${id} with status '${invoice.status}'. Reverse payments first.`,
      );
    }

    const updated = await this.invoiceRepository.updateStatus(id, 'void', {
      voidedAt: new Date(),
    });
    if (!updated) throw new NotFoundError('Invoice', id);
    return updated;
  }

  async getInvoicePdf(_id: string): Promise<Buffer> {
    // PDF generation is a Stage 1 concern.
    // At Stage 0 we return a minimal placeholder.
    throw new UnprocessableEntityError('PDF generation is not available at Stage 0');
  }

  async applyPayment(id: string, paymentAmount: number): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findById(id);
    if (!invoice) throw new NotFoundError('Invoice', id);
    if (invoice.status === 'void' || invoice.status === 'draft') {
      throw new UnprocessableEntityError(
        `Cannot apply payment to invoice in status '${invoice.status}'`,
      );
    }

    const newPaidAmount = parseFloat((invoice.paidAmount + paymentAmount).toFixed(2));
    const newStatus =
      newPaidAmount >= invoice.totalAmount ? 'paid' : 'partially_paid';

    const updated = await this.invoiceRepository.updateStatus(id, newStatus, {
      paidAmount: newPaidAmount,
    });
    if (!updated) throw new NotFoundError('Invoice', id);
    return updated;
  }

  /**
   * Generate invoice number in format: INV-YYYYMMDD-NNNN
   * Uses an atomic sequence per tenant stored in invoice_sequences table.
   */
  async generateInvoiceNumber(tenantId: string): Promise<string> {
    const db = (this.invoiceRepository as unknown as { db: import('pg').Pool }).db;

    // Upsert the sequence row and atomically increment
    const result = await db.query<{ last_sequence: number; prefix: string }>(
      `INSERT INTO invoice_sequences (tenant_id)
       VALUES ($1)
       ON CONFLICT (tenant_id) DO UPDATE
         SET last_sequence = invoice_sequences.last_sequence + 1,
             updated_at    = now()
       RETURNING last_sequence, prefix`,
      [tenantId],
    );

    const row = result.rows[0]!;
    const sequence = row.last_sequence;
    const prefix = row.prefix ?? process.env['INVOICE_PREFIX'] ?? 'INV';

    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const nnnn = String(sequence).padStart(4, '0');

    return `${prefix}-${yyyy}${mm}${dd}-${nnnn}`;
  }
}
