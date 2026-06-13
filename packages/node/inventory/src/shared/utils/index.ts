import { FastifyRequest } from 'fastify';
import { ValidationError } from '../errors';

/**
 * Extract and validate the x-tenant-id header from a Fastify request.
 * Throws ValidationError if absent or not a valid UUID.
 */
export function getTenantId(request: FastifyRequest): string {
  const tenantId = request.headers['x-tenant-id'];
  if (!tenantId || typeof tenantId !== 'string') {
    throw new ValidationError('Missing required header: x-tenant-id');
  }
  if (!isUuid(tenantId)) {
    throw new ValidationError('Header x-tenant-id must be a valid UUID');
  }
  return tenantId;
}

/** Naive UUID v4 check (good enough for header validation). */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** Clamp a numeric value to [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Parse pagination query params with sensible defaults. */
export function parsePagination(query: Record<string, unknown>): {
  page: number;
  limit: number;
  offset: number;
} {
  const page = clamp(Number(query['page'] ?? 1), 1, Number.MAX_SAFE_INTEGER);
  const limit = clamp(Number(query['limit'] ?? 20), 1, 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}
