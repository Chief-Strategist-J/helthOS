export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type PatientStatus = 'active' | 'inactive' | 'deceased' | 'merged';

export interface Address {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface EmergencyContact {
  name?: string;
  relationship?: string;
  phone?: string;
}

export interface Insurance {
  provider?: string;
  policyNumber?: string;
  groupNumber?: string;
  holderName?: string;
}

export interface Patient {
  id: string;
  tenantId: string;
  mrn: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dob: string; // ISO date string YYYY-MM-DD
  gender: Gender;
  bloodType?: BloodType;
  phone: string;
  email?: string;
  address: Address;
  emergencyContact: EmergencyContact;
  insurance: Insurance;
  allergies: string[];
  status: PatientStatus;
  notes?: string;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePatientRequest {
  firstName: string;
  lastName: string;
  middleName?: string;
  dob: string;
  gender: Gender;
  bloodType?: BloodType;
  phone: string;
  email?: string;
  address?: Address;
  emergencyContact?: EmergencyContact;
  insurance?: Insurance;
  allergies?: string[];
  notes?: string;
  createdBy?: string;
}

export interface UpdatePatientRequest {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  dob?: string;
  gender?: Gender;
  bloodType?: BloodType;
  phone?: string;
  email?: string;
  address?: Address;
  emergencyContact?: EmergencyContact;
  insurance?: Insurance;
  allergies?: string[];
  status?: PatientStatus;
  notes?: string;
}

export interface PatientSearchParams {
  q?: string;
  status?: PatientStatus;
}

export interface DuplicateCheckRequest {
  firstName: string;
  lastName: string;
  dob: string;
  phone?: string;
  email?: string;
}

export interface DuplicateCheckResult {
  possibleDuplicates: Array<{
    patient: Patient;
    similarity: number;
  }>;
}

export type PatientTimelineItemType =
  | 'registration'
  | 'appointment'
  | 'encounter'
  | 'lab'
  | 'prescription'
  | 'note';

export interface PatientTimelineItem {
  type: PatientTimelineItemType;
  date: Date;
  summary: string;
  id: string;
  status?: string;
}
