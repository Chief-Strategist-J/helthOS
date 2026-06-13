import { v4 as uuidv4 } from 'uuid';

export function generateId(): string {
  return uuidv4();
}

export function getTenantId(headers: Record<string, string | string[] | undefined>): string | null {
  const header = headers['x-tenant-id'];
  if (!header) return null;
  return Array.isArray(header) ? header[0] : header;
}

export function requireTenantId(headers: Record<string, string | string[] | undefined>): string {
  const tenantId = getTenantId(headers);
  if (!tenantId) {
    throw new Error('X-Tenant-ID header is required');
  }
  return tenantId;
}

export function isValidUUID(value: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

export function rowToCamel<T>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    result[toCamelCase(key)] = row[key];
  }
  return result as T;
}

export function nowIso(): string {
  return new Date().toISOString();
}
