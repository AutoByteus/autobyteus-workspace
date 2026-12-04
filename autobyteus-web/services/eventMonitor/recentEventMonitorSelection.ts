/** A row's time in milliseconds for placing compactions (0 when it has none). */
export const toRecentWindowTimestampMs = (
  value: Date | string | number | null | undefined,
): number => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};
