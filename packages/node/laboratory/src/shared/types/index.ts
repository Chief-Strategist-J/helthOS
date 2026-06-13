export interface PaginationParams {
  limit: number;
  offset: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface TenantContext {
  tenantId: string;
}

export interface RequestContext extends TenantContext {
  requestId?: string;
}

export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export type UUID = string;
export type Timestamp = Date;
