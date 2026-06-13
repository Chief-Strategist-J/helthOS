export type DispenseStatus = 'full' | 'partial';

export interface PrescriptionQueueItem {
  prescriptionId: string;
  patientId: string;
  patientMrn: string;
  patientName: string;
  encounterId: string;
  status: string;
  items: PrescriptionItem[];
  createdAt: Date;
  sentAt: Date | null;
}

export interface PrescriptionItem {
  id: string;
  drugName: string;
  quantity: number;
  unit?: string;
  instructions?: string;
}

export interface Dispense {
  id: string;
  tenantId: string;
  prescriptionId: string;
  patientId: string;
  dispensedBy: string | null;
  status: DispenseStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: DispenseItem[];
}

export interface DispenseItem {
  id: string;
  dispenseId: string;
  prescriptionItemId: string | null;
  drugName: string;
  quantityDispensed: number;
  batchId: string | null;
  batchNumber: string | null;
  expiryDate: Date | null;
  notes: string | null;
  createdAt: Date;
}

export interface CreateDispenseItemInput {
  prescriptionItemId?: string;
  drugName: string;
  quantityDispensed: number;
  batchId?: string;
  notes?: string;
}

export interface CreateDispenseInput {
  tenantId: string;
  prescriptionId: string;
  patientId: string;
  dispensedBy?: string;
  status?: DispenseStatus;
  notes?: string;
  items: CreateDispenseItemInput[];
}

export interface DispensingQueueFilters {
  status?: string;
  page?: number;
  limit?: number;
}
