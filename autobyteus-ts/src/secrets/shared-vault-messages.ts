import type { KeyFacts } from './resolved-key.js';

/** One key of a keyring as every answer shows it (data contract C4): no value and no entry name. */
export type KeySummary = KeyFacts & Readonly<{ id: string; label: string; addedAt: string | null }>;

/** One keyring as every answer shows it: its keys and the one in use in its own vault. */
export type KeyringSummary = Readonly<{ id: string; inUse: string | null; keys: readonly KeySummary[] }>;
