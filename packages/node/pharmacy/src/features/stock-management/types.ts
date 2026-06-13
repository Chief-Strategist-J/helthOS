export type StockCategory = 'drug' | 'consumable' | 'supply' | 'equipment';

export type StockAdjustmentReason =
  | 'damage'
  | 'expiry'
  | 'count_correction'
  | 'theft'
  | 'return'
  | 'other';

export interface StockItem {
  id: string;
  tenantId: string;
  name: string;
  genericName: string | null;
  sku: string | null;
  category: StockCategory;
  unit: string;
  stockOnHand: number;
  reorderLevel: number;
  location: string | null;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface StockBatch {
  id: string;
  stockItemId: string;
  tenantId: string;
  batchNumber: string | null;
  expiryDate: Date | null;
  quantity: number;
  unitCost: number | null;
  supplierId: string | null;
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStockItemInput {
  tenantId: string;
  name: string;
  genericName?: string;
  sku?: string;
  category: StockCategory;
  unit: string;
  reorderLevel?: number;
  location?: string;
  description?: string;
}

export interface UpdateStockItemInput {
  name?: string;
  genericName?: string;
  category?: StockCategory;
  unit?: string;
  reorderLevel?: number;
  location?: string;
  description?: string;
  status?: string;
}

export interface ReceiveStockRequest {
  batchNumber?: string;
  expiryDate?: string;
  quantity: number;
  unitCost?: number;
  supplierId?: string;
}

export interface AdjustStockRequest {
  quantity: number;
  reason: StockAdjustmentReason;
  notes?: string;
}

export interface StockListFilters {
  category?: StockCategory;
  status?: string;
  page?: number;
  limit?: number;
}
