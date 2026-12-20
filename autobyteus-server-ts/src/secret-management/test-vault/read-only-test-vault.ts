import { openVerifiedTestVault } from "autobyteus-ts/secrets/vault/open-test-vault.js";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type { EncryptedSecretEntryRecord, SecretVaultChange } from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import { READY_SECRET_VAULT_HEALTH } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import {
  currentPathPolicyEnvironment,
  type PathPolicyEnvironment,
  type TestVaultLocation,
} from "autobyteus-ts/secrets/vault/test-vault-location.js";
import { KEYRING_IDS } from "../catalog/provider-credential-catalog.js";
import { KEYRING_INDEX_ENTRY_ID, type SavedKeyFacts } from "../keyrings/keyring-index.js";
import { createVaultOwners, type VaultOwners } from "../vault-owners.js";

/*
 * The server's read-only entry to the test vault (runtime test source,
 * `pnpm test-vault status`): the autobyteus-ts verified opener (location policy,
 * read-only store, verification) with the server's vault owners on top, so
 * product lookups keep their authorization and events. A test vault without
 * labelled keys gets its index in memory only. It must never load Prisma, the
 * vault runtime, migrations or the importer.
 */

export type ReadOnlyTestVault = Readonly<{
  location: TestVaultLocation;
  owners: VaultOwners;
  /** Zeroizes the root key and closes the database file. */
  close(): void;
}>;

/** The read-only store, with the index of a vault without one held in memory. */
class IndexInMemoryStore implements SecretVaultStore {
  private index: EncryptedSecretEntryRecord | null = null;

  constructor(private readonly stored: SecretVaultStore) {}

  readMetadata() { return this.stored.readMetadata(); }
  countEntries() { return this.stored.countEntries(); }

  async hasEntry(id: SecretId): Promise<boolean> {
    return (id === KEYRING_INDEX_ENTRY_ID && this.index !== null) || this.stored.hasEntry(id);
  }

  async readEntry(id: SecretId): Promise<EncryptedSecretEntryRecord | null> {
    // An editable instance may have created and changed the real index since this reader opened.
    const stored = await this.stored.readEntry(id);
    return stored ?? (id === KEYRING_INDEX_ENTRY_ID && this.index ? copyOf(this.index) : null);
  }

  async write(change: SecretVaultChange, expected: Parameters<SecretVaultStore["write"]>[1]): Promise<void> {
    const [record, ...others] = change.save;
    const isFirstIndex = record?.secretId === KEYRING_INDEX_ENTRY_ID && others.length === 0
      && change.remove.length === 0 && !await this.hasEntry(KEYRING_INDEX_ENTRY_ID);
    if (!isFirstIndex) return this.stored.write(change, expected);
    this.index = copyOf(record);
  }
}

/** Callers zeroize the record they read or write. */
const copyOf = (record: EncryptedSecretEntryRecord): EncryptedSecretEntryRecord => ({
  secretId: record.secretId,
  nonce: Buffer.from(record.nonce),
  ciphertext: Buffer.from(record.ciphertext),
  authenticationTag: Buffer.from(record.authenticationTag),
});

/**
 * Opens the test vault in `directory` read-only and verifies it; throws
 * `SecretVaultError` with the `TEST_VAULT_*` codes of `openVerifiedTestVault`.
 */
export const openReadOnlyTestVault = async (
  directory: string,
  policy: PathPolicyEnvironment = currentPathPolicyEnvironment(),
  savedKeyFacts: SavedKeyFacts = {},
): Promise<ReadOnlyTestVault> => {
  const vault = await openVerifiedTestVault(directory, policy);
  const owners = createVaultOwners(new IndexInMemoryStore(vault.store), {
    rootKey: vault.rootKey, metadata: vault.metadata, health: READY_SECRET_VAULT_HEALTH,
  });
  try {
    await owners.ownKeyrings.labelSavedKeys(KEYRING_IDS, savedKeyFacts);
  } catch (error) {
    vault.close();
    throw error;
  }
  return Object.freeze({ location: vault.location, owners, close: vault.close });
};
