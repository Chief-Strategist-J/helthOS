import { Pool } from 'pg';
import {
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  CreateInvoiceInput,
  CreateInvoiceItemInput,
  ListInvoicesFilter,
  OutstandingInvoice,
} from './types';
import { rowToCamel, paginationOffset, clamp } from '../../shared/utils';
import { PaginatedResult } from '../../shared/types';

export class InvoiceRepository {
  constructor(private readonly db: Pool) {}

  async findAll(filter: ListInvoicesFilter): Promise<PaginatedResult<Invoice>> {
    const page = clamp(filter.page ?? 1, 1, 10000);
    const limit = clamp(filter.limit ?? 20, 1, 100);
    const offset = paginationOffset(page, limit);

    const conditions: string[] = ['i.tenant_id = $1'];
    const params: unknown[] = [filter.tenantId];
    let idx = 2;

    if (filter.patientId) {
      conditions.push(`i.patient_id = $${idx++}`);
      params.push(filter.patientId);
    }
    if (filter.status) {
      conditions.push(`i.status = $${idx++}`);
      params.push(filter.status);
    }

    const where = conditions.join(' AND ');

    const countResult = await this.db.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM invoices i WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0]?.total ?? '0', 10);

    params.push(limit, offset);
    const dataResult = await this.db.query<Record<string, unknown>>(
      `SELECT i.* FROM invoices i WHERE ${where}
       ORDER BY i.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      params,
    );

    const data = dataResult.rows.map((r) => rowToCamel<Invoice>(r));
    return { data, meta: { page, limit, total } };
  }

  async findById(id: string): Promise<Invoice | null> {
    const result = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM invoices WHERE id = $1`,
      [id],
    );
    if (!result.rows[0]) return null;
    const invoice = rowToCamel<Invoice>(result.rows[0]);
    invoice.items = await this.getItems(id);
    return invoice;
  }

  async create(input: CreateInvoiceInput & { invoiceNumber: string }): Promise<Invoice> {
    const {
      tenantId,
      patientId,
      encounterId,
      invoiceNumber,
      currency = 'USD',
      notes,
      createdBy,
    } = input;

    const result = await this.db.query<Record<string, unknown>>(
      `INSERT INTO invoices
         (tenant_id, patient_id, encounter_id, invoice_number, currency, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [tenantId, patientId, encounterId ?? null, invoiceNumber, currency, notes ?? null, createdBy ?? null],
    );

    const invoice = rowToCamel<Invoice>(result.rows[0]!);

    if (input.items && input.items.length > 0) {
      const items = await Promise.all(input.items.map((item) => this.addItem(invoice.id, item)));
      invoice.items = items;
      const totals = this.calculateTotals(items);
      await this.db.query(
        `UPDATE invoices SET subtotal=$1, tax_amount=$2, discount_amount=$3, total_amount=$4, updated_at=now() WHERE id=$5`,
        [totals.subtotal, totals.taxAmount, totals.discountAmount, totals.totalAmount, invoice.id],
      );
      invoice.subtotal = totals.subtotal;
      invoice.taxAmount = totals.taxAmount;
      invoice.discountAmount = totals.discountAmount;
      invoice.totalAmount = totals.totalAmount;
      invoice.balanceAmount = totals.totalAmount;
    }

    return invoice;
  }

  async update(
    id: string,
    patch: { notes?: string },
  ): Promise<Invoice | null> {
    const result = await this.db.query<Record<string, unknown>>(
      `UPDATE invoices SET notes=$1, updated_at=now() WHERE id=$2 RETURNING *`,
      [patch.notes ?? null, id],
    );
    if (!result.rows[0]) return null;
    const invoice = rowToCamel<Invoice>(result.rows[0]);
    invoice.items = await this.getItems(id);
    return invoice;
  }

  async updateStatus(
    id: string,
    status: InvoiceStatus,
    extra?: { postedAt?: Date; voidedAt?: Date; paidAmount?: number },
  ): Promise<Invoice | null> {
    const sets: string[] = ['status = $1', 'updated_at = now()'];
    const params: unknown[] = [status];
    let idx = 2;

    if (extra?.postedAt !== undefined) {
      sets.push(`posted_at = $${idx++}`);
      params.push(extra.postedAt);
    }
    if (extra?.voidedAt !== undefined) {
      sets.push(`voided_at = $${idx++}`);
      params.push(extra.voidedAt);
    }
    if (extra?.paidAmount !== undefined) {
      sets.push(`paid_amount = $${idx++}`);
      params.push(extra.paidAmount);
    }

    params.push(id);
    const result = await this.db.query<Record<string, unknown>>(
      `UPDATE invoices SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      params,
    );

    if (!result.rows[0]) return null;
    return rowToCamel<Invoice>(result.rows[0]);
  }

  async addItem(invoiceId: string, item: CreateInvoiceItemInput): Promise<InvoiceItem> {
    const quantity = item.quantity ?? 1;
    const unitPrice = item.unitPrice;
    const taxRate = item.taxRate ?? 0;
    const discountAmount = item.discountAmount ?? 0;
    const taxAmount = parseFloat(((quantity * unitPrice * taxRate) / 100).toFixed(2));
    const lineTotal = parseFloat((quantity * unitPrice + taxAmount - discountAmount).toFixed(2));

    const result = await this.db.query<Record<string, unknown>>(
      `INSERT INTO invoice_items
         (invoice_id, description, service_code, category, quantity, unit_price, tax_rate, tax_amount, discount_amount, line_total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        invoiceId,
        item.description,
        item.serviceCode ?? null,
        item.category ?? null,
        quantity,
        unitPrice,
        taxRate,
        taxAmount,
        discountAmount,
        lineTotal,
      ],
    );

    return rowToCamel<InvoiceItem>(result.rows[0]!);
  }

  async getItems(invoiceId: string): Promise<InvoiceItem[]> {
    const result = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY created_at`,
      [invoiceId],
    );
    return result.rows.map((r) => rowToCamel<InvoiceItem>(r));
  }

  async replaceItems(invoiceId: string, items: CreateInvoiceItemInput[]): Promise<InvoiceItem[]> {
    await this.db.query(`DELETE FROM invoice_items WHERE invoice_id = $1`, [invoiceId]);
    const created = await Promise.all(items.map((item) => this.addItem(invoiceId, item)));
    const totals = this.calculateTotals(created);
    await this.db.query(
      `UPDATE invoices SET subtotal=$1, tax_amount=$2, discount_amount=$3, total_amount=$4, updated_at=now() WHERE id=$5`,
      [totals.subtotal, totals.taxAmount, totals.discountAmount, totals.totalAmount, invoiceId],
    );
    return created;
  }

  async getOutstanding(tenantId: string, patientId: string): Promise<OutstandingInvoice[]> {
    const result = await this.db.query<Record<string, unknown>>(
      `SELECT id, invoice_number, total_amount, paid_amount, balance_amount
       FROM invoices
       WHERE tenant_id = $1 AND patient_id = $2 AND status IN ('posted','partially_paid')
       ORDER BY created_at`,
      [tenantId, patientId],
    );
    return result.rows.map((r) => rowToCamel<OutstandingInvoice>(r));
  }

  private calculateTotals(items: InvoiceItem[]): {
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    totalAmount: number;
  } {
    let subtotal = 0;
    let taxAmount = 0;
    let discountAmount = 0;

    for (const item of items) {
      subtotal += item.quantity * item.unitPrice;
      taxAmount += item.taxAmount;
      discountAmount += item.discountAmount;
    }

    subtotal = parseFloat(subtotal.toFixed(2));
    taxAmount = parseFloat(taxAmount.toFixed(2));
    discountAmount = parseFloat(discountAmount.toFixed(2));
    const totalAmount = parseFloat((subtotal + taxAmount - discountAmount).toFixed(2));

    return { subtotal, taxAmount, discountAmount, totalAmount };
  }
}
