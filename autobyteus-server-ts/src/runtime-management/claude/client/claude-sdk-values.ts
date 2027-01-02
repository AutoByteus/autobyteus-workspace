/** Readers for the untyped values the Claude Agent SDK returns: each answers `null` (or an empty list) for another kind. */

export const asObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

export const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

export const asNonEmptyRawString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

export const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
