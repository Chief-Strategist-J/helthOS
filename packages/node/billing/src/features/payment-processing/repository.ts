import { Pool } from 'pg';
import {
  Payment,
  Refund,
  RecordPaymentInput,
  ProcessRefundInput,
  ListPaymentsFilter,
} from './types';
import { rowToCamel, paginationOffset, clamp } from '../../shared/utils';
import { PaginatedResult } from '../../shared/types';

export class PaymentRepository {
  constructor(private readonly db: Pool) {}

  async create(input: RecordPaymentInput): Promise<Payment> {
    const result = await this.db.query<Record<string, unknown>>(
      `INSERT INTO payments
         (tenant_id, invoice_id, patient_id, amount, method, reference, notes, received_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        input.tenantId,
        input.invoiceId,
        input.patientId,
        input.amount,
        input.method,
        input.reference ?? null,
        input.notes ?? null,
        input.receivedBy,
      ],
    );
    return rowToCamel<Payment>(result.rows[0]!);
  }

  async findById(id: string): Promise<Payment | null> {
    const result = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM payments WHERE id = $1`,
      [id],
    );
    if (!result.rows[0]) return null;
    return rowToCamel<Payment>(result.rows[0]);
  }

  async findByInvoice(invoiceId: string): Promise<Payment[]> {
    const result = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM payments WHERE invoice_id = $1 ORDER BY created_at`,
      [invoiceId],
    );
    return result.rows.map((r) => rowToCamel<Payment>(r));
  }

  async listPayments(filter: ListPaymentsFilter): Promise<PaginatedResult<Payment>> {
    const page = clamp(filter.page ?? 1, 1, 10000);
    const limit = clamp(filter.limit ?? 20, 1, 100);
    const offset = paginationOffset(page, limit);

    const conditions: string[] = ['p.tenant_id = $1'];
    const params: unknown[] = [filter.tenantId];
    let idx = 2;

    if (filter.invoiceId) {
      conditions.push(`p.invoice_id = $${idx++}`);
      params.push(filter.invoiceId);
    }
    if (filter.patientId) {
      conditions.push(`p.patient_id = $${idx++}`);
      params.push(filter.patientId);
    }

    const where = conditions.join(' AND ');

    const countResult = await this.db.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM payments p WHERE ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0]?.total ?? '0', 10);

    params.push(limit, offset);
    const dataResult = await this.db.query<Record<string, unknown>>(
      `SELECT p.* FROM payments p WHERE ${where}
       ORDER BY p.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      params,
    );

    const data = dataResult.rows.map((r) => rowToCamel<Payment>(r));
    return { data, meta: { page, limit, total } };
  }

  async markReversed(
    id: string,
    reason: string,
    authorizedBy: string,
  ): Promise<Payment | null> {
    const result = await this.db.query<Record<string, unknown>>(
      `UPDATE payments
       SET reversed_at = now(),
           reversal_reason = $1,
           reversal_authorized_by = $2,
           updated_at = now()
       WHERE id = $3
       RETURNING *`,
      [reason, authorizedBy, id],
    );
    if (!result.rows[0]) return null;
    return rowToCamel<Payment>(result.rows[0]);
  }

  async createRefund(input: ProcessRefundInput): Promise<Refund> {
    const result = await this.db.query<Record<string, unknown>>(
      `INSERT INTO refunds (tenant_id, payment_id, amount, reason, processed_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [input.tenantId, input.paymentId, input.amount, input.reason, input.processedBy],
    );
    return rowToCamel<Refund>(result.rows[0]!);
  }
}
