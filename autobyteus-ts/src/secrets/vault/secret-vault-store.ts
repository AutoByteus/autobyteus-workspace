import type { SecretId } from "./secret-id.js";
import type {
  EncryptedSecretEntryRecord,
  SecretVaultChange,
  SecretVaultDomainIdentity,
  SecretVaultMetadataRecord,
} from "./secret-vault-records.js";

/**
 * The encrypted-entry storage under the server's `VaultEntries`.
 */
export interface SecretVaultStore {
  readMetadata(): Promise<SecretVaultMetadataRecord | null>;
  countEntries(): Promise<number>;
  hasEntry(id: SecretId): Promise<boolean>;
  readEntry(id: SecretId): Promise<EncryptedSecretEntryRecord | null>;
  /**
   * Saves and removes entries in one transaction: all of it or nothing. Fails
   * when the vault's encryption domain is no longer the expected one.
   */
  write(change: SecretVaultChange, expected: SecretVaultDomainIdentity): Promise<void>;
}
