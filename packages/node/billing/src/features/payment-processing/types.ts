export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'bank_transfer'
  | 'mobile_money'
  | 'insurance'
  | 'other';

export interface Payment {
  id: string;
  tenantId: string;
  invoiceId: string;
  patientId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
  receivedBy: string;
  reversedAt?: Date;
  reversalReason?: string;
  reversalAuthorizedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Refund {
  id: string;
  tenantId: string;
  paymentId: string;
  amount: number;
  reason: string;
  processedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecordPaymentInput {
  tenantId: string;
  invoiceId: string;
  patientId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
  receivedBy: string;
}

export interface ReversePaymentInput {
  reason: string;
  authorizedBy: string;
}

export interface ProcessRefundInput {
  tenantId: string;
  paymentId: string;
  amount: number;
  reason: string;
  processedBy: string;
}

export interface ListPaymentsFilter {
  tenantId: string;
  invoiceId?: string;
  patientId?: string;
  page?: number;
  limit?: number;
}
