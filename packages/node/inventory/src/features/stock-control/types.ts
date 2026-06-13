export type MovementType =
  | 'receive'
  | 'dispense'
  | 'transfer'
  | 'adjustment'
  | 'waste'
  | 'return';

export type ItemCategory =
  | 'consumable'
  | 'supply'
  | 'equipment'
  | 'linen'
  | 'stationary'
  | 'other';

export type ItemStatus = 'active' | 'inactive' | 'discontinued';

export interface InventoryItem {
  id: string;
  tenantId: string;
  name: string;
  sku?: string | null;
  category: ItemCategory;
  unit: string;
  stockOnHand: number;
  reorderLevel: number;
  location?: string | null;
  description?: string | null;
  status: ItemStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Stock movement ledger entry.
 * IMMUTABLE — no updatedAt field.
 * quantity > 0 means stock in; quantity < 0 means stock out.
 */
export interface StockMovement {
  id: string;
  tenantId: string;
  itemId: string;
  quantity: number;
  type: MovementType;
  reason?: string | null;
  sourceLocation?: string | null;
  destinationLocation?: string | null;
  referenceId?: string | null;
  referenceType?: string | null;
  batchId?: string | null;
  performedBy: string;
  notes?: string | null;
  createdAt: Date;
}

export interface StockBatch {
  id: string;
  itemId: string;
  tenantId: string;
  batchNumber?: string | null;
  expiryDate?: Date | null;
  quantity: number;
  unitCost?: number | null;
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateItemInput {
  tenantId: string;
  name: string;
  sku?: string;
  category: ItemCategory;
  unit?: string;
  reorderLevel?: number;
  location?: string;
  description?: string;
}

export interface UpdateItemInput {
  name?: string;
  sku?: string;
  category?: ItemCategory;
  unit?: string;
  reorderLevel?: number;
  location?: string;
  description?: string;
  status?: ItemStatus;
}

export interface RecordMovementInput {
  tenantId: string;
  itemId: string;
  quantity: number;
  type: MovementType;
  reason?: string;
  sourceLocation?: string;
  destinationLocation?: string;
  referenceId?: string;
  referenceType?: string;
  batchId?: string;
  performedBy: string;
  notes?: string;
}

export interface ListItemsFilter {
  tenantId: string;
  category?: ItemCategory;
  status?: ItemStatus;
  page: number;
  limit: number;
}

export interface ListMovementsFilter {
  tenantId: string;
  itemId?: string;
  movementType?: MovementType;
  fromDate?: Date;
  toDate?: Date;
  page: number;
  limit: number;
}
