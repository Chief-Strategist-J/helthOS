import { StockRepository } from './repository';
import {
  InventoryItem,
  StockMovement,
  CreateItemInput,
  UpdateItemInput,
  RecordMovementInput,
  ListItemsFilter,
  ListMovementsFilter,
} from './types';
import { NotFoundError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class StockService {
  constructor(private readonly repo: StockRepository) {}

  async listItems(filter: ListItemsFilter): Promise<PaginatedResult<InventoryItem>> {
    return this.repo.findAll(filter);
  }

  async getItem(id: string, tenantId: string): Promise<InventoryItem> {
    const item = await this.repo.findById(id, tenantId);
    if (!item) {
      throw new NotFoundError('InventoryItem', id);
    }
    return item;
  }

  async createItem(input: CreateItemInput): Promise<InventoryItem> {
    return this.repo.create(input);
  }

  async updateItem(
    id: string,
    tenantId: string,
    input: UpdateItemInput,
  ): Promise<InventoryItem> {
    const updated = await this.repo.update(id, tenantId, input);
    if (!updated) {
      throw new NotFoundError('InventoryItem', id);
    }
    return updated;
  }

  /**
   * Record an immutable stock movement, update stockOnHand atomically,
   * and emit a low-stock alert event when stock falls at or below reorder level.
   */
  async recordMovement(input: RecordMovementInput): Promise<StockMovement> {
    // Verify item exists in this tenant before recording.
    await this.getItem(input.itemId, input.tenantId);

    const movement = await this.repo.createMovement(input);
    const newStock = await this.repo.updateStockLevel(
      input.itemId,
      input.tenantId,
      input.quantity,
    );

    // Retrieve updated item to check reorder level.
    const item = await this.repo.findById(input.itemId, input.tenantId);
    if (item && newStock <= item.reorderLevel) {
      this.emitLowStockAlert(item, newStock);
    }

    return movement;
  }

  async getLowStockItems(tenantId: string, category?: string): Promise<InventoryItem[]> {
    return this.repo.getLowStock(tenantId, category);
  }

  async getMovements(filter: ListMovementsFilter): Promise<PaginatedResult<StockMovement>> {
    return this.repo.getMovements(filter);
  }

  /**
   * Emit a stock.low-alert event.
   * At Stage 0 this writes to stdout; replace with an event bus at Stage 1+.
   */
  private emitLowStockAlert(item: InventoryItem, currentStock: number): void {
    const event = {
      event: 'stock.low-alert',
      tenantId: item.tenantId,
      itemId: item.id,
      itemName: item.name,
      sku: item.sku,
      currentStock,
      reorderLevel: item.reorderLevel,
      timestamp: new Date().toISOString(),
    };
    // TODO(Stage 1): publish to event bus (e.g. NATS / SNS).
    process.stdout.write(JSON.stringify(event) + '\n');
  }
}
