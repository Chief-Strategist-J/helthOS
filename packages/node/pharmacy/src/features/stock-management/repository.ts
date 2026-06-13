import { Pool, PoolClient } from 'pg';
import { toCamel } from '../../shared/utils';
import {
  StockItem,
  StockBatch,
  CreateStockItemInput,
  UpdateStockItemInput,
  ReceiveStockRequest,
  StockListFilters,
} from './types';

export class StockRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(
    tenantId: string,
    filters: StockListFilters,
  ): Promise<{ items: StockItem[]; total: number }> {
    const { category, status, page = 1, limit = 20 } = filters;
    const offset = (page - 1) * limit;
    const params: unknown[] = [tenantId];
    const conditions: string[] = [
      'tenant_id = $1',
      'deleted_at IS NULL',
    ];

    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.join(' AND ');

    const countRes = await this.pool.query(
      `SELECT COUNT(*) AS total FROM stock_items WHERE ${where}`,
      params,
    );
    const total = parseInt(countRes.rows[0].total as string, 10);

    params.push(limit, offset);
    const dataRes = await this.pool.query(
      `SELECT * FROM stock_items WHERE ${where}
       ORDER BY name ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      items: dataRes.rows.map((r) => toCamel<StockItem>(r)),
      total,
    };
  }

  async findById(tenantId: string, id: string): Promise<StockItem | null> {
    const res = await this.pool.query(
      `SELECT * FROM stock_items
       WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL`,
      [id, tenantId],
    );
    return res.rows[0] ? toCamel<StockItem>(res.rows[0]) : null;
  }

  async create(input: CreateStockItemInput): Promise<StockItem> {
    const res = await this.pool.query(
      `INSERT INTO stock_items
         (tenant_id, name, generic_name, sku, category, unit, reorder_level, location, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        input.tenantId,
        input.name,
        input.genericName ?? null,
        input.sku ?? null,
        input.category,
        input.unit,
        input.reorderLevel ?? 0,
        input.location ?? null,
        input.description ?? null,
      ],
    );
    return toCamel<StockItem>(res.rows[0]);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateStockItemInput,
  ): Promise<StockItem | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    const fieldMap: Record<keyof UpdateStockItemInput, string> = {
      name: 'name',
      genericName: 'generic_name',
      category: 'category',
      unit: 'unit',
      reorderLevel: 'reorder_level',
      location: 'location',
      description: 'description',
      status: 'status',
    };

    for (const [key, col] of Object.entries(fieldMap)) {
      const val = input[key as keyof UpdateStockItemInput];
      if (val !== undefined) {
        params.push(val);
        sets.push(`${col} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(tenantId, id);
    }

    params.push(new Date(), id, tenantId);
    sets.push(`updated_at = $${params.length - 2}`);

    const res = await this.pool.query(
      `UPDATE stock_items
       SET ${sets.join(', ')}
       WHERE id = $${params.length - 1} AND tenant_id = $${params.length} AND deleted_at IS NULL
       RETURNING *`,
      params,
    );
    return res.rows[0] ? toCamel<StockItem>(res.rows[0]) : null;
  }

  /**
   * Decrement stock_on_hand atomically. Optionally decrement batch quantity too.
   * Uses a client/transaction if provided.
   */
  async decrementStock(
    itemId: string,
    qty: number,
    batchId?: string,
    client?: PoolClient,
  ): Promise<void> {
    const executor = client ?? this.pool;

    await executor.query(
      `UPDATE stock_items
       SET stock_on_hand = stock_on_hand - $1, updated_at = now()
       WHERE id = $2`,
      [qty, itemId],
    );

    if (batchId) {
      await executor.query(
        `UPDATE stock_batches
         SET quantity = quantity - $1, updated_at = now()
         WHERE id = $2`,
        [qty, batchId],
      );
    }
  }

  async receiveBatch(
    tenantId: string,
    stockItemId: string,
    req: ReceiveStockRequest,
    client?: PoolClient,
  ): Promise<StockBatch> {
    const executor = client ?? this.pool;

    const batchRes = await executor.query(
      `INSERT INTO stock_batches
         (stock_item_id, tenant_id, batch_number, expiry_date, quantity, unit_cost, supplier_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        stockItemId,
        tenantId,
        req.batchNumber ?? null,
        req.expiryDate ?? null,
        req.quantity,
        req.unitCost ?? null,
        req.supplierId ?? null,
      ],
    );

    await executor.query(
      `UPDATE stock_items
       SET stock_on_hand = stock_on_hand + $1, updated_at = now()
       WHERE id = $2`,
      [req.quantity, stockItemId],
    );

    return toCamel<StockBatch>(batchRes.rows[0]);
  }

  async getActiveBatches(
    tenantId: string,
    stockItemId: string,
  ): Promise<StockBatch[]> {
    const res = await this.pool.query(
      `SELECT * FROM stock_batches
       WHERE stock_item_id = $1 AND tenant_id = $2 AND quantity > 0
       ORDER BY expiry_date ASC NULLS LAST, received_at ASC`,
      [stockItemId, tenantId],
    );
    return res.rows.map((r) => toCamel<StockBatch>(r));
  }

  async getLowStock(tenantId: string): Promise<StockItem[]> {
    const res = await this.pool.query(
      `SELECT * FROM stock_items
       WHERE tenant_id = $1
         AND deleted_at IS NULL
         AND status = 'active'
         AND stock_on_hand <= reorder_level
       ORDER BY stock_on_hand ASC`,
      [tenantId],
    );
    return res.rows.map((r) => toCamel<StockItem>(r));
  }

  async adjustStock(
    tenantId: string,
    itemId: string,
    delta: number,
  ): Promise<StockItem | null> {
    const res = await this.pool.query(
      `UPDATE stock_items
       SET stock_on_hand = stock_on_hand + $1, updated_at = now()
       WHERE id = $2 AND tenant_id = $3 AND deleted_at IS NULL
       RETURNING *`,
      [delta, itemId, tenantId],
    );
    return res.rows[0] ? toCamel<StockItem>(res.rows[0]) : null;
  }

  getPool(): Pool {
    return this.pool;
  }
}
