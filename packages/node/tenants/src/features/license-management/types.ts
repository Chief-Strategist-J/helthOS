export type LicenseStatus = 'active' | 'expired' | 'revoked' | 'pending';

export interface LicenseKey {
  id: string;
  tenantId: string;
  subscriptionId: string | null;
  /** SHA-256 hash of the raw key — the raw key is never stored */
  keyHash: string;
  maxUsers: number;
  maxBranches: number;
  expiresAt: Date | null;
  status: LicenseStatus;
  notes: string | null;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface GenerateLicenseRequest {
  tenantId: string;
  subscriptionId?: string;
  maxUsers: number;
  maxBranches: number;
  expiresAt?: string;
  notes?: string;
}

export interface GenerateLicenseResult {
  licenseKey: string;
  record: LicenseKey;
}

export interface LicenseKeyFilters {
  tenantId?: string;
  status?: LicenseStatus;
}
