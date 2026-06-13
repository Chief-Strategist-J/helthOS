/**
 * Format a date as YYYYMMDD string for use in MRN generation.
 */
export function formatDateForMrn(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/**
 * Pad a sequence number with leading zeros.
 */
export function padSequence(seq: number, width = 4): string {
  return String(seq).padStart(width, '0');
}

/**
 * Safely parse a JSON string; returns null on failure.
 */
export function safeJsonParse<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

/**
 * Convert a database row (snake_case) to a camelCase Patient object shape.
 * This is a thin utility used by the repository mapper.
 */
export function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}
