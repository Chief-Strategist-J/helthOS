/**
 * Parse an integer query param with a fallback default.
 */
export function parseIntParam(value: unknown, defaultValue: number): number {
  const parsed = parseInt(String(value), 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Strip undefined values from an object for cleaner SQL building.
 */
export function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

/**
 * Returns the start and end of a given Date's UTC day as ISO strings.
 */
export function getDayBounds(date: Date): { startOfDay: string; endOfDay: string } {
  const startOfDay = new Date(date);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setUTCHours(23, 59, 59, 999);
  return {
    startOfDay: startOfDay.toISOString(),
    endOfDay: endOfDay.toISOString(),
  };
}
