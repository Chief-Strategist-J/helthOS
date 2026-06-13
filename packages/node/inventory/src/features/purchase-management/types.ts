export type PurchaseRequestStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'ordered'
  | 'received'
  | 'rejected';

export interface PurchaseRequest {
  id: string;
  tenantId: string;
  requestedBy?: string | null;
  status: PurchaseRequestStatus;
  notes?: string | null;
  items?: PurchaseRequestItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseRequestItem {
  id: string;
  requestId: string;
  itemId: string;
  quantityRequested: number;
  notes?: string | null;
  createdAt: Date;
}

export interface CreatePurchaseRequestInput {
  tenantId: string;
  requestedBy?: string;
  notes?: string;
  items: Array<{
    itemId: string;
    quantityRequested: number;
    notes?: string;
  }>;
}

export interface UpdatePurchaseRequestStatusInput {
  status: PurchaseRequestStatus;
  notes?: string;
}

export interface ListPurchaseRequestsFilter {
  tenantId: string;
  status?: PurchaseRequestStatus;
  page: number;
  limit: number;
}

/** Valid status transitions for purchase requests. */
export const VALID_STATUS_TRANSITIONS: Record<
  PurchaseRequestStatus,
  PurchaseRequestStatus[]
> = {
  draft: ['submitted', 'rejected'],
  submitted: ['approved', 'rejected'],
  approved: ['ordered', 'rejected'],
  ordered: ['received', 'rejected'],
  received: [],
  rejected: [],
};
