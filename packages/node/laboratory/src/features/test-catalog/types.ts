export interface LabTest {
  id: string;
  tenantId?: string | null;
  name: string;
  code: string;
  category: string;
  unit: string;
  referenceRange: string;
  turnaroundHours: number;
  price?: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLabTestInput {
  tenantId?: string;
  name: string;
  code: string;
  category: string;
  unit: string;
  referenceRange: string;
  turnaroundHours?: number;
  price?: number;
  isActive?: boolean;
}

export interface UpdateLabTestInput {
  name?: string;
  category?: string;
  unit?: string;
  referenceRange?: string;
  turnaroundHours?: number;
  price?: number;
  isActive?: boolean;
}

export interface SearchTestsParams {
  query?: string;
  category?: string;
  tenantId?: string;
  isActive?: boolean;
}
