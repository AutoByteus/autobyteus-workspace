/** The encrypted index written by the December 2026 label migration and the released Key Vault. */
export const LABELLED_KEYS = "vault.keyrings";
export type ReleasedKeyFacts = Readonly<{ baseUrl?: string; servingConfig?: string }>;
export type ReleasedKey = ReleasedKeyFacts & Readonly<{
  id: string; label: string; entryId: string; addedAt: string | null;
}>;
export type ReleasedLabelledKeys = Readonly<{
  keyrings: Readonly<Record<string, { inUse: string | null; keys: readonly ReleasedKey[] }>>;
}>;

const invalid = (): never => { throw new Error("INVALID_LABELLED_KEYS"); };
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const readLabelledKeys = (text: string): ReleasedLabelledKeys => {
  const index: unknown = JSON.parse(text);
  if (!record(index) || !record(index.keyrings)) return invalid();
  const ids = new Set<string>();
  const entries = new Set<string>();
  for (const [name, ring] of Object.entries(index.keyrings)) {
    // A ring can never own one of the vault records, an integration token or an application's entry.
    if (!/^(?:(?:provider|search)\.[a-z0-9-]+(?:\.[a-z0-9-]+)?\.api-key|test\.github\.token|test\.tavily\.api-key)$/.test(name)
      || !record(ring) || !Array.isArray(ring.keys) || !ring.keys.length) return invalid();
    const labels = new Set<string>();
    for (const key of ring.keys) {
      if (!record(key) || Object.keys(key).some(field => !["id", "label", "entryId", "addedAt", "baseUrl", "servingConfig"].includes(field))
        || typeof key.id !== "string" || !/^[0-9a-f]{12}$/.test(key.id) || ids.has(key.id)
        || typeof key.label !== "string" || !key.label.trim()
        || typeof key.entryId !== "string" || entries.has(key.entryId)
        || !(key.entryId === name || key.entryId === `${name}.${key.id}`)
        || !(key.addedAt === null || (typeof key.addedAt === "string" && Number.isFinite(Date.parse(key.addedAt))))
        || (key.baseUrl !== undefined && typeof key.baseUrl !== "string")
        || (key.servingConfig !== undefined && typeof key.servingConfig !== "string")) return invalid();
      const label = key.label.replace(/\s+/g, "").toLowerCase();
      if (labels.has(label)) return invalid();
      labels.add(label);
      ids.add(key.id);
      entries.add(key.entryId);
    }
    if (ring.inUse !== null && !ring.keys.some(key => key.id === ring.inUse)) return invalid();
  }
  return index as ReleasedLabelledKeys;
};
