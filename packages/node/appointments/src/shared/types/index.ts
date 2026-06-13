export interface Pagination {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TenantContext {
  tenantId: string;
}

export interface RequestFilters {
  [key: string]: string | number | boolean | undefined;
}
