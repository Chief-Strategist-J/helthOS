import { Pool, PoolClient } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import {
  InventoryItem,
  StockMovement,
  CreateItemInput,
  UpdateItemInput,
  RecordMovementInput,
  ListItemsFilter,
  ListMovementsFilter,
  ItemCategory,
  ItemStatus,
} from './types';
import { DatabaseError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

function rowToItem(row: Record<string, unknown>): InventoryItem {
  return {
    id: row['id'] as string,
    tenantId: row['tenant_id'] as string,
    name: row['name'] as string,
    sku: (row['sku'] as string | null) ?? null,
    category: row['category'] as ItemCategory,
    unit: row['unit'] as string,
    stockOnHand: parseFloat(row['stock_on_hand'] as string),
    reorderLevel: parseFloat(row['reorder_level'] as string),
    location: (row['location'] as string | null) ?? null,
    description: (row['description'] as string | null) ?? null,
    status: row['status'] as ItemStatus,
    createdAt: row['created_at'] as Date,
    updatedAt: row['updated_at'] as Date,
  };
}

function rowToMovement(row: Record<string, unknown>): StockMovement {
  return {
    id: row['id'] as string,
    tenantId: row['tenant_id'] as string,
    itemId: row['item_id'] as string,
    quantity: parseFloat(row['quantity'] as string),
    type: row['movement_type'] as StockMovement['type'],
    reason: (row['reason'] as string | null) ?? null,
    sourceLocation: (row['source_location'] as string | null) ?? null,
    destinationLocation: (row['destination_location'] as string | null) ?? null,
    referenceId: (row['reference_id'] as string | null) ?? null,
    referenceType: (row['reference_type'] as string | null) ?? null,
    batchId: (row['batch_id'] as string | null) ?? null,
    performedBy: row['performed_by'] as string,
    notes: (row['notes'] as string | null) ?? null,
    createdAt: row['created_at'] as Date,
  };
}

export class StockRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(filter: ListItemsFilter): Promise<PaginatedResult<InventoryItem>> {
    try {
      const params: unknown[] = [filter.tenantId];
      const conditions: string[] = ['tenant_id = $1', 'deleted_at IS NULL'];

      if (filter.category) {
        params.push(filter.category);
        conditions.push(`category = $${params.length}`);
      }
      if (filter.status) {
        params.push(filter.status);
        conditions.push(`status = $${params.length}`);
      }

      const where = conditions.join(' AND ');

      const countResult = await this.pool.query(
        `SELECT COUNT(*) AS total FROM inventory_items WHERE ${where}`,
        params,
      );
      const total = parseInt(countResult.rows[0]['total'] as string, 10);

      params.push(filter.limit, (filter.page - 1) * filter.limit);
      const dataResult = await this.pool.query(
        `SELECT * FROM inventory_items WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );

      return {
        data: dataResult.rows.map(rowToItem),
        meta: { page: filter.page, limit: filter.limit, total },
      };
    } catch (err) {
      throw new DatabaseError('Failed to list inventory items', err);
    }
  }

  async findById(id: string, tenantId: string): Promise<InventoryItem | null> {
    try {
      const result = await this.pool.query(
        `SELECT * FROM inventory_items WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL`,
        [id, tenantId],
      );
      return result.rows.length ? rowToItem(result.rows[0]) : null;
    } catch (err) {
      throw new DatabaseError('Failed to fetch inventory item', err);
    }
  }

  async create(input: CreateItemInput): Promise<InventoryItem> {
    try {
      const id = uuidv4();
      const result = await this.pool.query(
        `INSERT INTO inventory_items
           (id, tenant_id, name, sku, category, unit, reorder_level, location, description, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
         RETURNING *`,
        [
          id,
          input.tenantId,
          input.name,
          input.sku ?? null,
          input.category,
          input.unit ?? 'unit',
          input.reorderLevel ?? 0,
          input.location ?? null,
          input.description ?? null,
        ],
      );
      return rowToItem(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to create inventory item', err);
    }
  }

  async update(id: string, tenantId: string, input: UpdateItemInput): Promise<InventoryItem | null> {
    const setClauses: string[] = ['updated_at = now()'];
    const params: unknown[] = [];

    const fieldMap: Record<keyof UpdateItemInput, string> = {
      name: 'name',
      sku: 'sku',
      category: 'category',
      unit: 'unit',
      reorderLevel: 'reorder_level',
      location: 'location',
      description: 'description',
      status: 'status',
    };

    for (const [key, col] of Object.entries(fieldMap)) {
      const value = input[key as keyof UpdateItemInput];
      if (value !== undefined) {
        params.push(value);
        setClauses.push(`${col} = $${params.length}`);
      }
    }

    if (params.length === 0) return this.findById(id, tenantId);

    params.push(id, tenantId);
    const where = `id = $${params.length - 1} AND tenant_id = $${params.length} AND deleted_at IS NULL`;

    try {
      const result = await this.pool.query(
        `UPDATE inventory_items SET ${setClauses.join(', ')} WHERE ${where} RETURNING *`,
        params,
      );
      return result.rows.length ? rowToItem(result.rows[0]) : null;
    } catch (err) {
      throw new DatabaseError('Failed to update inventory item', err);
    }
  }

  async createMovement(
    input: RecordMovementInput,
    client?: PoolClient,
  ): Promise<StockMovement> {
    const db = client ?? this.pool;
    try {
      const id = uuidv4();
      const result = await db.query(
        `INSERT INTO stock_movements
           (id, tenant_id, item_id, quantity, movement_type, reason,
            source_location, destination_location, reference_id, reference_type,
            batch_id, performed_by, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         RETURNING *`,
        [
          id,
          input.tenantId,
          input.itemId,
          input.quantity,
          input.type,
          input.reason ?? null,
          input.sourceLocation ?? null,
          input.destinationLocation ?? null,
          input.referenceId ?? null,
          input.referenceType ?? null,
          input.batchId ?? null,
          input.performedBy,
          input.notes ?? null,
        ],
      );
      return rowToMovement(result.rows[0]);
    } catch (err) {
      throw new DatabaseError('Failed to record stock movement', err);
    }
  }

  async getMovements(filter: ListMovementsFilter): Promise<PaginatedResult<StockMovement>> {
    try {
      const params: unknown[] = [filter.tenantId];
      const conditions: string[] = ['tenant_id = $1'];

      if (filter.itemId) {
        params.push(filter.itemId);
        conditions.push(`item_id = $${params.length}`);
      }
      if (filter.movementType) {
        params.push(filter.movementType);
        conditions.push(`movement_type = $${params.length}`);
      }
      if (filter.fromDate) {
        params.push(filter.fromDate);
        conditions.push(`created_at >= $${params.length}`);
      }
      if (filter.toDate) {
        params.push(filter.toDate);
        conditions.push(`created_at <= $${params.length}`);
      }

      const where = conditions.join(' AND ');

      const countResult = await this.pool.query(
        `SELECT COUNT(*) AS total FROM stock_movements WHERE ${where}`,
        params,
      );
      const total = parseInt(countResult.rows[0]['total'] as string, 10);

      params.push(filter.limit, (filter.page - 1) * filter.limit);
      const dataResult = await this.pool.query(
        `SELECT * FROM stock_movements WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );

      return {
        data: dataResult.rows.map(rowToMovement),
        meta: { page: filter.page, limit: filter.limit, total },
      };
    } catch (err) {
      throw new DatabaseError('Failed to list stock movements', err);
    }
  }

  async updateStockLevel(
    itemId: string,
    tenantId: string,
    delta: number,
    client?: PoolClient,
  ): Promise<number> {
    const db = client ?? this.pool;
    try {
      const result = await db.query(
        `UPDATE inventory_items
         SET stock_on_hand = stock_on_hand + $1, updated_at = now()
         WHERE id = $2 AND tenant_id = $3 AND deleted_at IS NULL
         RETURNING stock_on_hand`,
        [delta, itemId, tenantId],
      );
      if (!result.rows.length) {
        throw new DatabaseError(`Item ${itemId} not found for stock update`);
      }
      return parseFloat(result.rows[0]['stock_on_hand'] as string);
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Failed to update stock level', err);
    }
  }

  async getLowStock(tenantId: string, category?: string): Promise<InventoryItem[]> {
    try {
      const params: unknown[] = [tenantId];
      let categoryClause = '';
      if (category) {
        params.push(category);
        categoryClause = `AND category = $${params.length}`;
      }
      const result = await this.pool.query(
        `SELECT * FROM inventory_items
         WHERE tenant_id = $1
           AND deleted_at IS NULL
           AND status = 'active'
           AND stock_on_hand <= reorder_level
           ${categoryClause}
         ORDER BY (stock_on_hand - reorder_level) ASC`,
        params,
      );
      return result.rows.map(rowToItem);
    } catch (err) {
      throw new DatabaseError('Failed to fetch low-stock items', err);
    }
  }
}
