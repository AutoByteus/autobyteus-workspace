import { randomBytes } from "node:crypto";
import type { KeyFacts } from "autobyteus-ts/secrets/resolved-key.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";

/** The record `vault.keyrings` (data contract C1): every keyring of this vault with its labelled keys. */
export type KeyringIndex = Readonly<{ keyrings: Readonly<Record<string, StoredKeyring>> }>;

export type StoredKeyring = Readonly<{
  /** The key in use, or `null`. */
  inUse: string | null;
  keys: readonly StoredKey[];
}>;

export type StoredKey = KeyFacts & Readonly<{
  id: string;
  label: string;
  /** The vault entry that holds the value. Internal: no answer of the node names it. */
  entryId: string;
  /** When the present value was put in; `null` for a key from before labels. */
  addedAt: string | null;
}>;

export const KEYRING_INDEX_ENTRY_ID: SecretId = secretId("vault.keyrings");
export const FIRST_KEY_LABEL = "Default";
const KEY_ID = /^[0-9a-f]{12}$/;

/** A refused change of a keyring; `code` is one of the Key Vault page's refusals (C13). */
export class KeyringChangeError extends Error {
  constructor(
    readonly code: "VAULT_LABEL_TAKEN" | "VAULT_KEY_NOT_FOUND" | "VAULT_INPUT_INVALID",
    message: string,
    /** The input that is missing or not in its form. */
    readonly field?: "label" | "value" | "baseUrl" | "servingConfig",
  ) {
    super(message);
    this.name = "KeyringChangeError";
  }
}

export const newKeyId = (): string => randomBytes(6).toString("hex");

/** The entry of a key added beside others: `<keyring>.<key ID>`. */
export const addedKeyEntryId = (keyring: string, keyId: string): SecretId => secretId(`${keyring}.${keyId}`);

const comparableLabel = (label: string): string => label.replace(/\s+/g, "").toLowerCase();

/** The label as it is stored; refused when it is empty or another key of the keyring has it (case and spaces ignored). */
export const checkedLabel = (keyring: StoredKeyring | undefined, label: string, exceptKeyId?: string): string => {
  const trimmed = label.trim();
  if (!trimmed) throw new KeyringChangeError("VAULT_INPUT_INVALID", "Enter a label.", "label");
  const taken = keyring?.keys.some((key) =>
    key.id !== exceptKeyId && comparableLabel(key.label) === comparableLabel(trimmed));
  if (taken) throw new KeyringChangeError("VAULT_LABEL_TAKEN", `“${trimmed}” already exists. Enter another label.`);
  return trimmed;
};

/** "Default", or "Default 2" and so on when the owner gave that label to another key. */
export const freeFirstKeyLabel = (keyring: StoredKeyring | undefined): string => {
  const taken = new Set(keyring?.keys.map((key) => comparableLabel(key.label)));
  for (let number = 1; ; number += 1) {
    const label = number === 1 ? FIRST_KEY_LABEL : `${FIRST_KEY_LABEL} ${number}`;
    if (!taken.has(comparableLabel(label))) return label;
  }
};

/** The index with this keyring changed; a keyring without keys is left out. */
export const withKeyring = (index: KeyringIndex, id: string, keyring: StoredKeyring): KeyringIndex => {
  const keyrings = { ...index.keyrings };
  if (keyring.keys.length === 0) delete keyrings[id];
  else keyrings[id] = keyring;
  return { keyrings };
};

/** The facts each keyring's saved key had in the node's settings before keys held them. */
export type SavedKeyFacts = Readonly<Record<string, KeyFacts>>;

/**
 * The first index of a vault from before labels: every key it holds, labelled "Default" and in use, with the facts
 * that belonged to it.
 */
export const firstKeyringIndex = (savedKeyrings: readonly string[], facts: SavedKeyFacts): KeyringIndex => ({
  keyrings: Object.fromEntries(savedKeyrings.map((keyring) => {
    const id = newKeyId();
    const key: StoredKey = { id, label: FIRST_KEY_LABEL, entryId: keyring, addedAt: null, ...facts[keyring] };
    return [keyring, { inUse: id, keys: [key] }];
  })),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isOptionalText = (value: unknown): boolean => value === undefined || typeof value === "string";
const isStoredKey = (value: unknown): value is StoredKey => isRecord(value)
  && typeof value.id === "string" && KEY_ID.test(value.id)
  && typeof value.label === "string"
  && typeof value.entryId === "string"
  && (value.addedAt === null || (typeof value.addedAt === "string" && Number.isFinite(Date.parse(value.addedAt))))
  && isOptionalText(value.baseUrl) && isOptionalText(value.servingConfig);
const isStoredKeyring = (value: unknown): value is StoredKeyring => isRecord(value)
  && Array.isArray(value.keys) && value.keys.every(isStoredKey)
  && (value.inUse === null || value.keys.some((key) => key.id === value.inUse));

/** Reads the stored record; throws when it is not in its form. */
export const parseKeyringIndex = (text: string): KeyringIndex => {
  const record: unknown = JSON.parse(text);
  if (!isRecord(record) || !isRecord(record.keyrings) || !Object.values(record.keyrings).every(isStoredKeyring)) {
    throw new Error("KEYRING_INDEX_INVALID");
  }
  return record as KeyringIndex;
};
