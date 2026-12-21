import type { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { readSecretEntry } from "autobyteus-ts/secrets/vault/read-secret-entry.js";
import type { SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { encryptSecretEntry } from "autobyteus-ts/secrets/vault/secret-vault-crypto.js";
import type {
  EncryptedSecretEntryRecord,
  SecretVaultMetadataRecord,
} from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import { SecretVaultError, type SecretVaultHealth } from "autobyteus-ts/secrets/vault/secret-vault-types.js";

export type VaultEntryValue = Readonly<{ id: SecretId; value: SecretValue }>;

/**
 * The encrypted entries of this node's own vault: the only code of the server that encrypts or decrypts one, and the
 * owner of the vault's health. It does not know what an entry means.
 */
export class VaultEntries {
  constructor(
    private readonly store: SecretVaultStore,
    private readonly rootKey: Buffer | null,
    private readonly metadata: SecretVaultMetadataRecord | null,
    private health: SecretVaultHealth,
  ) {}

  getHealth(): SecretVaultHealth {
    return this.health;
  }

  async has(id: SecretId): Promise<boolean> {
    this.requireOpen();
    return this.store.hasEntry(id);
  }

  /** The entry's value; `NOT_FOUND` when there is none. An entry that cannot be decrypted marks the vault CORRUPT. */
  async read(id: SecretId): Promise<SecretValue> {
    const { rootKey, metadata } = this.requireOpen();
    try {
      return await readSecretEntry(this.store, rootKey, metadata, id);
    } catch (error) {
      if ((error as { code?: unknown }).code === "CORRUPT_VAULT") throw this.markCorrupt(error);
      throw error;
    }
  }

  /** Saves (creates or replaces) and removes entries in one transaction: all of it or nothing. */
  async write(change: Readonly<{ save?: readonly VaultEntryValue[]; remove?: readonly SecretId[] }>): Promise<void> {
    const { metadata } = this.requireOpen();
    const save = (change.save ?? []).map((entry) => this.encrypt(entry));
    try {
      await this.store.write({ save, remove: change.remove ?? [] }, metadata);
    } finally {
      for (const record of save) {
        record.nonce.fill(0);
        record.ciphertext.fill(0);
        record.authenticationTag.fill(0);
      }
    }
  }

  /** The stored content of an entry is not in its form: the vault is CORRUPT from now on. */
  markCorrupt(cause?: unknown): SecretVaultError {
    this.health = { state: "CORRUPT", instructionCode: "SECRET_VAULT_CORRUPT" };
    return new SecretVaultError("CORRUPT_STORED_VALUE", false, "SECRET_VAULT_CORRUPT", { cause });
  }

  /** Zeroizes the root key. */
  close(): void {
    this.rootKey?.fill(0);
  }

  private encrypt({ id, value }: VaultEntryValue): EncryptedSecretEntryRecord {
    const { rootKey, metadata } = this.requireOpen();
    const plaintext = Buffer.from(value.revealToTrustedConsumer(), "utf8");
    try {
      return {
        secretId: id,
        ...encryptSecretEntry(rootKey, metadata.encryptionDomainId, id, plaintext, metadata.encryptionFormatVersion),
      };
    } finally {
      plaintext.fill(0);
    }
  }

  private requireOpen(): { rootKey: Buffer; metadata: SecretVaultMetadataRecord } {
    if (this.health.state !== "READY" || !this.rootKey || !this.metadata) {
      throw new SecretVaultError(
        this.health.state === "LOCKED" ? "VAULT_LOCKED" : "VAULT_UNAVAILABLE",
        this.health.state === "UNAVAILABLE",
        "instructionCode" in this.health ? this.health.instructionCode : "SECRET_VAULT_UNAVAILABLE",
      );
    }
    return { rootKey: this.rootKey, metadata: this.metadata };
  }
}
