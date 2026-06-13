export interface PaginationParams {
  limit: number;
  offset: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface ApiResponse<T> {
  data: T;
}

export interface TenantContext {
  tenantId: string;
}

export type UUID = string;
export type ISOTimestamp = string;
export type ISODate = string;
