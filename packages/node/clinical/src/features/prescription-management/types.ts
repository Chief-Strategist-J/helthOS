export type PrescriptionStatus =
  | 'draft'
  | 'active'
  | 'sent_to_pharmacy'
  | 'partially_dispensed'
  | 'dispensed'
  | 'cancelled';

export interface PrescriptionItem {
  id: string;
  prescriptionId: string;
  drugName: string;
  genericName?: string;
  dosage: string;
  frequency: string;
  duration: string;
  route?: string;
  instructions?: string;
  refillCount: number;
  substitutionAllowed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  encounterId: string;
  patientId: string;
  tenantId: string;
  prescribedById: string;
  status: PrescriptionStatus;
  notes?: string;
  sentToPharmacyAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionWithItems extends Prescription {
  items: PrescriptionItem[];
}

export interface CreatePrescriptionItemInput {
  drugName: string;
  genericName?: string;
  dosage: string;
  frequency: string;
  duration: string;
  route?: string;
  instructions?: string;
  refillCount?: number;
  substitutionAllowed?: boolean;
}

export interface CreatePrescriptionInput {
  encounterId: string;
  patientId: string;
  tenantId: string;
  prescribedById: string;
  notes?: string;
  items: CreatePrescriptionItemInput[];
}

export interface ListPrescriptionsFilter {
  tenantId: string;
  encounterId?: string;
  patientId?: string;
  status?: PrescriptionStatus;
  limit: number;
  offset: number;
}
