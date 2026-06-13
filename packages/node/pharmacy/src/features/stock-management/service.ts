import { StockRepository } from './repository';
import {
  StockItem,
  StockBatch,
  CreateStockItemInput,
  UpdateStockItemInput,
  ReceiveStockRequest,
  AdjustStockRequest,
  StockListFilters,
} from './types';
import { NotFoundError } from '../../shared/errors';
import { PaginatedResult } from '../../shared/types';

export class StockService {
  constructor(private readonly stockRepo: StockRepository) {}

  async listStock(
    tenantId: string,
    filters: StockListFilters,
  ): Promise<PaginatedResult<StockItem>> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const { items, total } = await this.stockRepo.findAll(tenantId, filters);
    return { data: items, meta: { page, limit, total } };
  }

  async getStock(tenantId: string, id: string): Promise<StockItem> {
    const item = await this.stockRepo.findById(tenantId, id);
    if (!item) {
      throw new NotFoundError('StockItem', id);
    }
    return item;
  }

  async createStockItem(
    tenantId: string,
    input: Omit<CreateStockItemInput, 'tenantId'>,
  ): Promise<StockItem> {
    return this.stockRepo.create({ ...input, tenantId });
  }

  async updateStockItem(
    tenantId: string,
    id: string,
    input: UpdateStockItemInput,
  ): Promise<StockItem> {
    const item = await this.stockRepo.update(tenantId, id, input);
    if (!item) {
      throw new NotFoundError('StockItem', id);
    }
    return item;
  }

  async receiveStock(
    tenantId: string,
    stockItemId: string,
    req: ReceiveStockRequest,
  ): Promise<StockBatch> {
    const item = await this.stockRepo.findById(tenantId, stockItemId);
    if (!item) {
      throw new NotFoundError('StockItem', stockItemId);
    }

    const batch = await this.stockRepo.receiveBatch(
      tenantId,
      stockItemId,
      req,
    );

    // Emit low-stock check after receive (if still below reorder after receive it's a data concern)
    return batch;
  }

  async adjustStock(
    tenantId: string,
    stockItemId: string,
    req: AdjustStockRequest,
  ): Promise<StockItem> {
    const item = await this.stockRepo.findById(tenantId, stockItemId);
    if (!item) {
      throw new NotFoundError('StockItem', stockItemId);
    }

    const updated = await this.stockRepo.adjustStock(
      tenantId,
      stockItemId,
      req.quantity,
    );

    if (!updated) {
      throw new NotFoundError('StockItem', stockItemId);
    }

    return updated;
  }

  async getLowStockItems(tenantId: string): Promise<StockItem[]> {
    return this.stockRepo.getLowStock(tenantId);
  }
}
