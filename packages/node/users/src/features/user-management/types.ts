export type UserRole =
  | 'platform_admin'
  | 'hospital_admin'
  | 'receptionist'
  | 'clinician'
  | 'cashier'
  | 'pharmacist'
  | 'lab_technician'
  | 'inventory_officer'
  | 'auditor';

export type UserStatus = 'active' | 'inactive' | 'invited' | 'locked';

export interface User {
  id: string;
  tenantId: string;
  branchId: string | null;
  departmentId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  lastLoginAt: Date | null;
  invitedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Department {
  id: string;
  tenantId: string;
  name: string;
  code: string | null;
  description: string | null;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

export interface Invitation {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
  token: string;
  departmentId: string | null;
  branchId: string | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InviteUserInput {
  tenantId: string;
  email: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  departmentId?: string;
  branchId?: string;
  invitedBy?: string;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  departmentId?: string | null;
  branchId?: string | null;
  phone?: string | null;
}

export interface ListUsersFilters {
  role?: UserRole;
  status?: UserStatus;
  departmentId?: string;
  branchId?: string;
  search?: string;
}

export interface AcceptInvitationInput {
  token: string;
  password: string;
  firstName?: string;
  lastName?: string;
}
