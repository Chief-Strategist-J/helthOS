export type EncounterStatus = 'draft' | 'in_progress' | 'finalized' | 'discharged';
export type EncounterType = 'outpatient' | 'inpatient' | 'emergency' | 'day_case';
export type DiagnosisType = 'primary' | 'secondary' | 'provisional';

export interface Vitals {
  bloodPressure?: string;
  pulse?: number;
  temperature?: number;
  respiratoryRate?: number;
  oxygenSaturation?: number;
  weight?: number;
  height?: number;
  bmi?: number;
}

export interface Encounter {
  id: string;
  tenantId: string;
  patientId: string;
  providerId: string;
  appointmentId?: string;
  departmentId: string;
  encounterType: EncounterType;
  status: EncounterStatus;
  chiefComplaint?: string;
  vitals: Vitals;
  examinationNotes?: string;
  treatmentPlan?: string;
  followUpDate?: string;
  finalizedAt?: string;
  finalizedBy?: string;
  dischargeNotes?: string;
  dischargedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Diagnosis {
  id: string;
  encounterId: string;
  tenantId: string;
  icd10Code?: string;
  description: string;
  diagnosisType: DiagnosisType;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEncounterInput {
  tenantId: string;
  patientId: string;
  providerId: string;
  appointmentId?: string;
  departmentId: string;
  encounterType: EncounterType;
  chiefComplaint?: string;
  vitals?: Vitals;
}

export interface UpdateEncounterInput {
  chiefComplaint?: string;
  vitals?: Vitals;
  examinationNotes?: string;
  treatmentPlan?: string;
  followUpDate?: string;
  status?: Extract<EncounterStatus, 'draft' | 'in_progress'>;
}

export interface AddDiagnosisInput {
  encounterId: string;
  tenantId: string;
  icd10Code?: string;
  description: string;
  diagnosisType?: DiagnosisType;
  notes?: string;
  createdBy?: string;
}

export interface ListEncountersFilter {
  tenantId: string;
  patientId?: string;
  providerId?: string;
  status?: EncounterStatus;
  limit: number;
  offset: number;
}
