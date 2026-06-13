export type ResultFlag = 'normal' | 'high' | 'low' | 'critical' | 'abnormal';

export interface LabResult {
  id: string;
  tenantId: string;
  labOrderId: string;
  labOrderTestId?: string | null;
  testId: string;
  value?: string | null;
  unit?: string | null;
  referenceRange?: string | null;
  flags?: ResultFlag | null;
  notes?: string | null;
  enteredBy?: string | null;
  verifiedBy?: string | null;
  releasedBy?: string | null;
  verifiedAt?: Date | null;
  releasedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnterResultInput {
  tenantId: string;
  labOrderId: string;
  labOrderTestId?: string;
  testId: string;
  value?: string;
  unit?: string;
  referenceRange?: string;
  flags?: ResultFlag;
  notes?: string;
  enteredBy: string;
}

export interface VerifyResultInput {
  resultId: string;
  verifiedBy: string;
  isSupervisor: boolean;
}

export interface ReleaseResultInput {
  resultId: string;
  releasedBy: string;
}
