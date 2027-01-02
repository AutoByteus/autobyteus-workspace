import type { KeyFacts } from './resolved-key.js';

/** No entry name or value crosses the list boundary. */
export type OrganizationSummary = Readonly<{
  id: string;
  label: string;
  key: (KeyFacts & Readonly<{ addedAt: string | null }>) | null;
}>;

export type KeyringSummary = Readonly<{
  id: string; inUse: string | null; organizations: readonly OrganizationSummary[];
}>;

export type SharedVaultList = Readonly<{ node: { name: string }; keyrings: readonly KeyringSummary[] }>;
export type SharedVaultRead = KeyFacts & Readonly<{
  organizationId: string; label: string; addedAt: string | null; value: string;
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
  addedAt: key.addedAt === null ? null : text(key.addedAt),
  ...(key.baseUrl !== undefined ? { baseUrl: text(key.baseUrl) } : {}),
  ...(key.servingConfig !== undefined ? { servingConfig: text(key.servingConfig) } : {}),
});

export const sharedVaultList = (answer: unknown): SharedVaultList => {
  const body = record(answer);
  return {
    node: { name: text(record(body.node).name) },
    keyrings: array(body.keyrings).map(item => {
      const ring = record(item);
      const organizations = array(ring.organizations).map(value => {
        const item = record(value);
        return { id: text(item.id), label: text(item.label), key: item.key === null ? null : fields(record(item.key)) };
      });
      return { id: text(ring.id), inUse: ring.inUse === null ? null : text(ring.inUse), organizations };
    }),
  };
};

export const sharedVaultRead = (answer: unknown, organizationId: string): SharedVaultRead => {
  const key = record(answer);
  if (key.organizationId !== organizationId) throw new Error('Invalid shared vault answer');
  return { organizationId, label: text(key.label), ...fields(key), value: text(key.value) };
};
