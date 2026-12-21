import type { SecretId } from "./secret-id.js";

export type SecretVaultMetadataRecord = {
  encryptionDomainId: Buffer;
  encryptionFormatVersion: number;
  verifierNonce: Buffer;
  verifierCiphertext: Buffer;
  verifierAuthenticationTag: Buffer;
};

export type SecretVaultDomainIdentity = Pick<
  SecretVaultMetadataRecord,
  "encryptionDomainId" | "encryptionFormatVersion"
>;

export type EncryptedSecretEntryRecord = {
  secretId: SecretId;
  nonce: Buffer;
  ciphertext: Buffer;
  authenticationTag: Buffer;
};

/** One change of the vault's entries: what is saved (created or replaced) and what is removed. */
export type SecretVaultChange = Readonly<{
  save: ReadonlyArray<EncryptedSecretEntryRecord>;
  remove: ReadonlyArray<SecretId>;
}>;
