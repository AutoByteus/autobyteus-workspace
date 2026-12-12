import { DatabaseSync } from "node:sqlite";
import { openVerifiedTestVault } from "autobyteus-ts/secrets/vault/open-test-vault.js";
import type { ReadOnlySecretVaultStore } from "autobyteus-ts/secrets/vault/read-only-secret-vault-store.js";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type {
  EncryptedSecretEntryRecord,
  SecretVaultBatchResult,
  SecretVaultMetadataRecord,
} from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import { READY_SECRET_VAULT_HEALTH, SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import {
  currentPathPolicyEnvironment,
  type PathPolicyEnvironment,
  type TestVaultLocation,
} from "autobyteus-ts/secrets/vault/test-vault-location.js";
import { providerCredentialCatalog } from "../catalog/provider-credential-catalog.js";
import { SecretManagementService } from "../services/secret-management-service.js";

/*
 * The server's editable entry to the test vault, for an isolated instance
 * started with `pnpm isolated-app start --edit-test-vault`: the verified
 * read-only open (location policy, verification, reads) plus one read-write
 * connection that saves and removes known provider-key IDs. Every other write
 * keeps failing with `SECRET_VAULT_READ_ONLY`. Like the read-only opener it
 * never loads Prisma, the vault runtime, migrations or the importer, and it
 * never creates, migrates or re-permissions the vault files.
 */

export type EditableTestVault = Readonly<{
  location: TestVaultLocation;
  service: SecretManagementService;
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

/**
 * Reads go to the verified read-only store; writes go to the writer connection,
 * only for IDs the test vault may hold (`isKnownSecretId`, the file import's
 * rule). Per-instance secrets (MCP, application configuration, integrations)
 * stay refused, so they never reach the vault every worktree shares. Batch
 * writes stay refused: the file import is their path.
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

  async saveEntry(record: EncryptedSecretEntryRecord): Promise<void> {
    if (!providerCredentialCatalog.isKnownSecretId(record.secretId)) throw readOnly();
    this.writer.prepare(UPSERT_ENTRY).run(
      String(record.secretId),
      record.nonce,
      record.ciphertext,
      record.authenticationTag,
    );
  }

  async removeEntry(id: SecretId): Promise<void> {
    if (!providerCredentialCatalog.isKnownSecretId(id)) throw readOnly();
    this.writer.prepare("DELETE FROM secret_entries WHERE secret_id = ?").run(String(id));
  }

  async saveBatch(): Promise<SecretVaultBatchResult> {
    throw readOnly();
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
  const service = new SecretManagementService(
    new EditableTestVaultStore(vault.store, openWriter),
    vault.rootKey,
    vault.metadata,
    READY_SECRET_VAULT_HEALTH,
  );
  return Object.freeze({
    location: vault.location,
    service,
    close: () => {
      service.close();
      openWriter.close();
      vault.close();
    },
  });
};
