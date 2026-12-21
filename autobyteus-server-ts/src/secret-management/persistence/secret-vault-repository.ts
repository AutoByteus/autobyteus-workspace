import {
  runInTransaction,
  type RunInTransactionOptions,
} from "repository_prisma";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretEncryptionMetadataRepository } from "./secret-encryption-metadata-repository.js";
import { SecretEntryRepository } from "./secret-entry-repository.js";
import type {
  EncryptedSecretEntryRecord,
  SecretVaultChange,
  SecretVaultDomainIdentity,
  SecretVaultMetadataRecord,
} from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";

const INITIALIZATION_TRANSACTION_OPTIONS = {
  maxWait: 2_000,
  timeout: 10_000,
} satisfies RunInTransactionOptions;

const MUTATION_TRANSACTION_OPTIONS = {
  maxWait: 2_000,
  timeout: 5_000,
} satisfies RunInTransactionOptions;

export type SecretVaultInitializationRepository = Pick<
  SecretVaultRepository,
  "readMetadata" | "countEntries" | "createMetadata"
>;

/** The application vault: the two secret tables inside the server's own Prisma database. */
export class SecretVaultRepository implements SecretVaultStore {
  private readonly entryRepository = new SecretEntryRepository();
  private readonly metadataRepository = new SecretEncryptionMetadataRepository();

  async readMetadata(): Promise<SecretVaultMetadataRecord | null> {
    return this.metadataRepository.readMetadata();
  }

  async countEntries(): Promise<number> {
    return this.entryRepository.countEntries();
  }

  async createMetadata(record: SecretVaultMetadataRecord): Promise<void> {
    await this.metadataRepository.createMetadata(record);
  }

  async withInitializationLock<T>(
    operation: (repository: SecretVaultInitializationRepository) => Promise<T>,
  ): Promise<T> {
    // Prisma's SQLite interactive transaction owns the process-bound database lock
    // before this callback runs. Do not issue a no-op write merely to acquire it:
    // established verification must leave the database byte-for-byte unchanged.
    return runInTransaction(
      () => operation(this),
      INITIALIZATION_TRANSACTION_OPTIONS,
    );
  }

  async hasEntry(id: SecretId): Promise<boolean> {
    return this.entryRepository.hasEntry(id);
  }

  async readEntry(id: SecretId): Promise<EncryptedSecretEntryRecord | null> {
    return this.entryRepository.readEntry(id);
  }

  async write(change: SecretVaultChange, expected: SecretVaultDomainIdentity): Promise<void> {
    await runInTransaction(async () => {
      await this.assertDomain(expected);
      for (const record of change.save) await this.entryRepository.saveEntry(record);
      for (const id of change.remove) await this.entryRepository.removeEntry(id);
    }, MUTATION_TRANSACTION_OPTIONS);
  }

  private async assertDomain(expected: SecretVaultDomainIdentity): Promise<void> {
    const metadata = await this.metadataRepository.readDomainIdentity();
    if (
      !metadata
      || metadata.encryptionFormatVersion !== expected.encryptionFormatVersion
      || !metadata.encryptionDomainId.equals(expected.encryptionDomainId)
    ) {
      throw new Error("SECRET_VAULT_DOMAIN_CHANGED");
    }
  }
}
