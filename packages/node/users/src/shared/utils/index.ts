import { PaginationParams } from '../types/index.js';

export function parsePagination(query: {
  page?: string | number;
  limit?: string | number;
}): PaginationParams {
  const page = Math.max(1, parseInt(String(query.page ?? 1), 10));
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? 20), 10)));
  return { page, limit };
}

export function buildOffset(pagination: PaginationParams): number {
  return (pagination.page - 1) * pagination.limit;
}

export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  pagination: PaginationParams,
) {
  return {
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
    },
  };
}

export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
