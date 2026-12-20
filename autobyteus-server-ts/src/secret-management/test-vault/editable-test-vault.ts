import { DatabaseSync } from "node:sqlite";
import { openVerifiedTestVault } from "autobyteus-ts/secrets/vault/open-test-vault.js";
import type { ReadOnlySecretVaultStore } from "autobyteus-ts/secrets/vault/read-only-secret-vault-store.js";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type {
  EncryptedSecretEntryRecord,
  SecretVaultChange,
  SecretVaultMetadataRecord,
} from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import { READY_SECRET_VAULT_HEALTH, SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import {
  currentPathPolicyEnvironment,
  type PathPolicyEnvironment,
  type TestVaultLocation,
} from "autobyteus-ts/secrets/vault/test-vault-location.js";
import { KEYRING_IDS, providerCredentialCatalog } from "../catalog/provider-credential-catalog.js";
import { KEYRING_INDEX_ENTRY_ID, type SavedKeyFacts } from "../keyrings/keyring-index.js";
import { createVaultOwners, type VaultOwners } from "../vault-owners.js";

/*
 * The server's editable entry to the test vault, for an isolated instance
 * started with `pnpm isolated-app start --edit-test-vault`: the verified
 * read-only open (location policy, verification, reads) plus one read-write
 * connection that saves and removes provider keys. Every other write
 * keeps failing with `SECRET_VAULT_READ_ONLY`. Like the read-only opener it
 * never loads Prisma, the vault runtime, migrations or the importer, and it
 * never creates, migrates or re-permissions the vault files.
 */

export type EditableTestVault = Readonly<{
  location: TestVaultLocation;
  owners: VaultOwners;
  /** Closes the writer, then zeroizes the root key and closes the reader. */
  close(): void;
}>;

const readOnly = (): SecretVaultError =>
  new SecretVaultError("READ_ONLY", false, "SECRET_VAULT_READ_ONLY");

const UPSERT_ENTRY = `
  INSERT INTO secret_entries (secret_id, nonce, ciphertext, authentication_tag)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(secret_id) DO UPDATE SET
    nonce = excluded.nonce,
    ciphertext = excluded.ciphertext,
    authentication_tag = excluded.authentication_tag
`;

/** Provider keys, every key added to a keyring, custom providers' keys, and the index. */
const isTestVaultEntry = (id: SecretId): boolean => id === KEYRING_INDEX_ENTRY_ID
  || providerCredentialCatalog.isKnownSecretId(id)
  || KEYRING_IDS.some((keyring) => id.startsWith(`${keyring}.`));

/**
 * Reads go to the verified read-only store; writes go to the writer connection,
 * only for IDs the test vault may hold. Per-instance secrets (MCP, application
 * configuration, integrations) stay refused, so they never reach the vault
 * every worktree shares.
 */
class EditableTestVaultStore implements SecretVaultStore {
  constructor(
    private readonly reader: ReadOnlySecretVaultStore,
    private readonly writer: DatabaseSync,
  ) {}

  readMetadata(): Promise<SecretVaultMetadataRecord | null> {
    return this.reader.readMetadata();
  }

  countEntries(): Promise<number> {
    return this.reader.countEntries();
  }

  hasEntry(id: SecretId): Promise<boolean> {
    return this.reader.hasEntry(id);
  }

  readEntry(id: SecretId): Promise<EncryptedSecretEntryRecord | null> {
    return this.reader.readEntry(id);
  }

  async write(change: SecretVaultChange): Promise<void> {
    const ids = [...change.save.map(({ secretId }) => secretId), ...change.remove];
    if (!ids.every(isTestVaultEntry)) throw readOnly();
    this.writer.exec("BEGIN IMMEDIATE");
    try {
      const upsert = this.writer.prepare(UPSERT_ENTRY);
      for (const record of change.save) {
        upsert.run(String(record.secretId), record.nonce, record.ciphertext, record.authenticationTag);
      }
      const remove = this.writer.prepare("DELETE FROM secret_entries WHERE secret_id = ?");
      for (const id of change.remove) remove.run(String(id));
      this.writer.exec("COMMIT");
    } catch (error) {
      this.writer.exec("ROLLBACK");
      throw error;
    }
  }
}

/**
 * Opens and verifies the test vault in `directory`, then opens its writer;
 * throws `SecretVaultError` with the `TEST_VAULT_*` codes of
 * `openVerifiedTestVault`, and opens nothing on failure.
 */
export const openEditableTestVault = async (
  directory: string,
  policy: PathPolicyEnvironment = currentPathPolicyEnvironment(),
  savedKeyFacts: SavedKeyFacts = {},
): Promise<EditableTestVault> => {
  const vault = await openVerifiedTestVault(directory, policy);
  let writer: DatabaseSync | undefined;
  try {
    writer = new DatabaseSync(vault.location.databasePath);
    writer.exec("PRAGMA busy_timeout=5000;");
  } catch (cause) {
    if (writer?.isOpen) writer.close();
    vault.close();
    throw new SecretVaultError("TEST_VAULT_UNAVAILABLE", false, "TEST_VAULT_UNAVAILABLE", {
      cause,
      detail: `test vault ${vault.location.directory} cannot be opened for editing`,
    });
  }
  const openWriter = writer;
  const close = (): void => {
    openWriter.close();
    vault.close();
  };
  const owners = createVaultOwners(new EditableTestVaultStore(vault.store, openWriter), {
    rootKey: vault.rootKey, metadata: vault.metadata, health: READY_SECRET_VAULT_HEALTH,
  });
  try {
    await owners.ownKeyrings.labelSavedKeys(KEYRING_IDS, savedKeyFacts);
  } catch (error) {
    close();
    throw error;
  }
  return Object.freeze({ location: vault.location, owners, close });
};
