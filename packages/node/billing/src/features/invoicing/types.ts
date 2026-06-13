export type InvoiceStatus =
  | 'draft'
  | 'posted'
  | 'partially_paid'
  | 'paid'
  | 'void'
  | 'refunded';

export type InvoiceCategory =
  | 'consultation'
  | 'procedure'
  | 'lab'
  | 'pharmacy'
  | 'room'
  | 'other';

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  serviceCode?: string;
  category?: InvoiceCategory;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  lineTotal: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Invoice {
  id: string;
  tenantId: string;
  patientId: string;
  encounterId?: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  currency: string;
  notes?: string;
  postedAt?: Date;
  voidedAt?: Date;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
  items?: InvoiceItem[];
}

export interface CreateInvoiceInput {
  tenantId: string;
  patientId: string;
  encounterId?: string;
  currency?: string;
  notes?: string;
  createdBy?: string;
  items?: CreateInvoiceItemInput[];
}

export interface CreateInvoiceItemInput {
  description: string;
  serviceCode?: string;
  category?: InvoiceCategory;
  quantity?: number;
  unitPrice: number;
  taxRate?: number;
  discountAmount?: number;
}

export interface UpdateInvoiceInput {
  notes?: string;
  items?: CreateInvoiceItemInput[];
}

export interface ListInvoicesFilter {
  tenantId: string;
  patientId?: string;
  status?: InvoiceStatus;
  page?: number;
  limit?: number;
}

export interface OutstandingInvoice {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
}
