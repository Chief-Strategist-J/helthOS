/** Generic paginated API response envelope */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/** Standard status-only response */
export interface StatusResult {
  success: boolean;
  message: string;
}

/** ISO-8601 date string (YYYY-MM-DD) */
export type DateString = string;

/** ISO-8601 datetime string */
export type DateTimeString = string;

/** UUID string */
export type UuidString = string;
