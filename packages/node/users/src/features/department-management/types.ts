export type DepartmentStatus = 'active' | 'inactive';

export interface Department {
  id: string;
  tenantId: string;
  name: string;
  code: string | null;
  description: string | null;
  status: DepartmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDepartmentInput {
  tenantId: string;
  name: string;
  code?: string;
  description?: string;
}

export interface UpdateDepartmentInput {
  name?: string;
  code?: string | null;
  description?: string | null;
  status?: DepartmentStatus;
}

export interface ListDepartmentsFilters {
  status?: DepartmentStatus;
}
