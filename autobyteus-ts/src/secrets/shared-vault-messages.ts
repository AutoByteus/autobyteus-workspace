import type { KeyFacts } from './resolved-key.js';

/** One key of a keyring as every answer shows it (data contract C4): no value and no entry name. */
export type KeySummary = KeyFacts & Readonly<{ id: string; label: string; addedAt: string | null }>;

/** One keyring as every answer shows it: its keys and the one in use in its own vault. */
export type KeyringSummary = Readonly<{ id: string; inUse: string | null; keys: readonly KeySummary[] }>;

export type SharedVaultList = Readonly<{ node: { name: string }; keyrings: readonly KeyringSummary[] }>;
export type SharedVaultRead = KeyFacts & Readonly<{
  keyId: string; label: string; addedAt: string | null; value: string;
}>;

// Project only the contract fields. A malformed answer is not an empty list or a reason to discard a cached value.
const text = (value: unknown): string => {
  if (typeof value !== 'string' || !value) throw new Error('Invalid shared vault answer');
  return value;
};
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid shared vault answer');
  return value as Record<string, unknown>;
};
const array = (value: unknown): unknown[] => {
  if (!Array.isArray(value)) throw new Error('Invalid shared vault answer');
  return value;
};
const fields = (key: Record<string, unknown>) => ({
  label: text(key.label), addedAt: key.addedAt === null ? null : text(key.addedAt),
  ...(key.baseUrl !== undefined ? { baseUrl: text(key.baseUrl) } : {}),
  ...(key.servingConfig !== undefined ? { servingConfig: text(key.servingConfig) } : {}),
});

export const sharedVaultList = (answer: unknown): SharedVaultList => {
  const body = record(answer);
  return {
    node: { name: text(record(body.node).name) },
    keyrings: array(body.keyrings).map(item => {
      const ring = record(item);
      const keys = array(ring.keys).map(value => {
        const key = record(value);
        return { id: text(key.id), ...fields(key) };
      });
      return { id: text(ring.id), inUse: ring.inUse === null ? null : text(ring.inUse), keys };
    }),
  };
};

export const sharedVaultRead = (answer: unknown, keyId: string): SharedVaultRead => {
  const key = record(answer);
  if (key.keyId !== keyId) throw new Error('Invalid shared vault answer');
  return { keyId, ...fields(key), value: text(key.value) };
};
