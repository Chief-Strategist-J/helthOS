import { DispensingRepository } from './repository';
import { StockRepository } from '../stock-management/repository';
import {
  Dispense,
  PrescriptionQueueItem,
  CreateDispenseItemInput,
  DispensingQueueFilters,
} from './types';
import {
  InsufficientStockError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class DispensingService {
  constructor(
    private readonly dispensingRepo: DispensingRepository,
    private readonly stockRepo: StockRepository,
  ) {}

  async getDispensingQueue(
    tenantId: string,
    filters: DispensingQueueFilters,
  ): Promise<PaginatedResult<PrescriptionQueueItem>> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const { items, total } = await this.dispensingRepo.getQueue(
      tenantId,
      filters,
    );
    return { data: items, meta: { page, limit, total } };
  }

  /**
   * Dispense a prescription.
   * - Validates each item has sufficient stock (by stockItemId via batchId lookup)
   * - Decrements batch quantities atomically
   * - Records dispense + items
   * - Emits prescription.dispensed event (console.log at Stage 0)
   */
  async dispense(
    tenantId: string,
    prescriptionId: string,
    items: (CreateDispenseItemInput & { stockItemId?: string })[],
    dispensedBy: string,
    options?: { patientId?: string; notes?: string; status?: 'full' | 'partial' },
  ): Promise<Dispense> {
    if (!items || items.length === 0) {
      throw new ValidationError('At least one dispense item is required');
    }

    const pool = this.stockRepo.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Validate stock availability for items that reference a stock batch
      for (const item of items) {
        if (item.batchId) {
          const batches = await this.stockRepo.getActiveBatches(
            tenantId,
            item.stockItemId ?? '',
          );
          const batch = batches.find((b) => b.id === item.batchId);
          if (!batch) {
            throw new NotFoundError('StockBatch', item.batchId);
          }
          if (batch.quantity < item.quantityDispensed) {
            throw new InsufficientStockError(
              item.drugName,
              item.quantityDispensed,
              batch.quantity,
            );
          }
        } else if (item.stockItemId) {
          const stockItem = await this.stockRepo.findById(
            tenantId,
            item.stockItemId,
          );
          if (!stockItem) {
            throw new NotFoundError('StockItem', item.stockItemId);
          }
          if (stockItem.stockOnHand < item.quantityDispensed) {
            throw new InsufficientStockError(
              item.drugName,
              item.quantityDispensed,
              stockItem.stockOnHand,
            );
          }
        }
      }

      // Create dispense record
      const dispense = await this.dispensingRepo.createDispense(
        {
          tenantId,
          prescriptionId,
          patientId: options?.patientId ?? '',
          dispensedBy,
          status: options?.status ?? 'full',
          notes: options?.notes,
          items,
        },
        client,
      );

      // Decrement stock for each item
      for (const item of items) {
        if (item.stockItemId) {
          await this.stockRepo.decrementStock(
            item.stockItemId,
            item.quantityDispensed,
            item.batchId,
            client,
          );
        }
      }

      await client.query('COMMIT');

      // Emit event (Stage 0: structured log)
      console.log(
        JSON.stringify({
          event: 'prescription.dispensed',
          tenantId,
          prescriptionId,
          dispenseId: dispense.id,
          dispensedBy,
          itemCount: items.length,
          timestamp: new Date().toISOString(),
        }),
      );

      // Check for low stock after dispense and emit low-alert events
      for (const item of items) {
        if (item.stockItemId) {
          const updated = await this.stockRepo.findById(
            tenantId,
            item.stockItemId,
          );
          if (updated && updated.stockOnHand <= updated.reorderLevel) {
            console.log(
              JSON.stringify({
                event: 'stock.low-alert',
                tenantId,
                stockItemId: item.stockItemId,
                stockOnHand: updated.stockOnHand,
                reorderLevel: updated.reorderLevel,
                timestamp: new Date().toISOString(),
              }),
            );
          }
        }
      }

      return dispense;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getDispense(tenantId: string, dispenseId: string): Promise<Dispense> {
    const dispense = await this.dispensingRepo.getDispense(
      tenantId,
      dispenseId,
    );
    if (!dispense) {
      throw new NotFoundError('Dispense', dispenseId);
    }
    return dispense;
  }
}
