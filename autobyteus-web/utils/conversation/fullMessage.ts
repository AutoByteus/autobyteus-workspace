/**
 * autobyteus-83 REQ-011: the message the agent read for a row whose input carried a platform preface: the preface, a blank
 * line, the row's own text. Empty (nothing to offer) when the row carries no preface. The combined text is never stored; the
 * row keeps its preface beside its text.
 */
export const fullMessageOf = (preface: string | null | undefined, text: string): string => {
  const shown = (preface ?? '').trim();
  return shown ? `${shown}\n\n${text.trim()}` : '';
};

/** A row's preface, as its payload carries it: a non-empty string, else none (an old record has none). */
export const prefaceOf = (value: unknown): { preface?: string } =>
  typeof value === 'string' && value.trim() ? { preface: value } : {};
