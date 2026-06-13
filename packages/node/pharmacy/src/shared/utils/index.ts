/**
 * Convert snake_case DB row fields to camelCase object.
 * Only converts keys — values are unchanged.
 */
export function toCamel<T>(
  row: Record<string, unknown>,
): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, c: string) =>
      c.toUpperCase(),
    );
    result[camelKey] = row[key];
  }
  return result as T;
}

/**
 * Parse pagination query params with defaults.
 */
export function parsePagination(query: {
  page?: unknown;
  limit?: unknown;
}): { page: number; limit: number; offset: number } {
  const page = Math.max(1, parseInt(String(query.page ?? '1'), 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(String(query.limit ?? '20'), 10) || 20),
  );
  return { page, limit, offset: (page - 1) * limit };
}
