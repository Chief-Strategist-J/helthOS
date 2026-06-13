import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import {
  PurchaseRequest,
  PurchaseRequestItem,
  PurchaseRequestStatus,
  CreatePurchaseRequestInput,
  ListPurchaseRequestsFilter,
} from './types';
import { DatabaseError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

function rowToRequest(row: Record<string, unknown>): PurchaseRequest {
  return {
    id: row['id'] as string,
    tenantId: row['tenant_id'] as string,
    requestedBy: (row['requested_by'] as string | null) ?? null,
    status: row['status'] as PurchaseRequestStatus,
    notes: (row['notes'] as string | null) ?? null,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  };
}

function rowToRequestItem(row: Record<string, unknown>): PurchaseRequestItem {
  return {
    id: row['id'] as string,
    requestId: row['request_id'] as string,
    itemId: row['item_id'] as string,
    quantityRequested: parseFloat(row['quantity_requested'] as string),
    notes: (row['notes'] as string | null) ?? null,
    createdAt: row['created_at'] as Date,
  };
}

export class PurchaseRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreatePurchaseRequestInput): Promise<PurchaseRequest> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const requestId = uuidv4();
      const requestResult = await client.query(
        `INSERT INTO purchase_requests (id, tenant_id, requested_by, notes)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [requestId, input.tenantId, input.requestedBy ?? null, input.notes ?? null],
      );
      const request = rowToRequest(requestResult.rows[0]);

      const items: PurchaseRequestItem[] = [];
      for (const item of input.items) {
        const itemId = uuidv4();
        const itemResult = await client.query(
          `INSERT INTO purchase_request_items (id, request_id, item_id, quantity_requested, notes)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [itemId, requestId, item.itemId, item.quantityRequested, item.notes ?? null],
        );
        items.push(rowToRequestItem(itemResult.rows[0]));
      }

      await client.query('COMMIT');
      return { ...request, items };
    } catch (err) {
      await client.query('ROLLBACK');
      throw new DatabaseError('Failed to create purchase request', err);
    } finally {
      client.release();
    }
  }

  async findById(id: string, tenantId: string): Promise<PurchaseRequest | null> {
    try {
      const requestResult = await this.pool.query(
        `SELECT * FROM purchase_requests WHERE id = $1 AND tenant_id = $2`,
        [id, tenantId],
      );
      if (!requestResult.rows.length) return null;

      const request = rowToRequest(requestResult.rows[0]);

      const itemsResult = await this.pool.query(
        `SELECT * FROM purchase_request_items WHERE request_id = $1 ORDER BY created_at ASC`,
        [id],
      );
      request.items = itemsResult.rows.map(rowToRequestItem);

      return request;
    } catch (err) {
      throw new DatabaseError('Failed to fetch purchase request', err);
    }
  }

  async findAll(filter: ListPurchaseRequestsFilter): Promise<PaginatedResult<PurchaseRequest>> {
    try {
      const params: unknown[] = [filter.tenantId];
      const conditions: string[] = ['tenant_id = $1'];

      if (filter.status) {
        params.push(filter.status);
        conditions.push(`status = $${params.length}`);
      }

      const where = conditions.join(' AND ');

      const countResult = await this.pool.query(
        `SELECT COUNT(*) AS total FROM purchase_requests WHERE ${where}`,
        params,
      );
      const total = parseInt(countResult.rows[0]['total'] as string, 10);

      params.push(filter.limit, (filter.page - 1) * filter.limit);
      const dataResult = await this.pool.query(
        `SELECT * FROM purchase_requests WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );

      const requests = dataResult.rows.map(rowToRequest);

      // Attach items to each request.
      if (requests.length > 0) {
        const requestIds = requests.map((r) => r.id);
        const placeholders = requestIds.map((_, i) => `$${i + 1}`).join(', ');
        const itemsResult = await this.pool.query(
          `SELECT * FROM purchase_request_items WHERE request_id IN (${placeholders}) ORDER BY created_at ASC`,
          requestIds,
        );
        const itemsByRequest = new Map<string, PurchaseRequestItem[]>();
        for (const row of itemsResult.rows) {
          const item = rowToRequestItem(row);
          if (!itemsByRequest.has(item.requestId)) {
            itemsByRequest.set(item.requestId, []);
          }
          itemsByRequest.get(item.requestId)!.push(item);
        }
        for (const request of requests) {
          request.items = itemsByRequest.get(request.id) ?? [];
        }
      }

      return {
        data: requests,
        meta: { page: filter.page, limit: filter.limit, total },
      };
    } catch (err) {
      throw new DatabaseError('Failed to list purchase requests', err);
    }
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: PurchaseRequestStatus,
    notes?: string,
  ): Promise<PurchaseRequest | null> {
    try {
      const params: unknown[] = [status, id, tenantId];
      let notesClause = '';
      if (notes !== undefined) {
        params.splice(1, 0, notes);
        notesClause = `, notes = $2`;
        // Shift id and tenantId positions.
        params[3] = id;
        params[4] = tenantId;
      }
      // Rebuild cleanly.
      const updateParams: unknown[] = [status];
      const setClauses = ['status = $1', 'updated_at = now()'];
      if (notes !== undefined) {
        updateParams.push(notes);
        setClauses.push(`notes = $${updateParams.length}`);
      }
      updateParams.push(id, tenantId);

      const result = await this.pool.query(
        `UPDATE purchase_requests
         SET ${setClauses.join(', ')}
         WHERE id = $${updateParams.length - 1} AND tenant_id = $${updateParams.length}
         RETURNING *`,
        updateParams,
      );
      if (!result.rows.length) return null;
      return rowToRequest(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to update purchase request status', err);
    }
  }

  async addItem(
    requestId: string,
    itemId: string,
    quantityRequested: number,
    notes?: string,
  ): Promise<PurchaseRequestItem> {
    try {
      const id = uuidv4();
      const result = await this.pool.query(
        `INSERT INTO purchase_request_items (id, request_id, item_id, quantity_requested, notes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [id, requestId, itemId, quantityRequested, notes ?? null],
      );
      return rowToRequestItem(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to add item to purchase request', err);
    }
  }
}
