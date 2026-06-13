import { v4 as uuidv4 } from 'uuid';

export function generateId(): string {
  return uuidv4();
}

export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

export function rowToCamel<T>(
  row: Record<string, unknown>
): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[toCamelCase(key)] = value;
  }
  return result as T;
}

export function parsePaginationParams(
  query: Record<string, string | undefined>
): { limit: number; offset: number } {
  const limit = Math.min(parseInt(query['limit'] ?? '20', 10), 100);
  const offset = parseInt(query['offset'] ?? '0', 10);
  return {
    limit: isNaN(limit) || limit < 1 ? 20 : limit,
    offset: isNaN(offset) || offset < 0 ? 0 : offset,
  };
}
