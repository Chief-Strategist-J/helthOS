export type LabOrderStatus = 'pending' | 'sample_collected' | 'processing' | 'completed' | 'cancelled';
export type LabResultStatus = 'pending' | 'entered' | 'verified' | 'released';
export type Priority = 'routine' | 'urgent' | 'stat';

export interface LabOrder {
  id: string;
  tenantId: string;
  patientId: string;
  encounterId?: string | null;
  requestedBy: string;
  status: LabOrderStatus;
  priority: Priority;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LabOrderTest {
  id: string;
  labOrderId: string;
  testId: string;
  status: string;
  priority: Priority;
  collectedAt?: Date | null;
  processedAt?: Date | null;
  resultStatus: LabResultStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLabOrderInput {
  tenantId: string;
  patientId: string;
  encounterId?: string;
  requestedBy: string;
  priority?: Priority;
  notes?: string;
  tests: Array<{
    testId: string;
    priority?: Priority;
  }>;
}

export interface UpdateOrderStatusInput {
  status: LabOrderStatus;
}

export interface ListOrdersParams {
  tenantId: string;
  status?: LabOrderStatus;
  patientId?: string;
  limit?: number;
  offset?: number;
}
