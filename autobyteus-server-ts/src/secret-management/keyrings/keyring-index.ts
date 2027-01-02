import { randomBytes } from "node:crypto";
import type { KeyFacts } from "autobyteus-ts/secrets/resolved-key.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";

export type KeyringIndex = Readonly<{ keyrings: Readonly<Record<string, StoredKeyring>> }>;
export type StoredKeyring = Readonly<{ inUse: string | null; organizations: readonly StoredOrganization[] }>;
export type StoredOrganization = Readonly<{
  id: string;
  label: string;
  /** Reserved even without a key. Never included in a response. */
  entryId: string;
  key: StoredKey | null;
}>;
export type StoredKey = KeyFacts & Readonly<{ addedAt: string | null }>;

export const KEYRING_INDEX_ENTRY_ID = secretId("vault.provider-organizations");
const FIRST_LABEL = "Default";

export class KeyringChangeError extends Error {
  constructor(
    readonly code: "VAULT_LABEL_TAKEN" | "VAULT_KEY_NOT_FOUND" | "VAULT_INPUT_INVALID",
    message: string,
    readonly field?: "label" | "value" | "baseUrl" | "servingConfig",
  ) {
    super(message);
    this.name = "KeyringChangeError";
  }
}

export const organizationGone = () => new KeyringChangeError("VAULT_KEY_NOT_FOUND", "This organization no longer exists.");
export const noKey = () => new KeyringChangeError("VAULT_KEY_NOT_FOUND", "This organization has no key.");
export const newOrganizationId = (): string => randomBytes(6).toString("hex");
export const organizationEntryId = (keyring: string, id: string): SecretId => secretId(`${keyring}.${id}`);

const comparableLabel = (label: string): string => label.replace(/\s+/g, "").toLowerCase();

export const checkedLabel = (ring: StoredKeyring | undefined, label: string, exceptId?: string): string => {
  const trimmed = label.trim();
  if (!trimmed) throw new KeyringChangeError("VAULT_INPUT_INVALID", "Enter a label.", "label");
  const taken = ring?.organizations.some(item =>
    item.id !== exceptId && comparableLabel(item.label) === comparableLabel(trimmed));
  if (taken) throw new KeyringChangeError("VAULT_LABEL_TAKEN", `“${trimmed}” already exists. Enter another label.`);
  return trimmed;
};

export const freeFirstLabel = (ring: StoredKeyring | undefined): string => {
  const taken = new Set(ring?.organizations.map(item => comparableLabel(item.label)));
  for (let number = 1; ; number += 1) {
    const label = number === 1 ? FIRST_LABEL : `${FIRST_LABEL} ${number}`;
    if (!taken.has(comparableLabel(label))) return label;
  }
};

/** Only putting in a key can fill an empty choice. An existing choice survives even losing its key. */
export const withOrganization = (
  ring: StoredKeyring | undefined, item: StoredOrganization, puttingKey: boolean,
): StoredKeyring => {
  const organizations = [...(ring?.organizations ?? [])];
  const index = organizations.findIndex(other => other.id === item.id);
  if (index < 0) organizations.push(item);
  else organizations[index] = item;
  const choose = puttingKey && !organizations.some(other => other.id !== item.id && other.key);
  return { organizations, inUse: ring?.inUse ?? (choose ? item.id : null) };
};

export const withKeyring = (index: KeyringIndex, id: string, ring: StoredKeyring): KeyringIndex => {
  const keyrings = { ...index.keyrings };
  if (!ring.organizations.length) delete keyrings[id];
  else keyrings[id] = ring;
  return { keyrings };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isStoredKey = (value: unknown): value is StoredKey => isRecord(value)
  && Object.keys(value).every(field => ["addedAt", "baseUrl", "servingConfig"].includes(field))
  && (value.addedAt === null || (typeof value.addedAt === "string" && Number.isFinite(Date.parse(value.addedAt))))
  && (value.baseUrl === undefined || typeof value.baseUrl === "string")
  && (value.servingConfig === undefined || typeof value.servingConfig === "string");
const invalid = (): never => { throw new Error("KEYRING_INDEX_INVALID"); };

export const parseKeyringIndex = (text: string): KeyringIndex => {
  const record: unknown = JSON.parse(text);
  if (!isRecord(record) || !isRecord(record.keyrings)) return invalid();
  const ids = new Set<string>();
  const entries = new Set<string>();
  for (const [name, ring] of Object.entries(record.keyrings)) {
    if (!isRecord(ring) || !Array.isArray(ring.organizations) || !ring.organizations.length) return invalid();
    const labels = new Set<string>();
    for (const item of ring.organizations) {
      if (!isRecord(item) || typeof item.id !== "string" || !/^[0-9a-f]{12}$/.test(item.id) || ids.has(item.id)
        || typeof item.label !== "string" || !item.label.trim()
        || typeof item.entryId !== "string" || entries.has(item.entryId)
        || !(item.entryId === name || item.entryId === organizationEntryId(name, item.id))
        || !(item.key === null || isStoredKey(item.key))) return invalid();
      const label = comparableLabel(item.label);
      if (labels.has(label)) return invalid();
      ids.add(item.id);
      entries.add(item.entryId);
      labels.add(label);
    }
    if (ring.inUse !== null && !ring.organizations.some(item => item.id === ring.inUse)) return invalid();
  }
  return record as KeyringIndex;
};
