/**
 * Convert database snake_case row to camelCase object.
 * Handles nested arrays of items as well.
 */
export function toCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
}

export function rowToCamel<T>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    result[toCamel(key)] = row[key];
  }
  return result as T;
}

/**
 * Parse PORT from environment, falling back to a default.
 */
export function parsePort(env: string | undefined, fallback: number): number {
  const parsed = parseInt(env ?? '', 10);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Build a safe pagination offset from page/limit query params.
 */
export function paginationOffset(page: number, limit: number): number {
  return (Math.max(1, page) - 1) * Math.max(1, limit);
}

/**
 * Clamp a value between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
