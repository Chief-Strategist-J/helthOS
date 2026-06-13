export type TenantStatus = 'active' | 'inactive' | 'suspended' | 'trial' | 'expired';

export interface Address {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  [key: string]: unknown;
}

export interface Tenant {
  id: string;
  name: string;
  code: string;
  country: string | null;
  status: TenantStatus;
  contactEmail: string | null;
  contactPhone: string | null;
  logoUrl: string | null;
  address: Address | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface Branch {
  id: string;
  tenantId: string;
  name: string;
  address: Address | null;
  phone: string | null;
  email: string | null;
  status: 'active' | 'inactive';
  isHeadquarters: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface TenantListItem extends Tenant {
  branchCount: number;
  userCount: number;
  subscriptionStatus: string | null;
}

export interface CreateTenantRequest {
  name: string;
  code: string;
  country?: string;
  contactEmail?: string;
  contactPhone?: string;
  logoUrl?: string;
  address?: Address;
}

export interface UpdateTenantRequest {
  name?: string;
  country?: string;
  contactEmail?: string;
  contactPhone?: string;
  logoUrl?: string;
  address?: Address;
}

export interface CreateBranchRequest {
  tenantId: string;
  name: string;
  address?: Address;
  phone?: string;
  email?: string;
  isHeadquarters?: boolean;
}

export interface UpdateBranchRequest {
  name?: string;
  address?: Address;
  phone?: string;
  email?: string;
  status?: 'active' | 'inactive';
  isHeadquarters?: boolean;
}

export interface TenantFilters {
  status?: TenantStatus;
  country?: string;
  search?: string;
}

export interface BranchFilters {
  tenantId: string;
  status?: 'active' | 'inactive';
}

export interface Pagination {
  limit: number;
  offset: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface PlatformMetrics {
  totalTenants: number;
  activeTenants: number;
  trialTenants: number;
  suspendedTenants: number;
  expiredTenants: number;
  newSignupsLast30Days: number;
  expiringIn30Days: number;
  totalBranches: number;
  totalActiveLicenses: number;
  subscriptionBreakdown: Record<string, number>;
}

export interface StatusCount {
  status: string;
  count: number;
}
